<template>
  <app-sheet v-model:show="show" :title="$t('event_page.link_transactions')" full>
    <template #header-right>
      <button type="button" class="mx-btn xs ghost" :disabled="isLinking" @click="toggleAll">{{ $t(isAllSelected ? 'clear' : 'todo_page.select_all') }}</button>
    </template>

    <app-list :pullable="false" class="pt-2" :loading="isLoading" :finished="isFinished" @load="onLoadMore">
      <transaction-list-tools v-model="filters" :active-filters="activeFilters" />

      <div v-if="rows.length > 0">
        <button v-for="row in rows" :key="row.id" type="button" class="mx-opt" :aria-pressed="isSelected(row)" :disabled="row.isLinked || isLinking" @click="toggle(row)">
          <span class="mx-ck" :class="{ on: row.isLinked || isSelected(row) }"><app-icon :icon="IconCheck" :size="14" :stroke="3" /></span>
          <span class="mx-row__m">
            <span class="mx-row__t">{{ row.split.description }}</span>
            <span class="mx-row__s">{{ [DateUtils.dateToUI(row.split.date), row.isLinked && $t('event_page.already_linked')].filter(Boolean).join(' · ') }}</span>
            <span v-if="row.otherEvents.length > 0" class="mx-chips">
              <span class="mx-chip warn"
                ><app-icon :icon="TablerIconConstants.event" :size="12" :stroke="2" /><span>{{ getRowEvents(row) }}</span></span
              >
            </span>
          </span>
          <span class="mx-amt mx-money" :class="amountClasses[row.split.type?.code]">{{ row.amount }} {{ row.currency }}</span>
        </button>
      </div>
      <empty-list v-else-if="isFinished" filtered />
    </app-list>

    <template #footer>
      <span class="min-w-0 flex-1 self-center text-13">
        <template v-if="isLinking">{{ progress.done }} / {{ progress.total }}</template>
        <template v-else>{{ [$t('kit.selected_count', { count: selected.length }), selectedTotal].filter(Boolean).join(' · ') }}</template>
      </span>
      <button type="button" class="mx-btn pri" :disabled="!selected.length || isLinking" @click="onLink">
        <span v-if="isLinking" class="mx-spin" />
        <span>{{ $t(failedCount && !isLinking ? 'todo_page.retry' : 'add') }}</span>
      </button>
    </template>
  </app-sheet>
</template>

<script setup>
import { IconCheck } from '@tabler/icons-vue'
import TablerIconConstants from '~/core/constants/TablerIconConstants'
import Transaction from '~/core/models/Transaction'
import DateUtils from '~/core/utils/DateUtils'

// Picks existing transactions (single splits) to add to an event. Mounted while open, so every opening starts over.
const props = defineProps({
  event: { type: Object, required: true },
})
const emit = defineEmits(['close', 'linked'])

const { rows, isLoading, isFinished, onLoadMore, filters, activeFilters, selected, isSelected, toggle, isAllSelected, toggleAll, selectedTotal, isLinking, progress, failedCount, link, getRowEvents } =
  useEventLink(() => props.event)

const amountClasses = { [Transaction.types.expense.code]: 'e', [Transaction.types.income.code]: 'i', [Transaction.types.transfer.code]: 't' }

// Opens after mounting and leaves the page after closing, so both transitions play
const show = ref(false)
onMounted(() => (show.value = true))
watch(show, (isShown) => !isShown && setTimeout(() => emit('close'), 300))

const onLink = async () => {
  const isDone = await link()
  emit('linked')
  if (isDone) show.value = false
}
</script>
