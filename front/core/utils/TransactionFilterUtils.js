import { get, isArray } from 'lodash-es'
import Transaction from '~/core/models/Transaction.js'
import Tag from '~/core/models/Tag.js'
import Category from '~/core/models/Category.js'
import Budget from '~/core/models/Budget.js'
import Account from '~/core/models/Account.js'
import RecurringTransaction from '~/core/models/RecurringTransaction.js'
import Subscription from '~/core/models/Subscription.js'
import { useProfileStore } from '~/core/stores/profileStore.js'
import { useCategoryStore } from '~/core/stores/categoryStore'
import { useTagStore } from '~/core/stores/tagStore'
import { useBudgetStore } from '~/core/stores/budgetStore'
import { useAccountStore } from '~/core/stores/accountStore'
import { useRecurringTransactionStore } from '~/core/stores/recurringTransactionStore'
import { useSubscriptionStore } from '~/core/stores/subscriptionStore'
import { translate } from '~/plugins/plugin-i18n.js'

// A quote inside the text would end it
const quote = (text) => `"${text.replaceAll('"', '\\"')}"`

export default {
  /*
    - bagKey = property inside the filters ref where to get the value from
    - filter = string to add to the backend request which returns filtered data
    - display = string to show in the badges of applied filters
    - toUrl = string to add to the VueRouter url when this filter is applied. If missing will default to `${bagKey}=${filter}`
    - fromUrl = function that reads from the VueRouter url and return a value that will be written at the bagKey.
   */
  filters: {
    id: {
      bagKey: 'id',
      filter: (item) => `id:${item}`,
      display: (item) => `ID: ${ellipsizeText(item, 100)}`,
      toUrl: (item) => `id=${item}`,
      fromUrl: () => useRoute().query?.id,
    },
    description: {
      bagKey: 'description',
      filter: (item) => `description_contains:"${item}"`,
      display: (item) => `Description: ${item}`,
    },
    transactionType: {
      bagKey: 'transactionType',
      filter: (item) => `type:"${item?.fireflyCode}"`,
      display: (item) => `Type: ${translate(item?.t)}`,
      toUrl: (item) => `type=${item?.code}`,
      fromUrl: () => Object.values(Transaction.types).find((type) => type.code === useRoute().query?.type),
    },
    category: {
      bagKey: 'category',
      filter: (item) => `category_is:"${Category.getDisplayName(item)}"`,
      display: (item) => `Category: ${Category.getDisplayName(item)}`,
      toUrl: (item) => `category_id=${item.id}`,
      fromUrl: () => useCategoryStore().categoryDictionary[useRoute().query?.category_id],
    },
    exceptCategory: {
      bagKey: 'excludedCategory',
      filter: (item) => `-category_is:"${Category.getDisplayName(item)}"`,
      display: (item) => `- Category: ${Category.getDisplayName(item)}`,
      toUrl: (item) => `exclude_category_id=${item.id}`,
      fromUrl: () => useCategoryStore().categoryDictionary[useRoute().query?.exclude_category_id],
    },
    noCategory: {
      bagKey: 'withoutCategory',
      filter: (item) => `has_any_category:false`,
      display: (item) => `No category`,
      toUrl: (item) => `without_category=true`,
      fromUrl: () => useRoute().query?.without_category,
    },
    tag: {
      bagKey: 'tag',
      filter: (item) => `tag_is:${quote(Tag.getDisplayName(item))}`,
      display: (item) => `Tag: ${Tag.getDisplayNameEllipsized(item)}`,
      toUrl: (item) => `tag_id=${item.id}`,
      fromUrl: () => useTagStore().tagDictionaryById[useRoute().query?.tag_id],
    },
    // Firefly wants every tag_is to match on the same split, so an event combines with a tag
    event: {
      bagKey: 'event',
      filter: (item) => `tag_is:${quote(Tag.getDisplayName(item))}`,
      display: (item) => `${translate('event')}: ${Tag.getDisplayNameEllipsized(item)}`,
      toUrl: (item) => `event_id=${item.id}`,
      fromUrl: () => useTagStore().tagDictionaryById[useRoute().query?.event_id],
    },
    excludeTag: {
      bagKey: 'excludedTag',
      filter: (item) => `-tag_is:${quote(Tag.getDisplayName(item))}`,
      display: (item) => `- Tag: ${Tag.getDisplayNameEllipsized(item)}`,
      toUrl: (item) => `exclude_tag_id=${item.id}`,
      fromUrl: () => useTagStore().tagDictionaryById[useRoute().query?.exclude_tag_id],
    },
    noTag: {
      bagKey: 'withoutTag',
      filter: (item) => `has_any_tag:false`,
      display: (item) => `No tags`,
      toUrl: (item) => `without_tag=true`,
      fromUrl: () => useRoute().query?.without_tag,
    },
    budget: {
      bagKey: 'budget',
      filter: (item) => `budget_is:"${Budget.getDisplayName(item)}"`,
      display: (item) => `Budget: ${Budget.getDisplayName(item)}`,
      toUrl: (item) => `budget_id=${item.id}`,
      fromUrl: () => useBudgetStore().budgetDictionary[useRoute().query?.budget_id],
    },
    recurrence: {
      bagKey: 'recurrence',
      filter: (item) => `recurrence_id:"${item.id}"`,
      display: (item) => `Recurring: ${RecurringTransaction.getDisplayName(item)}`,
      toUrl: (item) => `recurrence_id=${item.id}`,
      fromUrl: () => useRecurringTransactionStore().recurringTransactionDictionary[useRoute().query?.recurrence_id],
    },
    noBudget: {
      bagKey: 'withoutBudget',
      filter: (item) => `has_any_budget:false`,
      display: (item) => `No budget`,
      toUrl: (item) => `without_budget=true`,
      fromUrl: () => useRoute().query?.without_budget,
    },
    subscription: {
      bagKey: 'subscription',
      filter: (item) => `bill_is:"${Subscription.getDisplayName(item)}"`,
      display: (item) => `Subscription: ${Subscription.getDisplayName(item)}`,
      toUrl: (item) => `bill_id=${item.id}`,
      fromUrl: () => useSubscriptionStore().subscriptionDictionary[useRoute().query?.bill_id],
    },
    noSubscription: {
      bagKey: 'withoutSubscription',
      filter: () => `has_any_bill:false`,
      display: () => `No subscription`,
      toUrl: () => `without_bill=true`,
      fromUrl: () => useRoute().query?.without_bill,
    },
    account: {
      bagKey: 'account',
      filter: (item) => `account_id:"${item.map((account) => account?.id)}"`,
      display: (item) => `Account: ${item.map(Account.getDisplayName).join(', ')}`,
      toUrl: (item) => `account_id=${item.map((account) => account?.id)}`,
      fromUrl: () => {
        let accountIds = useRoute().query?.account_id
        return accountIds ? accountIds.split(',').map((accountId) => useAccountStore().accountDictionary[accountId]) : null
      },
    },
    exceptAccount: {
      bagKey: 'excludedAccount',
      filter: (item) => `-account_id:"${item.map((account) => account?.id).join(',')}"`,
      display: (item) => `- Account: ${item.map((account) => Account.getDisplayName(account)).join(',')}`,
      toUrl: (item) => `exclude_account_id=${item.map((account) => account?.id)}`,
      fromUrl: () => {
        let accountIds = useRoute().query?.exclude_account_id
        return accountIds ? accountIds.split(',').map((accountId) => useAccountStore().accountDictionary[accountId]) : null
      },
    },
    dateAfter: {
      bagKey: 'dateStart',
      filter: (item) => `date_after:${DateUtils.dateToString(item)}`,
      display: (item) => `Date > ${DateUtils.dateToUI(item)}`,
      toUrl: (item) => `date_start=${DateUtils.dateToString(item)}`,
      fromUrl: () => DateUtils.stringToDate(useRoute().query?.date_start),
    },
    dateBefore: {
      bagKey: 'dateEnd',
      filter: (item) => `date_before:${DateUtils.dateToString(item)}`,
      display: (item) => `Date <  ${DateUtils.dateToUI(item)}`,
      toUrl: (item) => `date_end=${DateUtils.dateToString(item)}`,
      fromUrl: () => DateUtils.stringToDate(useRoute().query?.date_end),
    },
    amountMore: {
      bagKey: 'amountStart',
      filter: (item) => `more:${item}`,
      display: (item) => `Amount > ${item}`,
      toUrl: (item) => `amount_start=${item}`,
      fromUrl: () => useRoute().query?.amount_start,
    },
    amountLess: {
      bagKey: 'amountEnd',
      filter: (item) => `less:${item}`,
      display: (item) => `Amount < ${item}`,
      toUrl: (item) => `amount_end=${item}`,
      fromUrl: () => useRoute().query?.amount_end,
    },
  },

  getPredefinedFilters() {
    let profileStore = useProfileStore()

    return {
      account: profileStore.transactionListDefaultFilterAccount,
      dateStart: profileStore.transactionListDefaultFilterDateStart,
      dateEnd: profileStore.transactionListDefaultFilterDateEnd,
    }
  },

  getValuesFromDictionary(value, dictionary) {
    return value ? value.split(',').map((item) => dictionary[item]) : null
  },
}
