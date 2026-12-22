import { get } from 'lodash-es'
import Currency from '~/core/models/Currency'
import { getEventBudget, getEventStatus, getEventTotals } from '~/core/utils/EventUtils'
import { formatNumber } from '~/core/utils/NumberUtils'

// The last calculated summary of an event, ready to show. Everything is null until it was calculated once.
export function useEventSummary(event) {
  const eventStore = useEventStore()
  const currencyStore = useCurrencyStore()

  const summary = computed(() => eventStore.getSummary(toValue(event)))
  const status = computed(() => getEventStatus(toValue(event)))
  const currency = computed(() => currencyStore.currencyDictionary[summary.value?.currency_id ?? get(toValue(event), 'attributes.event_currency_id')] ?? currencyStore.defaultCurrency)
  const totals = computed(() => (summary.value ? getEventTotals(summary.value, Currency.getCode(currency.value)) : null))
  const budgetProgress = computed(() => getEventBudget(toValue(event), totals.value))
  const transactionsCount = computed(() => summary.value?.transactions_count ?? null)

  const formatAmount = (amount, amountCurrency = currency.value) => `${formatNumber(amount, Currency.getDecimalPlaces(amountCurrency) ?? 2)} ${Currency.getSymbol(amountCurrency) ?? ''}`.trim()
  // "≈" = partly converted at today's rates. Without all the rates there is no total to show
  const formatTotal = (key) => computed(() => (totals.value?.isComplete ? `${totals.value.isEstimate ? '≈ ' : ''}${formatAmount(totals.value[key])}` : '—'))
  const [netCostFormatted, expensesFormatted, incomeFormatted] = ['netCost', 'expenses', 'income'].map(formatTotal)
  const percentageFormatted = computed(() => budgetProgress.value && `${formatNumber(budgetProgress.value.percentage, 0)}%`)

  return { summary, status, currency, totals, budgetProgress, transactionsCount, formatAmount, netCostFormatted, expensesFormatted, incomeFormatted, percentageFormatted }
}
