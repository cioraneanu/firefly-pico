<template>
  <d-page :title="$t('events')" :description="$t('event_page.list_description')">
    <template #actions>
      <d-refresh-button :action="tagStore.fetchTags" />
      <d-button variant="primary" :icon="IconPlus" :to="RouteConstants.ROUTE_EVENT_ID">{{ $t('event_page.title_add') }}</d-button>
    </template>

    <div class="flex flex-wrap items-center gap-2">
      <d-search v-model="search" :count="list.length" />
      <span class="flex-1" />
      <d-tabs v-model="status" :options="statusOptions" />
    </div>
    <d-list>
      <d-event-list-item v-for="event in list" :key="event.id" :value="event" />
      <d-empty v-if="!list.length" :icon="IconConfetti" :title="isFiltered ? $t('general.list_no_results') : null">
        <d-button v-if="isFiltered" size="sm" @click="clearFilters">{{ $t('filters.clear') }}</d-button>
      </d-empty>
    </d-list>

    <d-event-dialog v-if="isOpen" />
  </d-page>
</template>

<script setup>
import { IconConfetti, IconPlus } from '@tabler/icons-vue'
import RouteConstants from '~/core/constants/RouteConstants'

const tagStore = useTagStore()
const { isOpen } = useRouteDialog(RouteConstants.ROUTE_EVENT_LIST)
const { list, search, status, statusOptions, isFiltered, clearFilters } = useEventList()
</script>
