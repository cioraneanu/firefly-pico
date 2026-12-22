<template>
  <d-dialog open :title="$t('event_page.link_transactions')" :description="$t('event_page.link_hint')" size="xl" @close="emit('close')">
    <div class="flex flex-wrap items-center gap-2">
      <d-input v-model="search" :icon="IconSearch" :placeholder="$t('transaction_list_page.search')" clearable class="w-70" />
      <span class="flex-1" />
      <d-button :icon="IconFilter" @click="isFiltersOpen = true">{{ $t('desktop.filters') }}</d-button>
    </div>
    <d-filter-chips v-if="activeFilters.length" :filters="activeFilters" class="mt-0" @remove="filters = omit(filters, $event)" @clear="filters = {}" />

    <div class="h-[50vh] overflow-y-auto rounded-lg border border-line">
      <div class="divide-y divide-line">
        <label
          v-for="row in rows"
          :key="row.id"
          :class="['relative flex min-h-12 items-center gap-3 px-3 py-1.5 text-sm', row.isLinked || isLinking ? 'opacity-55' : 'cursor-pointer hover:bg-soft/60', isSelected(row) && 'bg-soft/60']"
        >
          <input type="checkbox" class="peer sr-only" :checked="row.isLinked || isSelected(row)" :disabled="row.isLinked || isLinking" @change="toggle(row)" />
          <span
            :class="[
              'grid size-4 shrink-0 place-items-center rounded border transition-colors peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50',
              row.isLinked || isSelected(row) ? 'border-primary bg-primary text-on-primary' : 'border-field dark:bg-field/30',
            ]"
          >
            <icon-check v-if="row.isLinked || isSelected(row)" :size="12" :stroke-width="3" />
          </span>
          <span class="flex min-w-0 flex-1 flex-col">
            <span class="truncate font-medium">{{ row.split.description }}</span>
            <span class="text-xs text-dim">{{ [DateUtils.dateToUI(row.split.date), row.isLinked && $t('event_page.already_linked')].filter(Boolean).join(' · ') }}</span>
          </span>
          <d-badge v-if="row.otherEvents.length" variant="warning"><icon-confetti :size="12" />{{ getRowEvents(row) }}</d-badge>
          <d-amount :value="row.amount" :currency="row.currency" :type="row.split.type" />
        </label>
      </div>
      <d-empty v-if="isEmpty && isFinished" :icon="IconCoins" :title="$t('general.list_no_results')" />
      <div v-if="!isFinished" ref="sentinel" class="flex h-10 items-center justify-center text-dim"><icon-loader-2 :size="18" class="d-spin" /></div>
    </div>

    <template #footer>
      <d-button variant="ghost" size="sm" :disabled="isLinking" @click="toggleAll">{{ $t(isAllSelected ? 'clear' : 'todo_page.select_all') }}</d-button>
      <span class="flex-1 text-[13px] tabular-nums text-dim">
        <template v-if="isLinking">{{ progress.done }} / {{ progress.total }}</template>
        <template v-else>{{ [$t('kit.selected_count', { count: selected.length }), selectedTotal].filter(Boolean).join(' · ') }}</template>
      </span>
      <d-button @click="emit('close')">{{ $t('cancel') }}</d-button>
      <d-button variant="primary" :loading="isLinking" :disabled="!selected.length" @click="onLink">{{ $t(failedCount && !isLinking ? 'todo_page.retry' : 'add') }}</d-button>
    </template>
  </d-dialog>

  <d-transaction-filters v-model="filters" v-model:open="isFiltersOpen" />
</template>

<script setup>
import { IconCheck, IconCoins, IconConfetti, IconFilter, IconLoader2, IconSearch } from '@tabler/icons-vue'
import { useElementVisibility, watchDebounced } from '@vueuse/core'
import { omit } from 'lodash-es'

// Picks existing transactions (single splits) to add to an event
const props = defineProps({ event: Object })
const emit = defineEmits(['close', 'linked'])

const {
  rows,
  isEmpty,
  isLoading,
  isFinished,
  onLoadMore,
  filters,
  activeFilters,
  selected,
  isSelected,
  toggle,
  isAllSelected,
  toggleAll,
  selectedTotal,
  isLinking,
  progress,
  failedCount,
  link,
  getRowEvents,
} = useEventLink(() => props.event)

const isFiltersOpen = ref(false)

const sentinel = ref(null)
const isSentinelVisible = useElementVisibility(sentinel)
watchEffect(() => isSentinelVisible.value && !isFinished.value && !isLoading.value && onLoadMore())

const search = ref('')
watch(filters, (value) => (search.value = value.description ?? ''))
watchDebounced(search, (value) => value !== (filters.value.description ?? '') && (filters.value = { ...filters.value, description: value }), { debounce: 400 })

const onLink = async () => {
  const isDone = await link()
  emit('linked')
  if (isDone) emit('close')
}
</script>
