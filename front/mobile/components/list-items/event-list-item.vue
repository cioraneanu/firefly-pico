<template>
  <button type="button" class="mx-row w-full text-left">
    <span class="mx-lead"><app-icon :icon="Tag.getIcon(value) ?? TablerIconConstants.event" :size="18" :stroke="2" /></span>
    <span class="mx-pig">
      <span class="hd">
        <span class="mx-row__t">{{ Tag.getDisplayName(value) }}</span>
        <span class="mx-amt mx-money">{{ netCostFormatted }}</span>
      </span>
      <span class="flex items-center gap-2">
        <span class="flex min-w-0 flex-1 flex-col">
          <span v-if="period" class="mx-row__s">{{ period }}</span>
          <span v-if="transactionsCount !== null" class="mx-row__s">{{ $t('event_page.transactions_count', { count: transactionsCount }) }}</span>
        </span>
        <app-icon v-if="eventStore.isPinned(value)" :icon="IconPinned" :size="14" :stroke="2" class="flex-none text-[var(--muted-foreground)]" />
        <event-status-chip :status="status" />
      </span>
      <template v-if="budgetProgress">
        <span class="mx-prog"><span :class="{ over: budgetProgress.isOver }" :style="{ width: `${budgetProgress.barPercentage}%` }" /></span>
        <span class="meta">
          <span>{{ percentageFormatted }}</span>
          <span class="mx-money">/ {{ formatAmount(budgetProgress.budget) }}</span>
        </span>
      </template>
    </span>
  </button>
</template>

<script setup>
import { IconPinned } from '@tabler/icons-vue'
import Tag from '~/core/models/Tag'
import TablerIconConstants from '~/core/constants/TablerIconConstants'
import { formatEventPeriod } from '~/core/utils/EventUtils'

const props = defineProps({
  value: Object,
})

const eventStore = useEventStore()
const { status, transactionsCount, budgetProgress, netCostFormatted, percentageFormatted, formatAmount } = useEventSummary(() => props.value)
const period = computed(() => formatEventPeriod(props.value))
</script>
