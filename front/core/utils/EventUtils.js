import { differenceInCalendarDays, startOfDay } from 'date-fns'
import { get, orderBy, sumBy } from 'lodash-es'
import DateUtils from '~/core/utils/DateUtils'
import { convertCurrency } from '~/core/utils/CurrencyUtils'

// In the order the lists show them
export const eventStatus = {
  active: { code: 'active', t: 'event_page.active' },
  upcoming: { code: 'upcoming', t: 'event_page.upcoming' },
  past: { code: 'past', t: 'event_page.past' },
  completed: { code: 'completed', t: 'event_page.completed' },
}
export const eventStatusList = Object.values(eventStatus)

export const getEventDates = (event) => ({
  start: DateUtils.autoToDate(get(event, 'attributes.event_start_date')),
  end: DateUtils.autoToDate(get(event, 'attributes.date')),
})

// Never stored: only "completed" is the user's choice, the rest follows from the dates
export const getEventStatus = (event, today = new Date()) => {
  const { start, end } = getEventDates(event)
  if (get(event, 'attributes.event_completed_at')) return eventStatus.completed
  if (start && differenceInCalendarDays(start, today) > 0) return eventStatus.upcoming
  if (end && differenceInCalendarDays(end, today) < 0) return eventStatus.past
  return eventStatus.active
}

// Active, upcoming, past, completed. The nearest upcoming event goes first, the other groups start with the most recent one
export const sortEvents = (events) => {
  const getTime = (event) => {
    const { start, end } = getEventDates(event)
    const time = startOfDay(start ?? end ?? 0).getTime()
    return getEventStatus(event) === eventStatus.upcoming ? -time : time
  }
  return orderBy(events, [(event) => eventStatusList.indexOf(getEventStatus(event)), getTime], ['asc', 'desc'])
}

// Both ends count. Null without a valid period
export const getEventDuration = (event) => {
  const { start, end } = getEventDates(event)
  const days = start && end ? differenceInCalendarDays(end, start) + 1 : 0
  return days > 0 ? days : null
}

export const formatEventPeriod = (event) => {
  const { start, end } = getEventDates(event)
  return start || end
    ? [start, end]
        .map((date) => DateUtils.dateToUI(date) ?? '')
        .join(' – ')
        .trim()
    : ''
}

// The backend totals what Firefly recorded in the event's currency and lists the rest in its own currencies ("unconverted").
// Those are added here at the current exchange rates (isEstimate). A currency without a rate is left out and reported in missingCurrencies.
export const getEventTotals = (summary, currencyCode) => {
  const totals = { expenses: summary.expenses, income: summary.income, isEstimate: false, missingCurrencies: [] }
  const categories = new Map()
  const addCategories = (list, convert) =>
    list.forEach(({ category_id: id, category_name: name, amount }) => categories.set(id, { id, name, amount: (categories.get(id)?.amount ?? 0) + convert(amount) }))

  addCategories(summary.categories, (amount) => amount)
  summary.unconverted.forEach((item) => {
    const isSameCurrency = item.currency_code === currencyCode
    const convert = (amount) => (isSameCurrency ? amount : convertCurrency(amount, item.currency_code, currencyCode))
    if (!Number.isFinite(convert(1))) return totals.missingCurrencies.push(item.currency_code)
    totals.expenses += convert(item.expenses)
    totals.income += convert(item.income)
    totals.isEstimate ||= !isSameCurrency
    addCategories(item.categories, convert)
  })

  const list = orderBy([...categories.values()], 'amount', 'desc')
  const gross = sumBy(list, 'amount')
  return {
    ...totals,
    netCost: totals.expenses - totals.income,
    isComplete: totals.missingCurrencies.length === 0,
    categories: list.map((category) => ({ ...category, percentage: gross > 0 ? (category.amount / gross) * 100 : 0 })),
  }
}

// Null without a budget or a complete total. The bar stays between 0 and 100, the percentage is the real one
export const getEventBudget = (event, totals) => {
  const budget = parseFloat(get(event, 'attributes.event_budget'))
  if (!(budget > 0) || !totals?.isComplete) return null
  const percentage = (totals.netCost / budget) * 100
  return { budget, remaining: budget - totals.netCost, percentage, barPercentage: Math.min(100, Math.max(0, percentage)), isOver: totals.netCost > budget }
}
