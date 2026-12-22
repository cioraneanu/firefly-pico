import Tag from '~/core/models/Tag'
import { eventStatusList, getEventStatus } from '~/core/utils/EventUtils'

export function useEventList() {
  const tagStore = useTagStore()
  const { t } = useI18n()

  const search = ref('')
  // null = all
  const status = ref(null)
  // The plural form: a status chip describes one event, this filter all of them
  const statusOptions = computed(() => [{ label: t('event_page.all'), value: null }, ...eventStatusList.map(({ code, t: key }) => ({ label: t(key, 2), value: code }))])

  const normalize = (text) => LanguageUtils.removeAccentsAndLowerCase(text ?? '')
  const isFiltered = computed(() => !!search.value || !!status.value)
  const list = computed(() =>
    tagStore.eventList.filter((event) => normalize(Tag.getDisplayName(event)).includes(normalize(search.value)) && (!status.value || getEventStatus(event).code === status.value)),
  )

  const clearFilters = () => {
    search.value = ''
    status.value = null
  }

  return { list, search, status, statusOptions, isFiltered, clearFilters }
}
