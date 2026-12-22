import { uniqBy } from 'lodash-es'

// Splits one list of tags (a transaction, a template, ...) into its ordinary tags and its event.
// Changing one side keeps the other. An extra event (set outside Pico) is kept too: only the shown one is replaced.
export function useEventTags(allTags) {
  const { isEvent } = useTagStore()

  const list = computed(() => (allTags.value ?? []).filter(Boolean))
  const events = computed(() => list.value.filter(isEvent))
  const save = (tags) => (allTags.value = uniqBy(tags.filter(Boolean), 'id'))

  const tags = computed({
    get: () => list.value.filter((tag) => !isEvent(tag)),
    set: (value) => save([...(value ?? []), ...events.value]),
  })
  const event = computed({
    get: () => events.value[0] ?? null,
    set: (value) => save([...tags.value, value, ...events.value.slice(1)]),
  })

  return { tags, event }
}
