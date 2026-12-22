import BaseModel from '~/core/models/BaseModel'
import TransactionTransformer from '~/core/transformers/TransactionTransformer'
import TransactionRepository from '~/core/repository/TransactionRepository'
import { useProfileStore } from '~/core/stores/profileStore'
import Account from '~/core/models/Account'
import { get } from 'lodash-es'
import Currency from '~/core/models/Currency.js'
import { formatNumber } from '~/core/utils/NumberUtils.js'

export default class Transaction extends BaseModel {
  getTransformer() {
    return TransactionTransformer
  }

  getRepository() {
    return new TransactionRepository()
  }

  getEmpty() {
    const profileStore = useProfileStore()
    let type =
      Transaction.getTransactionTypeForAccounts({
        source: profileStore.defaultAccountSource,
        destination: profileStore.defaultAccountDestination,
      }) ?? Transaction.types.expense

    let date = new Date()
    if (profileStore.defaultTransactionTimeAtMidnight) {
      date.setHours(0, 0, 0, 0)
    } else {
      let minute = Math.ceil(date.getMinutes() / 10) * 10
      date.setMinutes(minute)
    }

    // An event is only preselected by pinning it (never on a transfer), not by being a default tag that became an event
    const defaultTags = (profileStore.defaultTags ?? []).filter((tag) => !useTagStore().isEvent(tag))
    const pinnedEvent = type.code === Transaction.types.transfer.code ? null : useEventStore().getPinnedEvent()

    return {
      attributes: {
        transactions: [
          {
            amount: '',
            date: date,
            tags: [...defaultTags, pinnedEvent].filter(Boolean),
            description: '',
            notes: '',
            accountSource: profileStore.defaultAccountSource,
            accountDestination: profileStore.defaultAccountDestination,
            type: type,
            category: profileStore.defaultCategory,
            currencyForeign: profileStore.defaultForeignCurrency,
          },
        ],
      },
    }
  }

  getFake() {
    return {}
  }

  // ------------

  static get types() {
    return {
      expense: {
        t: 'transaction.type.expense',
        code: 'expense',
        fireflyCode: 'withdrawal',
      },
      income: {
        t: 'transaction.type.income',
        code: 'income',
        fireflyCode: 'deposit',
      },
      transfer: {
        t: 'transaction.type.transfer',
        code: 'transfer',
        fireflyCode: 'transfer',
      },
    }
  }

  static get typesList() {
    return Object.values(this.types)
  }

  // -----

  static getTypeCode(transaction) {
    return get(transaction, 'attributes.transactions.0.type.code')
  }

  static getAmount(transaction) {
    let transactionSplits = get(transaction, 'attributes.transactions', [])
    return transactionSplits.reduce((result, item) => {
      let amount = parseFloat(item.amount)
      return result + amount
    }, 0)
  }

  static getCurrency(transaction) {
    return get(transaction, 'attributes.transactions.0.currency', [])
  }

  static getCurrencyCode(transaction) {
    return get(transaction, 'attributes.transactions.0.currency_code', [])
  }

  static getSplits(transaction) {
    return get(transaction, 'attributes.transactions', [])
  }

  static getFirstSplit(transaction) {
    return this.getSplits(transaction)[0]
  }

  static getSplitTotals(transaction) {
    const totals = new Map()
    this.getSplits(transaction).forEach((split) => {
      const key = split.currency_id ?? split.currency_code ?? 'unknown'
      const total = totals.get(key) ?? {
        amount: 0,
        currencyId: split.currency_id,
        currencyCode: split.currency_code,
        currencySymbol: split.currency_symbol,
        decimalPlaces: Currency.getDecimalPlaces(split.currency) ?? 2,
      }
      total.amount += parseFloat(split.amount) || 0
      totals.set(key, total)
    })

    return [...totals.values()].map((total) => ({ ...total, amount: total.amount.toFixed(total.decimalPlaces) }))
  }

  static isSplitPayment(transaction) {
    return this.getSplits(transaction).length > 1
  }

