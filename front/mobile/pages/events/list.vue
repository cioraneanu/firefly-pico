<template>
  <div class="mx-page">
    <app-top-toolbar>
      <template #right>
        <app-button-list-add @click="onAdd" />
      </template>
    </app-top-toolbar>

    <main class="mx-body">
      <app-list v-model:refreshing="isRefreshing" finished @refresh="onRefresh">
        <template v-if="tagStore.eventList.length > 0">
          <app-list-search v-model="search" :placeholder="$t('event_page.search')" />
          <app-tabs v-model="status" :items="statusOptions" class="mx-seg--sm" />
        </template>

        <div v-if="list.length > 0" class="mx-list">
          <event-list-item v-for="item in list" :key="item.id" :value="item" @click="navigateTo(`${RouteConstants.ROUTE_EVENT_ID}/${item.id}`)" />
        </div>

        <empty-list v-else-if="isFiltered" filtered>
          <template #action>
            <button type="button" class="mx-btn out" @click="clearFilters">{{ $t('general.clear_filters') }}</button>
          </template>
        </empty-list>

        <empty-list v-else :icon="TablerIconConstants.event" :hint="$t('event_page.empty_hint')">
          <template #action>
            <button type="button" class="mx-btn pri" @click="onAdd">{{ $t('event_page.title_add') }}</button>
          </template>
        </empty-list>
      </app-list>
    </main>
  </div>
</template>

<script setup>
import RouteConstants from '~/core/constants/RouteConstants'
import TablerIconConstants from '~/core/constants/TablerIconConstants'
import { useToolbar } from '~/mobile/composables/useToolbar'
import { animateSwipeList } from '~/core/utils/AnimationUtils.js'

const tagStore = useTagStore()
const { list, search, status, statusOptions, isFiltered, clearFilters } = useEventList()

const onAdd = () => navigateTo(RouteConstants.ROUTE_EVENT_ID)

const isRefreshing = ref(false)
const onRefresh = async () => {
  isRefreshing.value = true
  await tagStore.fetchTags()
  isRefreshing.value = false
}

const { t } = useI18n()
useToolbar().init({
  title: t('events'),
  backRoute: RouteConstants.ROUTE_EXTRAS,
})

animateSwipeList(list)
</script>
