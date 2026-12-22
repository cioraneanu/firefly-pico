import { defineStore } from 'pinia'
import { computed } from 'vue'
import { useLocalStorage } from '@vueuse/core'
import { get, omit } from 'lodash-es'
import EventRepository from '~/core/repository/EventRepository'
import DateUtils from '~/core/utils/DateUtils'
import ResponseUtils from '~/core/utils/ResponseUtils'
import { eventStatus, getEventStatus } from '~/core/utils/EventUtils'
import { areIntEqual } from '~/core/utils/DataUtils'

// Transactions can also change in Firefly itself: a summary is only trusted for a while
const SUMMARY_LIFETIME = 15 * 60 * 1000

const hash = (text) => [...text].reduce((result, char) => (Math.imul(31, result) + char.charCodeAt(0)) | 0, 0)

// The events themselves are tags (tagStore). Here are their calculated summaries and the pinned event.
export const useEventStore = defineStore('event', () => {
  const summaryCache = useLocalStorage('eventSummaries', { scope: null, summaries: {} })
  const pendingRequests = new Map()
  let staleCount = 0

  // Summaries belong to one backend, user and profile. For any other one the cache is empty
  const scope = computed(() => {
    const { picoBackendURL, authToken } = useAppStore()
    return hash([picoBackendURL, authToken, useProfileStore().profileActiveId].join('|'))
  })
  const summaries = computed(() => (summaryCache.value.scope === scope.value ? summaryCache.value.summaries : {}))

  // The last calculated summary (it can be stale), null when there is none
  const getSummary = (event) => summaries.value[event?.id]?.data ?? null

  const isSummaryFresh = (event) => {
    const summary = summaries.value[event?.id]
    return !!summary && !summary.isStale && Date.now() - summary.fetchedAt < SUMMARY_LIFETIME
  }

  // Resolves with null, or the message of the error. A calculation already running is not started twice
  function fetchSummary({ id }) {
    const key = `${scope.value}:${id}`
    if (!pendingRequests.has(key))
      pendingRequests.set(
        key,
        requestSummary(id).finally(() => pendingRequests.delete(key)),
      )
    return pendingRequests.get(key)
  }

  async function requestSummary(id) {
    const startScope = scope.value
    const startStaleCount = staleCount
    const response = await new EventRepository().getSummary(id)
    if (!ResponseUtils.isSuccess(response)) return get(response, 'data.message') || useNuxtApp().$i18n.t('event_page.summary_failed')

    // The profile or the user changed meanwhile: this answer is not theirs
    if (startScope !== scope.value) return null
    const entry = { data: get(response, 'data.data'), fetchedAt: Date.now(), isStale: startStaleCount !== staleCount }
    summaryCache.value = { scope: startScope, summaries: { ...summaries.value, [id]: entry } }
    return null
  }

  // Another reporting currency: the old amounts mean nothing next to the new budget
  function dropSummary(id) {
    staleCount++
    summaryCache.value = { scope: scope.value, summaries: omit(summaries.value, id) }
  }

  function markSummariesStale() {
    staleCount++
    Object.values(summaries.value).forEach((summary) => (summary.isStale = true))
  }

  // ---

  // Read on every use (not cached), so a pin ends with its last day
  const getPinnedEvent = () => {
    const { pinnedEventId, pinnedEventUntil } = useProfileStore()
    const event = pinnedEventId && useTagStore().tagDictionaryById[pinnedEventId]
    const isExpired = pinnedEventUntil && DateUtils.dateToString(new Date()) > pinnedEventUntil
    return event && !isExpired && useTagStore().isEvent(event) && getEventStatus(event) !== eventStatus.completed ? event : null
  }

  const isPinned = (event) => !!event && getPinnedEvent()?.id === event.id

  async function pinEvent(event, until = null) {
    const profileStore = useProfileStore()
    profileStore.pinnedEventId = event?.id ?? null
    profileStore.pinnedEventUntil = event ? DateUtils.dateToString(until) : null
    await profileStore.writeProfile()
  }

  // For events that were completed, deleted or turned into a tag
  const unpinEvent = async (id) => areIntEqual(useProfileStore().pinnedEventId, id) && (await pinEvent(null))

  return { summaryCache, getSummary, isSummaryFresh, fetchSummary, dropSummary, markSummariesStale, getPinnedEvent, isPinned, pinEvent, unpinEvent }
})
