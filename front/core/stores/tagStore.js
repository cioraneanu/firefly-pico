import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { keyBy, cloneDeep } from 'lodash-es'
import { useLocalStorage } from '@vueuse/core'
import TagRepository from '~/core/repository/TagRepository'
import TagTransformer from '~/core/transformers/TagTransformer'
import DateUtils from '~/core/utils/DateUtils'
import { eventStatus, getEventStatus, sortEvents } from '~/core/utils/EventUtils'
import { listToTree, setLevel, sortByPath, treeToList } from '~/core/utils/DataUtils'
import LanguageUtils from '~/core/utils/LanguageUtils.js'
import { useProfileStore } from '~/core/stores/profileStore'

export const useTagStore = defineStore('tag', () => {
  const tagList = useLocalStorage('tagList', [])
  const isLoadingTags = ref(false)

  const tagTodo = computed(() => {
    return useProfileStore().tagsEnabled ? tagList.value.find((tag) => tag?.attributes?.is_todo) : undefined
  })

  // Events are tags with their own screens. With events turned off they are ordinary tags again.
  // Looked up by id: copies kept elsewhere (default tags, forms) can be older than a conversion
  const isEvent = (tag) => !!useProfileStore().eventsEnabled && !!(tagDictionaryById.value[tag?.id] ?? tag)?.attributes?.is_event
  const eventList = computed(() => sortEvents(tagList.value.filter(isEvent)))
  const activeEventList = computed(() => eventList.value.filter((event) => getEventStatus(event) === eventStatus.active))
  const completedEventList = computed(() => eventList.value.filter((event) => getEventStatus(event) === eventStatus.completed))
  const regularTagList = computed(() => (useProfileStore().tagsEnabled ? tagList.value.filter((tag) => !isEvent(tag)) : []))

  const tagDictionaryByName = computed(() => {
    return keyBy(tagList.value, (item) => LanguageUtils.removeAccentsAndLowerCase(item?.attributes?.tag))
  })

  const tagDictionaryById = computed(() => {
    return keyBy(tagList.value, 'id')
  })

  const tagListHierarchy = computed(() => {
    let sortedList = sortByPath([...regularTagList.value], 'attributes.tag')
    const tree = listToTree(sortedList)
    return treeToList(tree)
  })

  async function fetchTags() {
    const profileStore = useProfileStore()
    if (!profileStore.tagsEnabled && !profileStore.eventsEnabled) {
      tagList.value = []
      return
    }
    isLoadingTags.value = true
    const list = await new TagRepository().getAllWithMerge()
    tagList.value = TagTransformer.transformFromApiList(list)

    let newTags = cloneDeep(tagList.value)
    setLevel(newTags)
    isLoadingTags.value = false
  }

  // A copy of a tag for its form, with the parent tag as an object and real dates (localStorage gives them back as text)
  const getEditableTag = (id) => {
    const tag = cloneDeep(tagDictionaryById.value[id])
    if (!tag) return tag
    tag.attributes.date = DateUtils.autoToDate(tag.attributes.date)
    tag.attributes.event_start_date = DateUtils.autoToDate(tag.attributes.event_start_date)
    if (tag.attributes.parent_id) tag.attributes.parentTag = tagDictionaryById.value[tag.attributes.parent_id]
    return tag
  }

  return {
    tagList,
    isLoadingTags,
    tagTodo,
    tagDictionaryByName,
    tagDictionaryById,
    tagListHierarchy,
    regularTagList,
    eventList,
    activeEventList,
    completedEventList,
    isEvent,
    getEditableTag,
    fetchTags,
  }
})
