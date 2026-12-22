<template>
  <d-select
    v-model="model"
    create="event"
    :options="tagStore.eventList"
    :get-label="(event) => Tag.getDisplayName(event)"
    :get-icon="(event) => Tag.getIcon(event) ?? IconConfetti"
    :get-meta="getMeta"
    :icon="IconConfetti"
    :placeholder="$t('event_page.select')"
    clearable
  />
</template>

<script setup>
import { IconConfetti } from '@tabler/icons-vue'
import Tag from '~/core/models/Tag'
import { eventStatus, getEventStatus } from '~/core/utils/EventUtils'

const model = defineModel()
const tagStore = useTagStore()
const { t } = useI18n()

// The list starts with the active events, the others say why they come later
const getMeta = (event) => (!event || getEventStatus(event) === eventStatus.active ? null : t(getEventStatus(event).t))
</script>
