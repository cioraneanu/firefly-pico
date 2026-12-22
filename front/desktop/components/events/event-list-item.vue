<template>
  <d-list-item :title="Tag.getDisplayName(value)" :icon="Tag.getIcon(value) ?? IconConfetti" :to="`${RouteConstants.ROUTE_EVENT_ID}/${value.id}`">
    <template #title>
      <icon-pinned v-if="eventStore.isPinned(value)" :size="14" class="shrink-0 text-dim" />
    </template>
    <template #subtitle>{{ subtitle }}</template>
    <span class="flex shrink-0 items-center gap-4">
      <span v-if="budgetProgress" class="flex w-40 items-center gap-2 text-xs tabular-nums text-dim">
        <d-progress :value="budgetProgress.percentage" />
        <span :class="['w-10 shrink-0 text-right', budgetProgress.isOver && 'text-danger']">{{ percentageFormatted }}</span>
      </span>
      <span class="min-w-24 text-right text-[13px] font-medium tabular-nums">{{ netCostFormatted }}</span>
      <span class="flex w-22 justify-end"><d-event-status :status /></span>
    </span>
  </d-list-item>
</template>

<script setup>
import { IconConfetti, IconPinned } from '@tabler/icons-vue'
import RouteConstants from '~/core/constants/RouteConstants'
import Tag from '~/core/models/Tag'
import { formatEventPeriod } from '~/core/utils/EventUtils'

const props = defineProps({ value: Object })

const { t } = useI18n()
const eventStore = useEventStore()
const { status, transactionsCount, budgetProgress, netCostFormatted, percentageFormatted } = useEventSummary(() => props.value)

const subtitle = computed(() =>
  [formatEventPeriod(props.value), transactionsCount.value !== null && t('event_page.transactions_count', { count: transactionsCount.value })].filter(Boolean).join(' · '),
)
</script>