  static getDescription(transaction) {
    return get(transaction, 'attributes.group_title') || get(this.getFirstSplit(transaction), 'description') || ' - '
  }

  static hasAttachments(transaction) {
    return this.getSplits(transaction).some((item) => item.has_attachments)
  }

  static getCategories(transaction) {
    let categories = this.getSplits(transaction)
      .map((item) => item.category)
      .flat()
      .filter(Boolean)
    return categories.filter((v, i, a) => a.findIndex((t) => t.id === v.id) === i)
  }

  static getNotes(transaction) {
    return get(this.getFirstSplit(transaction), 'notes')
  }

  static getTagsAndEvents(transaction) {
    let tags = this.getSplits(transaction)
      .map((item) => item.tags)
      .flat()
      .filter(Boolean)
    return tags.filter((v, i, a) => a.findIndex((t) => t.id === v.id) === i)
  }

  static getTags(transaction) {
    return useProfileStore().tagsEnabled ? this.getTagsAndEvents(transaction).filter((tag) => !useTagStore().isEvent(tag)) : []
  }

  static getEvents(transaction) {
    return this.getTagsAndEvents(transaction).filter((tag) => useTagStore().isEvent(tag))
  }

  static getAmountFormatted(transaction) {
    let currency = this.getCurrency(transaction)
    let digits = Currency.getDecimalPlaces(currency)
    return formatNumber(this.getAmount(transaction), digits)
  }

  static getDate(transaction) {
    return get(transaction, 'attributes.transactions.0.date')
  }

  static formatAmountForCurrency(amount, currency) {
    if (!amount || !currency) {
      return null
    }
    let decimals = Currency.getDecimalPlaces(currency) ?? 2
    return parseFloat(amount).toFixed(decimals)
  }

  static getTransactionTypeForAccounts({ source, destination }) {
    if (!source && !destination) {
      return this.types.expense
    }

    let sourceTypeCode = Account.getType(source)?.fireflyCode
    let destinationTypeCode = Account.getType(destination)?.fireflyCode

    let isIncomeViaLoan = sourceTypeCode === Account.types.liability.fireflyCode && destinationTypeCode === Account.types.asset.fireflyCode
    if (!source || sourceTypeCode === Account.types.revenue.fireflyCode || isIncomeViaLoan) {
      return this.types.income
    }

    let isTransferViaLoan = sourceTypeCode === Account.types.liability.fireflyCode && destinationTypeCode === Account.types.liability.fireflyCode
    let isTransferViaAssets = sourceTypeCode === Account.types.asset.fireflyCode && destinationTypeCode === Account.types.asset.fireflyCode
    if (isTransferViaAssets || isTransferViaLoan) {
      return this.types.transfer
    }

    return this.types.expense
  }

  // Keep each account if still valid for the new type; otherwise reuse the
  // other slot's account if it fits. Allow-lists come from Account so the
  // form and this repair stay in lockstep.
  static attemptAccountFixOnTypeChange(newType, sourceAccount, destinationAccount) {
    const allowedSources = Account.getAccountTypesForTransactionTypeSource(newType).map((t) => t.fireflyCode)
    const allowedDestinations = Account.getAccountTypesForTransactionTypeDestination(newType).map((t) => t.fireflyCode)

    const fits = (account, allowed) => !!account && allowed.includes(Account.getType(account)?.fireflyCode)

    const pool = [sourceAccount, destinationAccount].filter(Boolean)
    // Compare by id so a Transfer can't end up with the same account in both
    // slots even if the two refs are distinct objects with the same id.
    const pickFitting = (allowed, exclude) => pool.find((a) => a?.id !== exclude?.id && fits(a, allowed)) ?? null

    const source = fits(sourceAccount, allowedSources) ? sourceAccount : pickFitting(allowedSources, null)
    const destination = fits(destinationAccount, allowedDestinations) && destinationAccount?.id !== source?.id ? destinationAccount : pickFitting(allowedDestinations, source)

    return { source, destination }
  }
}
