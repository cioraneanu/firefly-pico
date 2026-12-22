import { chunk, groupBy, uniqBy } from 'lodash-es'
import Tag from '~/core/models/Tag'
import Transaction from '~/core/models/Transaction'
import TransactionRepository from '~/core/repository/TransactionRepository'
import { getEventDates } from '~/core/utils/EventUtils'
import { formatNumber } from '~/core/utils/NumberUtils'

const PARALLEL_REQUESTS = 5

// Adds existing transactions to an event. What gets selected are splits: one transaction can hold splits of different events.
export function useEventLink(event) {
  const tagStore = useTagStore()
  const { t } = useI18n()

  // The event's period is only a suggestion, clearing the dates shows everything
  const { start: dateStart, end: dateEnd } = getEventDates(toValue(event))
  const list = useTransactionList({ initialFilters: { dateStart, dateEnd } })

  const selected = ref([])
  const isLinking = ref(false)
  const progress = ref({ done: 0, total: 0 })
  const failedCount = ref(0)

  const normalize = (name) => LanguageUtils.removeAccentsAndLowerCase(name)
  const eventName = computed(() => Tag.getDisplayName(toValue(event)))
  const isThisEvent = (name) => normalize(name) === normalize(eventName.value)
  const getOtherEvents = (names) => (names ?? []).filter((name) => !isThisEvent(name) && tagStore.isEvent(tagStore.tagDictionaryByName[normalize(name)]))

  // One row per split
  const getRows = (transaction) =>
    Transaction.getSplits(transaction).map((split) => {
      const events = (split.tags ?? []).filter((tag) => tagStore.isEvent(tag))
      return {
        id: split.transaction_journal_id,
        transactionId: transaction.id,
        split,
        amount: formatNumber(split.amount, 2),
        currency: split.currency_symbol ?? split.currency_code ?? '',
        isLinked: events.some((tag) => tag.id === toValue(event).id),
        otherEvents: events.filter((tag) => tag.id !== toValue(event).id).map(Tag.getDisplayName),
      }
    })
  const rows = computed(() => list.list.value.flatMap(getRows))

  const isSelected = (row) => selected.value.some(({ id }) => id === row.id)
  const toggle = (row) => {
    if (row.isLinked || isLinking.value) return
    selected.value = isSelected(row) ? selected.value.filter(({ id }) => id !== row.id) : [...selected.value, row]
  }

  // Everything loaded so far. Rows of another event are only added one by one, on purpose
  const selectable = computed(() => rows.value.filter((row) => !row.isLinked && !row.otherEvents.length))
  const isAllSelected = computed(() => selectable.value.length > 0 && selectable.value.every(isSelected))
  const toggleAll = () => (selected.value = isAllSelected.value ? [] : uniqBy([...selected.value, ...selectable.value], 'id'))

  // Net cost of the selection, only when it is all in one currency
  const selectedTotal = computed(() => {
    const [first, ...others] = selected.value.map(({ split }) => split)
    if (!first || others.some((split) => split.currency_id !== first.currency_id)) return null
    const signs = { [Transaction.types.expense.code]: 1, [Transaction.types.income.code]: -1 }
    const total = selected.value.reduce((result, { split }) => result + (signs[split.type?.code] ?? 0) * (parseFloat(split.amount) || 0), 0)
    return `${formatNumber(total, 2)} ${first.currency_symbol ?? first.currency_code ?? ''}`.trim()
  })

  // Splits that got another event after the list was loaded are left alone, the user only agreed to move the ones they saw
  const linkTransaction = async (transactionId, rows) => {
    const response = await new TransactionRepository().updateTags(transactionId, (split) => {
      const tags = split.tags ?? []
      const row = rows.find(({ id }) => id === split.transaction_journal_id)
      if (!row) return tags
      const otherEvents = getOtherEvents(tags)
      if (otherEvents.some((name) => !row.otherEvents.some((known) => normalize(known) === normalize(name)))) {
        // Now shown on the row, so trying again asks first
        row.otherEvents = otherEvents
        return null
      }
      return [...tags.filter((name) => !otherEvents.includes(name) && !isThisEvent(name)), eventName.value]
    })
    return ResponseUtils.isSuccess(response)
  }

  // Resolves with true when everything was linked. What failed stays selected, so linking again retries only that
  const link = async () => {
    const movedCount = selected.value.filter((row) => row.otherEvents.length).length
    if (isLinking.value || !selected.value.length) return false
    if (movedCount && !(await UIUtils.showConfirmation(t('event_page.move_title'), t('event_page.move_message', { count: movedCount }), t('event_page.move')))) return false

    const groups = Object.entries(groupBy(selected.value, 'transactionId'))
    isLinking.value = true
    failedCount.value = 0
    progress.value = { done: 0, total: selected.value.length }
    for (const batch of chunk(groups, PARALLEL_REQUESTS)) {
      await Promise.all(
        batch.map(async ([transactionId, rows]) => {
          const isSuccess = await linkTransaction(transactionId, rows).catch(() => false)
          progress.value.done += rows.length
          if (isSuccess) selected.value = selected.value.filter((row) => row.transactionId !== transactionId)
          else failedCount.value += rows.length
        }),
      )
    }
    isLinking.value = false

    const linkedCount = progress.value.total - failedCount.value
    if (failedCount.value) {
      UIUtils.showToastError(t('event_page.link_result', { linked: linkedCount, failed: failedCount.value }))
      list.onRefresh()
      return false
    }
    UIUtils.showToastSuccess(t('event_page.linked', { count: linkedCount }), 2000)
    return true
  }

  const isEmpty = computed(() => rows.value.length === 0)
  const getRowEvents = (row) => row.otherEvents.join(', ')

  return { ...list, rows, isEmpty, selected, isSelected, toggle, isAllSelected, toggleAll, selectedTotal, isLinking, progress, failedCount, link, getRowEvents }
}
