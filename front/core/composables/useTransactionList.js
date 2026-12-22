import { get, isEqual, maxBy } from 'lodash-es'
import RouteConstants from '~/core/constants/RouteConstants'
import Currency from '~/core/models/Currency'
import Transaction from '~/core/models/Transaction'
import TransactionRepository from '~/core/repository/TransactionRepository'
import { convertCurrency } from '~/core/utils/CurrencyUtils'
import { formatNumber } from '~/core/utils/NumberUtils'
import { filterBagHasValues, getFiltersFromURL, saveToUrl } from '~/core/utils/FilterUtils'

// event: only that event's transactions, whatever the filters are.
// initialFilters: a list inside another page, with its own filters that stay out of the URL.
export function useTransactionList({ event = null, initialFilters = null } = {}) {
  const currencyStore = useCurrencyStore()
  const transactionRepository = new TransactionRepository()
  const filterDefinitions = Object.values(TransactionFilterUtils.filters)

  const getQuery = () => [toValue(event) && TransactionFilterUtils.filters.event.filter(toValue(event)), ...filtersBackendList.value].filter(Boolean).join(' ')
  const getAll = ({ page, pageSize }) =>
    getQuery() ? transactionRepository.searchTransaction({ page, pageSize, filters: [{ field: 'query', value: getQuery() }] }) : transactionRepository.getAll({ page, pageSize })

  const listState = useList({
    routeList: RouteConstants.ROUTE_TRANSACTION_LIST,
    routeForm: RouteConstants.ROUTE_TRANSACTION_ID,
    model: new Transaction(),
    getAll,
  })

  const { filters, filtersBackendList, filtersDisplayList, activeFilters, activeFiltersCount } = useListFilters({ filterDefinitions })
  // Read during setup, so the list's first page (asked on mount) already uses them
  const urlFilters = initialFilters ?? getFiltersFromURL(filterDefinitions)
  filters.value = initialFilters || filterBagHasValues(urlFilters) ? urlFilters : TransactionFilterUtils.getPredefinedFilters()

  const showSearchTotal = ref(false)
  const searchTotal = ref(null)
  const searchTotalCurrency = ref(null)
  const isComputingSearchTotal = ref(false)
  // The backend refuses to sum more than 500 transactions (422), and wide filters can time out first
  const isSearchTotalTooBig = ref(false)

  watch(filtersBackendList, (newValue, oldValue) => {
    if (isEqual(newValue, oldValue)) return
    searchTotal.value = null
    listState.onRefresh()
    if (showSearchTotal.value) onComputeSearchTotal()
  })

  watch(filters, (newValue, oldValue) => !initialFilters && !isEqual(newValue, oldValue) && saveToUrl(activeFilters.value))
  // A link to the open list with ?description= (the desktop ⌘K search) still applies it
  const route = useRoute()
  watch(
    () => route.query.description,
    (description) => !initialFilters && description && description !== filters.value.description && (filters.value = { ...filters.value, description }),
  )

  const onClearFilters = () => (filters.value = {})

  // "Calculate total" computes right away, and again whenever the filters change while it is shown
  const onToggleSearchTotal = () => {
    showSearchTotal.value = !showSearchTotal.value
    if (!showSearchTotal.value) return
    if (!get(currencyStore.exchangeRates, 'rates')) currencyStore.fetchExchangeRate()
    onComputeSearchTotal()
  }

  const searchTotalFormatted = computed(() => {
    const totals = get(searchTotal.value, 'totals') ?? []
    const targetCode = Currency.getCode(searchTotalCurrency.value)
    if (totals.length === 0 || !targetCode) return null
    const amount = totals.reduce((result, total) => result + (total.currency_code === targetCode ? total.amount : convertCurrency(total.amount, total.currency_code, targetCode)), 0)
    return isNaN(amount) ? null : `${formatNumber(amount, Currency.getDecimalPlaces(searchTotalCurrency.value) ?? 2)} ${Currency.getSymbol(searchTotalCurrency.value) ?? ''}`.trim()
  })

  // Filters changed while it ran: computes again for the new ones
  const onComputeSearchTotal = async () => {
    if (isComputingSearchTotal.value) return
    isComputingSearchTotal.value = true
    isSearchTotalTooBig.value = false
    const query = filtersBackendList.value.join(' ')
    const response = await transactionRepository.searchTransactionsTotal({ filters: [{ field: 'query', value: query }] })
    isComputingSearchTotal.value = false
    if (query !== filtersBackendList.value.join(' ')) return showSearchTotal.value && onComputeSearchTotal()
    isSearchTotalTooBig.value = !ResponseUtils.isSuccess(response)
    if (isSearchTotalTooBig.value) return

    searchTotal.value = get(response, 'data.data')
    if (!searchTotalCurrency.value) {
      const dominantTotal = maxBy(get(searchTotal.value, 'totals') ?? [], 'count')
      searchTotalCurrency.value = currencyStore.currenciesList.find((currency) => Currency.getCode(currency) === dominantTotal?.currency_code) ?? currencyStore.defaultCurrency
    }
  }

  return {
    ...listState,
    filters,
    filtersDisplayList,
    activeFilters,
    activeFiltersCount,
    onClearFilters,
    showSearchTotal,
    searchTotalCurrency,
    isComputingSearchTotal,
    isSearchTotalTooBig,
    searchTotalFormatted,
    onToggleSearchTotal,
  }
}
