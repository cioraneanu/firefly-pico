import { get } from 'lodash-es'
import Transaction from '~/core/models/Transaction'
import Tag from '~/core/models/Tag.js'
import Category from '~/core/models/Category.js'
import Account from '~/core/models/Account.js'

export function getExcludedTransactionFilters() {
  const profileStore = useProfileStore()

  let excludedTags = profileStore.dashboard.excludedTagsList.map((tag) => Tag.getDisplayName(tag))
  let excludedCategories = profileStore.dashboard.excludedCategoriesList.map((category) => Category.getDisplayName(category))
  let excludedAccounts = profileStore.dashboard.excludedAccountsList.map((account) => Account.getDisplayName(account))

  return [
    ...excludedTags.map((tagName) => `-tag_is:"${tagName}"`),
    ...excludedCategories.map((categoryName) => `-category_is:"${categoryName}"`),
    ...excludedAccounts.map((accountName) => `-account_is:"${accountName}"`),
  ]
}

export function getExcludedTransactionUrl() {
  const profileStore = useProfileStore()

  let excludedTags = profileStore.dashboard.excludedTagsList.map((tag) => tag.id)
  let excludedCategories = profileStore.dashboard.excludedCategoriesList.map((category) => category.id)
  let excludedAccounts = profileStore.dashboard.excludedAccountsList.map((account) => account.id)

  let list = [
    excludedTags.length > 0 && `exclude_tag_id=${excludedTags}`,
    excludedCategories.length > 0 && `exclude_category_id=${excludedCategories}`,
    excludedAccounts.length > 0 && `exclude_account_id=${excludedAccounts}`,
  ].filter(Boolean)
  return (list.length === 0) ? "" : `&${list.join("&")}`
}
