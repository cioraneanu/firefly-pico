import Subscription from '~/core/models/Subscription'
import Currency from '~/core/models/Currency'
import { convertCurrency } from '~/core/utils/CurrencyUtils'
import { withoutDeleted } from '~/core/utils/DeleteUtils'
import { formatNumber } from '~/core/utils/NumberUtils'

// Cost of the active subscriptions, converted into the dashboard currency like every dashboard card
export function useSubscriptionTotals() {
  const subscriptionStore = useSubscriptionStore()
  const dashboardStore = useDashboardStore()
  const currencyStore = useCurrencyStore()
  const currency = computed(() => dashboardStore.dashboardCurrency ?? currencyStore.defaultCurrency)

  // Without an exchange rate the amount can't be converted: leave it out instead of turning every total into NaN
  const toDashboardCurrency = (amount, currencyCode) => {
    const target = Currency.getCode(currency.value)
    const converted = currencyCode === target ? amount : convertCurrency(amount, currencyCode, target)
    return Number.isFinite(converted) ? converted : 0
  }

  const monthlyTotal = computed(() =>
    withoutDeleted(subscriptionStore.subscriptionList)
      .filter((subscription) => Subscription.isActive(subscription))
      .reduce((sum, subscription) => sum + toDashboardCurrency(Subscription.getMonthlyCost(subscription), Subscription.getCurrencyCode(subscription)), 0),
  )
  const format = (amount) => formatNumber(amount, Currency.getDecimalPlaces(currency.value) ?? 2)
  const monthly = computed(() => format(monthlyTotal.value))
  const yearly = computed(() => format(monthlyTotal.value * 12))
  const currencySymbol = computed(() => Currency.getSymbol(currency.value) ?? '')

  return { monthly, yearly, currencySymbol, toDashboardCurrency }
}
