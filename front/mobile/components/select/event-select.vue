<template>
  <app-select
    v-model="modelValue"
    create="event"
    :label="$t('event')"
    :popup-title="$t('event_page.select')"
    :list="tagStore.eventList"
    :get-display-value="(event) => Tag.getDisplayName(event)"
    :get-icon-value="(event) => Tag.getIcon(event) ?? TablerIconConstants.event"
    :get-meta-value="getMeta"
  >
    <template #top-right>
      <app-refresh-button :refresh="tagStore.fetchTags" />
    </template>
  </app-select>
</template>

<script setup>
import Tag from '~/core/models/Tag'
import TablerIconConstants from '~/core/constants/TablerIconConstants'
import { eventStatus, getEventStatus } from '~/core/utils/EventUtils'

const tagStore = useTagStore()
const modelValue = defineModel()
const { t } = useI18n()

// The list starts with the active events, the others say why they come later
const getMeta = (event) => (getEventStatus(event) === eventStatus.active ? null : t(getEventStatus(event).t))
</script>
