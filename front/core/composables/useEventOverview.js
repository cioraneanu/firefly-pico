import { get } from 'lodash-es'
import TablerIconConstants from '~/core/constants/TablerIconConstants'
import Category from '~/core/models/Category'
import Tag from '~/core/models/Tag'
import { formatEventPeriod, getEventDuration } from '~/core/utils/EventUtils'

// The page of one event (/events/:id)
export function useEventOverview() {
  const tagStore = useTagStore()
  const eventStore = useEventStore()
  const currencyStore = useCurrencyStore()
  const categoryStore = useCategoryStore()
  const { t } = useI18n()

  const id = useRoute().params.id
  const event = computed(() => {
    const tag = tagStore.tagDictionaryById[id]
    return tagStore.isEvent(tag) ? tag : null
  })
  const name = computed(() => Tag.getDisplayName(event.value))
  const icon = computed(() => Tag.getIcon(event.value) ?? TablerIconConstants.event)
  const description = computed(() => get(event.value, 'attributes.description'))
  const period = computed(() => formatEventPeriod(event.value))

  const { summary, status, currency, totals, budgetProgress, transactionsCount, formatAmount, netCostFormatted, expensesFormatted, incomeFormatted, percentageFormatted } = useEventSummary(event)

  // ---

  const error = ref(null)
  const isLoading = ref(false)

  const refresh = async () => {
    if (!event.value || isLoading.value) return
    isLoading.value = true
    error.value = await eventStore.fetchSummary(event.value)
    if (summary.value?.unconverted.length && !get(currencyStore.exchangeRates, 'rates')) await currencyStore.fetchExchangeRate()
    isLoading.value = false
  }

  // Runs again when a transaction changes while the page is open, also during a running calculation
  const isFresh = computed(() => eventStore.isSummaryFresh(event.value))
  watch([isFresh, isLoading], () => !isFresh.value && !isLoading.value && !error.value && refresh(), { immediate: true })

  // ---

  const isComplete = computed(() => !!totals.value?.isComplete)
  const remainingFormatted = computed(() => {
    if (!budgetProgress.value) return null
    const { isOver, remaining } = budgetProgress.value
    return t(isOver ? 'event_page.over_budget_by' : 'event_page.remaining_amount', { amount: formatAmount(Math.abs(remaining)) })
  })
  const durationDays = computed(() => getEventDuration(event.value))
  const participants = computed(() => parseInt(get(event.value, 'attributes.event_participants')) || null)

  // Averages over the whole period of the event, only with a complete total
  const getAverage = (...divisors) => (isComplete.value && divisors.every(Boolean) ? divisors.reduce((result, divisor) => result / divisor, totals.value.netCost) : null)
  const costPerDay = computed(() => getAverage(durationDays.value))
  const costPerPerson = computed(() => getAverage(participants.value))
  const costPerPersonPerDay = computed(() => getAverage(participants.value, durationDays.value))

  const stats = computed(() =>
    [
      { label: t('event_page.duration_days'), value: durationDays.value },
      { label: t('event_page.participants'), value: participants.value },
      { label: t('event_page.cost_per_day'), value: costPerDay.value !== null && formatAmount(costPerDay.value) },
      { label: t('event_page.cost_per_person'), value: costPerPerson.value !== null && formatAmount(costPerPerson.value) },
      { label: t('event_page.cost_per_person_per_day'), value: costPerPersonPerDay.value !== null && formatAmount(costPerPersonPerDay.value) },
    ].filter(({ value }) => value),
  )

  const categoryBreakdown = computed(() =>
    (totals.value?.categories ?? []).map((item) => {
      const category = categoryStore.categoryDictionary[item.id]
      return {
        ...item,
        key: item.id ?? 'none',
        category,
        name: item.id ? Category.getDisplayName(category) || item.name : t('event_page.uncategorized'),
        icon: Category.getIcon(category) ?? TablerIconConstants.category,
        amountFormatted: formatAmount(item.amount),
        percentageFormatted: `${Math.round(item.percentage)}%`,
      }
    }),
  )
  // Filters of the event's transactions for a tapped category. One Pico doesn't know can't be filtered
  const getCategoryFilters = (item) => (item.id ? item.category && { category: item.category } : { withoutCategory: true })

  // What was recorded, before any conversion. Only worth showing when there is more than the event's own currency
  const currencyBreakdown = computed(() => {
    const list = (summary.value?.currencies ?? []).map((item) => {
      const itemCurrency = currencyStore.currencyDictionary[item.currency_id]
      return {
        key: item.currency_id,
        code: item.currency_code,
        expenses: formatAmount(item.expenses, itemCurrency),
        income: formatAmount(item.income, itemCurrency),
        netCost: formatAmount(item.net_cost, itemCurrency),
      }
    })
    return list.length > 1 || list.some(({ key }) => key !== currency.value?.id) ? list : []
  })

  const missingRatesMessage = computed(() => (totals.value && !isComplete.value ? t('event_page.missing_rates', { currencies: totals.value.missingCurrencies.join(', ') }) : null))

  return {
    id,
    event,
    name,
    icon,
    description,
    period,
    status,
    summary,
    isLoading,
    error,
    refresh,
    totals,
    isComplete,
    formatAmount,
    netCostFormatted,
    expensesFormatted,
    incomeFormatted,
    percentageFormatted,
    budgetProgress,
    remainingFormatted,
    transactionsCount,
    durationDays,
    costPerDay,
    costPerPerson,
    costPerPersonPerDay,
    stats,
    categoryBreakdown,
    getCategoryFilters,
    currencyBreakdown,
    missingRatesMessage,
  }
}
