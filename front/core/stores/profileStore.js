import { defineStore } from 'pinia'
import { computed, reactive } from 'vue'
import { StorageSerializers, useLocalStorage } from '@vueuse/core'
import DateUtils from '~/core/utils/DateUtils'
import { cloneDeep, get, head, keyBy, omit } from 'lodash-es'
import { transactionFormFieldList, transactionListFieldList, transactionListHeroIcon } from '~/core/constants/TransactionConstants.js'
import { NUMBER_FORMAT } from '~/core/utils/NumberUtils.js'
import ProfileRepository from '~/core/repository/ProfileRepository'
import ProfileTransformer from '~/core/transformers/ProfileTransformer'
import { useAppStore } from '~/core/stores/appStore.js'
import { dashboardCardList } from '~/core/constants/DashboardConstants.js'
import Page from '~/core/models/Page.js'
import { migrateType, migrateTypeList } from '~/core/utils/MigrateUtils.js'

export const useProfileStore = defineStore('profile', () => {
  const profileActiveId = useLocalStorage('profileActiveId', null, { serializer: StorageSerializers.number })
  const profileList = useLocalStorage('profileList', [])

  // Actual fields which update when you change profiles
  const darkTheme = useLocalStorage('darkTheme', false)
  const language = useLocalStorage('language', 'en')
  const startingPage = useLocalStorage('startingPage', Page.types.transactionNew)
  const showAnimations = useLocalStorage('showAnimations', true)
  const resetFormOnCreate = useLocalStorage('resetFormOnCreate', false)
  // Deletes happen at once with an Undo toast instead of an "Are you sure?" dialog
  const undoDelete = useLocalStorage('undoDelete', true)

  const assistantTodoTagMatcher = useLocalStorage('assistantTodoTagMatcher', '!!')
  const assistantCurrency = useLocalStorage('assistantCurrency', null, { serializer: StorageSerializers.object })
  const autoFocusAssistant = useLocalStorage('autoFocusAssistant', false)
  const assistantLlmContext = useLocalStorage('assistantLlmContext', '')
  // How many recent transactions (unique descriptions, no amounts) the assistant LLM gets as examples. 0 = off.
  const assistantHistoryCount = useLocalStorage('assistantHistoryCount', 0)

  const defaultAccountSource = useLocalStorage('defaultAccountSource', null, { serializer: StorageSerializers.object })
  const defaultAccountDestination = useLocalStorage('defaultAccountDestination', null, { serializer: StorageSerializers.object })
  const defaultCategory = useLocalStorage('defaultCategory', null, { serializer: StorageSerializers.object })
  const defaultForeignCurrency = useLocalStorage('defaultForeignCurrency', null, { serializer: StorageSerializers.object })
  const defaultTransactionTimeAtMidnight = useLocalStorage('defaultTransactionTimeAtMidnight', false)

  const defaultTags = useLocalStorage('defaultTags', [], { serializer: StorageSerializers.object })
  const autoAddedTags = useLocalStorage('autoAddedTags', [], { serializer: StorageSerializers.object })

  const transactionListDefaultFilterAccount = useLocalStorage('transactionListDefaultFilterAccount', null, { serializer: StorageSerializers.object })
  const transactionListDefaultFilterDateStart = useLocalStorage('transactionListDefaultFilterDateStart', null)
  const transactionListDefaultFilterDateEnd = useLocalStorage('transactionListDefaultFilterDateEnd', null)

  const isForeignCurrencyAlwaysVisible = useLocalStorage('isForeignCurrencyAlwaysVisible', false)
  // Rates typed in by the user ({ RON: 4.55 }, per 1 USD). They win over the fetched exchange rates.
  const exchangeRateOverrides = useLocalStorage('exchangeRateOverrides', {})

  const quickValueButtons = useLocalStorage('quickValueButtons', ['-10', '-1', '+1', '+10'])

  const transactionFormFieldsConfig = useLocalStorage('transactionFormFieldsConfig', transactionFormFieldList)
  const transactionListFieldsConfig = useLocalStorage('transactionListFieldsConfig', transactionListFieldList)
  const transactionListGroupByDay = useLocalStorage('transactionListGroupByDay', true)
  const dashboardWidgetsConfig = useLocalStorage('dashboardWidgetsConfig', dashboardCardList)

  const dateFormat = useLocalStorage('dateFormat', DateUtils.FORMAT_ENGLISH_DATE)

  const copyCategoryToDescription = useLocalStorage('copyCategoryToDescription', false)
  const copyTagToDescription = useLocalStorage('copyTagToDescription', true)
  const copyTagToCategory = useLocalStorage('copyTagToCategory', true)

  const showTagSelectAsGrid = useLocalStorage('showTagSelectAsGrid', true)

  const numberFormat = useLocalStorage('numberFormat', NUMBER_FORMAT.eu)
  const weekStartsOn = useLocalStorage('weekStartsOn', 0)

  const lowerCaseTransactionDescription = useLocalStorage('lowerCaseTransactionDescription', false)
  const lowerCaseAccountName = useLocalStorage('lowerCaseAccountName', false)
  const lowerCaseCategoryName = useLocalStorage('lowerCaseCategoryName', true)
  const lowerCaseTagName = useLocalStorage('lowerCaseTagName', true)
  const stripAccents = useLocalStorage('stripAccents', true)

  const heroIcons = useLocalStorage('heroIcons', [transactionListHeroIcon.tags, transactionListHeroIcon.account])

  const budgetsEnabled = useLocalStorage('budgetsEnabled', true)
  const categoriesEnabled = useLocalStorage('categoriesEnabled', true)
  const tagsEnabled = useLocalStorage('tagsEnabled', true)
  const eventsEnabled = useLocalStorage('eventsEnabled', true)
  const piggyBanksEnabled = useLocalStorage('piggyBanksEnabled', false)
  const recurringTransactionsEnabled = useLocalStorage('recurringTransactionsEnabled', true)
  const subscriptionsEnabled = useLocalStorage('subscriptionsEnabled', false)

  // The event preselected on new transactions, until a date (yyyy-MM-dd) or, without one, until it is unpinned
  const pinnedEventId = useLocalStorage('pinnedEventId', null, { serializer: StorageSerializers.string })
  const pinnedEventUntil = useLocalStorage('pinnedEventUntil', null, { serializer: StorageSerializers.string })

  const dashboard = reactive({
    firstDayOfMonth: useLocalStorage('firstDayOfMonth', 1),
    showAccountAmounts: useLocalStorage('showAccountAmounts', true),
    showDecimal: useLocalStorage('showDecimals', false),
    areEmptyAccountsVisible: useLocalStorage('areEmptyAccountsVisible', false),
    excludedAccountsList: useLocalStorage('excludedAccountsList', []),
    excludedCategoriesList: useLocalStorage('excludedCategoriesList', []),
    excludedTagsList: useLocalStorage('excludedTagsList', []),
  })

  // Getters
  const profileDictionary = computed(() => {
    return keyBy(profileList.value, 'id')
  })

  const activeProfile = computed(() => {
    return profileDictionary.value[profileActiveId.value]
  })

  const shortProfileName = computed(() => {
    if (!activeProfile.value || profileList.value.length <= 1) {
      return null
    }
    const profileName = (activeProfile.value?.name ?? '').toLowerCase()
    return profileName.substring(0, 3)
  })

  // Actions
  function setProfile(profile) {
    profileActiveId.value = profile ? parseInt(profile?.id) : null
    useProfileStore().$patch(profile?.settings ?? {})
    // $patch deep-merges objects and never drops keys: the profile's overrides replace the current ones
    if (profile) {
      exchangeRateOverrides.value = profile.settings?.exchangeRateOverrides ?? {}
      pinnedEventId.value = profile.settings?.pinnedEventId ?? null
      pinnedEventUntil.value = profile.settings?.pinnedEventUntil ?? null
    }
  }

  function getProfileSettings() {
    let omitList = ['dashboard.showAccountAmounts', 'profileActiveId', 'profileList']
    let data = cloneDeep(useProfileStore().$state)
    let profile = profileList.value.find((item) => item.id === profileActiveId.value)

    return {
      id: profileActiveId.value,
      name: profile?.name,
      settings: {
        ...omit(data, omitList),
      },
    }
  }

  async function getProfiles({ showLoading = true } = {}) {
    const appStore = useAppStore()
    if (!appStore.syncProfileInDB) {
      // Without DB profiles the local settings still need the fields added since they were saved
      migrateProfile()
      return
    }

    const response = await new ProfileRepository().getAll({ showLoading })
    let responseData = response.data ?? []
    profileList.value = responseData

    if (responseData.length > 0) {
      let activeProfileObj = profileActiveId.value ? responseData.find((item) => item.id === profileActiveId.value) : null
      activeProfileObj = activeProfileObj ?? head(responseData)
      setProfile(activeProfileObj)
    }

    migrateProfile()
  }

  async function writeProfile() {
    const appStore = useAppStore()
    if (!appStore.syncProfileInDB || !profileActiveId.value) {
      return
    }

    let data = getProfileSettings()
    let requestData = ProfileTransformer.transformToApi(data)
    let response = await new ProfileRepository().update(data.id, requestData)
    if (ResponseUtils.isSuccess(response)) {
      let profileResponse = get(response, 'data.data')
      profileList.value = profileList.value.map((item) => (item.id === profileResponse.id ? profileResponse : item))
    }

    return response
  }

  function migrateProfile() {
    // If we add new fields for "transactionFormFieldsConfig" / "dashboardWidgetsConfig"
    // which the user doesn't have in localStorage add them as well
    const store = useProfileStore()
    store.transactionFormFieldsConfig = migrateTypeList(store.transactionFormFieldsConfig, transactionFormFieldList)
    store.transactionListFieldsConfig = migrateTypeList(store.transactionListFieldsConfig, transactionListFieldList)
    store.dashboardWidgetsConfig = migrateTypeList(store.dashboardWidgetsConfig, dashboardCardList)

    // If we changed the content of fixed lists update user settings
    startingPage.value = migrateType(startingPage.value, Page.typesList())
  }

  return {
    profileActiveId,
    profileList,
    darkTheme,
    language,
    startingPage,
    showAnimations,
    resetFormOnCreate,
    undoDelete,
    assistantTodoTagMatcher,
    assistantCurrency,
    autoFocusAssistant,
    assistantLlmContext,
    assistantHistoryCount,
    defaultAccountSource,
    defaultAccountDestination,
    defaultCategory,
    defaultForeignCurrency,
    defaultTransactionTimeAtMidnight,
    defaultTags,
    autoAddedTags,
    transactionListDefaultFilterAccount,
    transactionListDefaultFilterDateStart,
    transactionListDefaultFilterDateEnd,
    isForeignCurrencyAlwaysVisible,
    exchangeRateOverrides,
    quickValueButtons,
    transactionFormFieldsConfig,
    transactionListFieldsConfig,
    transactionListGroupByDay,
    dashboardWidgetsConfig,
    dateFormat,
    copyCategoryToDescription,
    copyTagToDescription,
    copyTagToCategory,
    showTagSelectAsGrid,
    numberFormat,
    weekStartsOn,
    lowerCaseTransactionDescription,
    lowerCaseAccountName,
    lowerCaseCategoryName,
    lowerCaseTagName,
    stripAccents,
    heroIcons,
    budgetsEnabled,
    categoriesEnabled,
    tagsEnabled,
    eventsEnabled,
    pinnedEventId,
    pinnedEventUntil,
    piggyBanksEnabled,
    recurringTransactionsEnabled,
    subscriptionsEnabled,
    dashboard,
    profileDictionary,
    activeProfile,
    shortProfileName,
    setProfile,
    getProfileSettings,
    getProfiles,
    writeProfile,
    migrateProfile,
  }
})
