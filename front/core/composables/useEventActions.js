import { isBefore, startOfDay } from 'date-fns'
import { cloneDeep, get } from 'lodash-es'
import RouteConstants from '~/core/constants/RouteConstants'
import Tag from '~/core/models/Tag'
import TagRepository from '~/core/repository/TagRepository'
import TransactionRepository from '~/core/repository/TransactionRepository'
import TagTransformer from '~/core/transformers/TagTransformer'
import { getEventDates } from '~/core/utils/EventUtils'

// What can be done with an event besides editing its fields
export function useEventActions(event) {
  const tagStore = useTagStore()
  const eventStore = useEventStore()
  const profileStore = useProfileStore()
  const { t } = useI18n()

  const isSaving = ref(false)

  // Firefly gets the whole tag every time, with `changes` on top
  const save = async (changes) => {
    if (isSaving.value) return false
    isSaving.value = true
    const { id } = toValue(event)
    const response = await new TagRepository().update(id, { ...TagTransformer.transformToApi(tagStore.getEditableTag(id)), ...changes })
    isSaving.value = false
    if (!ResponseUtils.isSuccess(response)) return false
    const saved = TagTransformer.transformFromApi(cloneDeep(get(response, 'data.data')))
    tagStore.tagList = tagStore.tagList.map((tag) => (tag.id === saved.id ? saved : tag))
    UIUtils.showToastSuccess(t('success'))
    return true
  }

  const isCompleted = computed(() => !!get(toValue(event), 'attributes.event_completed_at'))
  const complete = async () => {
    const { id } = toValue(event)
    if (await save({ event_completed_at: new Date().toISOString() })) await eventStore.unpinEvent(id)
  }
  const reopen = () => save({ event_completed_at: null })

  // The tag, its transactions and the event's details all stay, so it can become an event again
  const convertToTag = async () => {
    const { id } = toValue(event)
    if (!(await UIUtils.showConfirmation(t('event_page.convert_to_tag'), t('event_page.convert_to_tag_message'), t('event_page.convert_to_tag')))) return
    if (!(await save({ is_event: false }))) return
    await eventStore.unpinEvent(id)
    await navigateTo(profileStore.tagsEnabled ? `${RouteConstants.ROUTE_TAG_ID}/${id}` : RouteConstants.ROUTE_EVENT_LIST, { replace: true })
  }

  const canPin = computed(() => !isCompleted.value && !isPinned.value)
  // Suggested last day of a pin: the event's own. None = until it is unpinned
  const getPinSuggestion = () => {
    const { end } = getEventDates(toValue(event))
    return end && !isBefore(end, startOfDay(new Date())) ? end : null
  }
  const isPinned = computed(() => eventStore.isPinned(toValue(event)))
  const pin = async (until) => {
    await eventStore.pinEvent(toValue(event), until)
    UIUtils.showToastSuccess(t('event_page.pinned'))
  }
  const unpin = () => eventStore.pinEvent(null)

  // Takes the event off every split of the transaction. The transaction and its other tags stay
  const unlink = async (transaction) => {
    const name = LanguageUtils.removeAccentsAndLowerCase(Tag.getDisplayName(toValue(event)))
    const response = await new TransactionRepository().updateTags(transaction.id, (split) => (split.tags ?? []).filter((tag) => LanguageUtils.removeAccentsAndLowerCase(tag) !== name))
    const isSuccess = ResponseUtils.isSuccess(response)
    isSuccess ? UIUtils.showToastSuccess(t('event_page.unlinked')) : UIUtils.showToastError(t('event_page.link_failed'))
    return isSuccess
  }

  const addTransactionRoute = computed(() => `${RouteConstants.ROUTE_TRANSACTION_ID}?event_id=${toValue(event)?.id}`)

  return { isSaving, isCompleted, complete, reopen, convertToTag, isPinned, canPin, getPinSuggestion, pin, unpin, unlink, addTransactionRoute }
}
