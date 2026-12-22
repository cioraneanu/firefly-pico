import { get, uniq } from 'lodash-es'
import ApiTransformer from './ApiTransformer'
import DateUtils from '~/core/utils/DateUtils'
import LanguageUtils from '~/core/utils/LanguageUtils.js'
import { useProfileStore } from '~/core/stores/profileStore'
import { useAccountStore } from '~/core/stores/accountStore'
import { useCategoryStore } from '~/core/stores/categoryStore'
import { useTagStore } from '~/core/stores/tagStore'
import { useBudgetStore } from '~/core/stores/budgetStore'
import { usePiggyBankStore } from '~/core/stores/piggyBankStore'
import { getBillId } from '~/core/utils/SubscriptionUtils'
import { useSubscriptionStore } from '~/core/stores/subscriptionStore'
import { useCurrencyStore } from '~/core/stores/currencyStore'
import Transaction from '~/core/models/Transaction'
import Tag from '~/core/models/Tag'
import { transactionExtraDateFieldList } from '~/core/constants/TransactionConstants.js'
import Account from '~/core/models/Account.js'
import { useAppStore } from '~/core/stores/appStore.js'

export default class TransactionTransformer extends ApiTransformer {
  static transformFromApi(item) {
    if (!item) {
      return null
    }

    const appStore = useAppStore()
    const profileStore = useProfileStore()
    const accountDictionary = useAccountStore().accountDictionary
    const categoryDictionary = useCategoryStore().categoryDictionary
    const tagDictionaryByName = useTagStore().tagDictionaryByName
    const budgetDictionary = useBudgetStore().budgetDictionary
    const piggyBankDictionary = usePiggyBankStore().piggyBankDictionary
    const subscriptionDictionary = useSubscriptionStore().subscriptionDictionary
    const currencyDictionary = useCurrencyStore().currencyDictionary

    item.attributes.transactions = item.attributes.transactions.map((transaction) => {
      const currencyId = get(transaction, 'currency_id')
      const currencyForeignId = get(transaction, 'foreign_currency_id')
      transaction.currency = currencyId ? currencyDictionary[currencyId] : null
      transaction.currencyForeign = currencyForeignId ? currencyDictionary[currencyForeignId] : null

      transaction.amount = Transaction.formatAmountForCurrency(transaction?.amount, transaction.currency)
      transaction.amountForeign = Transaction.formatAmountForCurrency(transaction?.foreign_amount, transaction.currencyForeign)
      transaction.date = DateUtils.autoToDate(transaction.date)
      transactionExtraDateFieldList.forEach((field) => (transaction[field.code] = DateUtils.autoToDate(transaction[field.fireflyCode])))
      transaction.accountSource = accountDictionary[transaction['source_id']]
      transaction.accountDestination = accountDictionary[transaction['destination_id']]
      transaction.category = categoryDictionary[transaction['category_id']]
      transaction.budget = budgetDictionary[transaction['budget_id']]
      // Firefly III does not return "piggy_bank_id" on reads, but map it in case it ever does
      transaction.piggyBank = piggyBankDictionary[transaction['piggy_bank_id']]
      transaction.subscription = subscriptionDictionary[transaction['bill_id']]
      transaction.type = Transaction.typesList.find((type) => type.fireflyCode === transaction.type)

      const getTag = (tagName) => tagDictionaryByName[LanguageUtils.removeAccentsAndLowerCase(tagName)]
      // Tags Pico has not synced yet: keep their names, so saving the transaction doesn't drop them
      transaction.unknownTagNames = transaction.tags.filter((tagName) => !getTag(tagName))
      transaction.tags = transaction.tags.map(getTag)

      const hasMissingCategory = profileStore.categoriesEnabled && transaction['category_id'] && !transaction.category
      const hasMissingTag = profileStore.tagsEnabled && transaction.tags.some((tag) => !tag)
      if (hasMissingCategory || hasMissingTag) {
        appStore.isSyncRequiredByMissingExtras = true
      }

      return transaction
    })

    return item
  }

  static transformToApi(item) {
    const profileStore = useProfileStore()
    const id = get(item, 'id')

    const transactions = item.attributes.transactions.map((transaction) => {
      const accountSource = get(transaction, 'accountSource')
      const accountDestination = get(transaction, 'accountDestination')

      const newItem = {
        amount: get(transaction, 'amount', 0),
        description: get(transaction, 'description', ''),
        notes: get(transaction, 'notes'),
        source_id: get(accountSource, 'id'),
        source_name: Account.getDisplayName(accountSource),
        destination_id: get(accountDestination, 'id'),
        destination_name: Account.getDisplayName(accountDestination),
        category_id: get(transaction, 'category.id') ?? null,
        date: DateUtils.dateToString(transaction.date, DateUtils.FORMAT_ENGLISH_DATE_HOUR_MINUTE),
        type: get(transaction, 'type.fireflyCode') ?? Transaction.getTransactionTypeForAccounts({ source: accountSource, destination: accountDestination }).fireflyCode,
      }

      // Send null when unset so clearing an extra date in the form also clears it in Firefly
      transactionExtraDateFieldList.forEach((field) => (newItem[field.fireflyCode] = DateUtils.dateToString(get(transaction, field.code))))

      const foreignAmount = get(transaction, 'amountForeign', 0)
      const foreignCurrencyId = get(transaction, 'currencyForeign.id')
      if (foreignAmount > 0 && foreignCurrencyId) {
        newItem.foreign_amount = foreignAmount
        newItem.foreign_currency_id = foreignCurrencyId
      }

      // Budgets off: leave the transaction's budget in Firefly alone
      if (profileStore.budgetsEnabled) {
        newItem.budget_id = get(transaction, 'budget.id') ?? 0
      }

      // Only touch the link while subscriptions are on, and keep a link to a subscription this device doesn't know
      if (profileStore.subscriptionsEnabled) {
        newItem.bill_id = getBillId(transaction.subscription, transaction.bill_id)
      }

      const piggyBankId = get(transaction, 'piggyBank.id')
      if (piggyBankId) {
        newItem.piggy_bank_id = piggyBankId
      }

      // Auto-added tags only apply to brand new transactions (no id yet)
      let tags = (transaction.tags ?? []).filter(Boolean)
      if (!id && profileStore.autoAddedTags?.length > 0) {
        tags = [...tags, ...profileStore.autoAddedTags.filter((tag) => !useTagStore().isEvent(tag))]
      }
      newItem.tags = uniq([...tags.map((tag) => Tag.getDisplayName(tag)), ...(transaction.unknownTagNames ?? [])])

      return newItem
    })

    return {
      id,
      apply_rules: true,
      fire_webhooks: true,
      transactions,
    }
  }
}
