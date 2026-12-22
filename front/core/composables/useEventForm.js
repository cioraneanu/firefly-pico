import { get, isNil, omitBy } from 'lodash-es'
import RouteConstants from '~/core/constants/RouteConstants'
import Event from '~/core/models/Event'
import TagTransformer from '~/core/transformers/TagTransformer'
import { areIntEqual } from '~/core/utils/DataUtils'
import { rule } from '~/core/utils/ValidationUtils'
import { generateChildren } from '~/core/utils/VueUtils'

export function useEventForm(options = {}) {
  const tagStore = useTagStore()
  const eventStore = useEventStore()
  const currencyStore = useCurrencyStore()
  const inlineCreate = inject(selectCreateKey, null)
  const { t } = useI18n()
  const route = useRoute()

  const onEvent = (event, payload) => {
    if (event === useFormEvent.postSave) {
      const { id, attributes } = get(payload, 'data.data')
      if (previousCurrencyId && !areIntEqual(previousCurrencyId, attributes.event_currency_id)) eventStore.dropSummary(id)
      if (!inlineCreate) goBackTo(`${RouteConstants.ROUTE_EVENT_ID}/${id}`)
    }
    options.onEvent?.(event, payload)
  }

  const form = useEntityForm({
    list: toRef(tagStore, 'tagList'),
    transformer: TagTransformer,
    routeList: RouteConstants.ROUTE_EVENT_LIST,
    // A saved event opens its overview instead of staying in the form
    routeForm: null,
    resetOnCreate: false,
    model: new Event(),
    fetchItem: () => setItem(tagStore.getEditableTag(route.params.id)),
    ...options,
    onEvent,
  })

  let previousCurrencyId = null
  const setItem = (tag) => {
    if (!tag) return
    // Fields the tag never had start like the ones of a new event
    const attributes = { ...form.item.value.attributes, ...omitBy(tag.attributes, isNil), is_event: true }
    previousCurrencyId = tag.attributes.event_currency_id
    form.item.value = { ...tag, attributes }
  }

  // "Convert to event" (?tag_id=) opens the new event form on an existing tag: saving updates that tag, so its transactions stay
  const isConverting = computed(() => !inlineCreate && !route.params.id && !!route.query.tag_id)
  onMounted(() => {
    const tag = isConverting.value && tagStore.getEditableTag(route.query.tag_id)
    if (tag && !tag.attributes.is_todo) setItem(tag)
  })

  const fields = generateChildren(form.item, [
    { computed: 'name', parentKey: 'attributes.tag' },
    { computed: 'icon', parentKey: 'attributes.icon' },
    { computed: 'description', parentKey: 'attributes.description' },
    { computed: 'startDate', parentKey: 'attributes.event_start_date' },
    { computed: 'endDate', parentKey: 'attributes.date' },
    { computed: 'budget', parentKey: 'attributes.event_budget' },
    { computed: 'participants', parentKey: 'attributes.event_participants' },
  ])
  const currency = computed({
    get: () => currencyStore.currencyDictionary[get(form.item.value, 'attributes.event_currency_id')],
    set: (value) => (form.item.value.attributes.event_currency_id = value?.id ?? null),
  })

  const endDateRules = computed(() => [rule.afterDate(fields.startDate.value, true)])
  const budgetRules = computed(() => (isStringEmpty(fields.budget.value) ? [] : [rule.positive()]))
  const participantsRules = computed(() => (isStringEmpty(fields.participants.value) ? [] : [rule.integerRange(1, 1000)]))

  const title = computed(() => {
    if (isConverting.value) return t('event_page.convert_to_event')
    return form.itemId.value ? t('event_page.title_edit') : t('event_page.title_add')
  })

  return { ...form, ...fields, currency, endDateRules, budgetRules, participantsRules, isConverting, title }
}
