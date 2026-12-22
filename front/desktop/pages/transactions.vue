<template>
  <d-page :title="$t('toolbar.transactions')" :description="`${listTotalCount} ${$t('items')}`">
    <template #actions>
      <!-- Inline edit is hidden while it is being playtested; flip v-if to bring the button back -->
      <d-button v-if="false" :icon="isEditing ? IconCheck : IconPencil" :aria-pressed="isEditing" :class="isEditing && 'bg-soft'" @click="isEditing = !isEditing">
        {{ $t(isEditing ? 'desktop.done_editing' : 'desktop.edit_inline') }}
      </d-button>
      <d-button :icon="IconSum" :aria-pressed="showSearchTotal" :class="showSearchTotal && 'bg-soft'" @click="onToggleSearchTotal">{{ $t('filters.compute_total') }}</d-button>
      <d-button variant="primary" :icon="IconPlus" :to="RouteConstants.ROUTE_TRANSACTION_ID">{{ $t('new_transaction') }}</d-button>
    </template>

    <div class="flex flex-wrap items-center gap-2">
      <d-input v-model="search" :icon="IconSearch" :placeholder="$t('description')" clearable class="w-70" />
      <div class="w-40">
        <d-enum-select v-model="transactionType" :options="Transaction.typesList" :icon="IconFilter" :placeholder="$t('transaction_type')" clearable />
      </div>
      <span class="flex-1" />
      <d-button :icon="IconRefresh" :loading="isRefreshing" @click="refresh">{{ $t('desktop.refresh') }}</d-button>
      <d-button :icon="IconFilter" @click="isFiltersOpen = true">
        {{ $t('desktop.filters') }}
        <d-badge v-if="activeFiltersCount" class="px-1.5 text-dim tabular-nums">{{ activeFiltersCount }}</d-badge>
      </d-button>
    </div>

    <d-filter-chips v-if="activeFilters.length" :filters="activeFilters" @remove="removeFilter" @clear="onClearFilters" />

    <div v-if="showSearchTotal" class="-mt-2 flex flex-wrap items-center gap-3 rounded-xl px-3 py-2.5 ring-1 ring-fg/10">
      <span class="text-sm text-dim">{{ $t('filters.total_hint') }}</span>
      <span class="flex-1" />
      <span v-if="isSearchTotalTooBig" class="text-sm text-dim">{{ $t('filters.total_too_many') }}</span>
      <template v-else>
        <b class="inline-flex items-center gap-1.5 font-semibold tabular-nums">
          <icon-loader-2 v-if="isComputingSearchTotal" :size="14" class="d-spin text-dim" />
          <app-count-up :value="searchTotalFormatted ?? '—'" />
        </b>
        <div class="w-28">
          <d-currency-select v-model="searchTotalCurrency" />
        </div>
      </template>
    </div>

    <d-transaction-table :list :is-loading :is-finished :editing="isEditing" @load="onLoadMore" @delete="onDelete" @saved="onReplace">
      <d-button v-if="activeFilters.length" size="sm" @click="onClearFilters">{{ $t('filters.clear') }}</d-button>
    </d-transaction-table>

    <d-transaction-filters v-model="filters" v-model:open="isFiltersOpen" />
    <d-transaction-dialog v-if="isOpen" :key="`${id}-${route.query.transaction_id}-${route.query.assistant}`" :list-route="eventRoute" @changed="onRefresh" />
  </d-page>
</template>

<script setup>
import { IconCheck, IconFilter, IconLoader2, IconPencil, IconPlus, IconRefresh, IconSearch, IconSum } from '@tabler/icons-vue'
import { watchDebounced } from '@vueuse/core'
import { omit } from 'lodash-es'
import RouteConstants from '~/core/constants/RouteConstants'
import Transaction from '~/core/models/Transaction'

const route = useRoute()
const { id, isOpen } = useRouteDialog(RouteConstants.ROUTE_TRANSACTION_LIST)
// "Add transaction" of an event goes back to that event
const eventRoute = computed(() => (!id.value && route.query.event_id ? `${RouteConstants.ROUTE_EVENT_ID}/${route.query.event_id}` : undefined))
const {
  list,
  isLoading,
  isFinished,
  listTotalCount,
  onLoadMore,
  onRefresh,
  onDelete,
  onReplace,
  filters,
  activeFilters,
  activeFiltersCount,
  onClearFilters,
  showSearchTotal,
  searchTotalCurrency,
  isComputingSearchTotal,
  isSearchTotalTooBig,
  searchTotalFormatted,
  onToggleSearchTotal,
} = useTransactionList()

const isFiltersOpen = ref(false)
const isRefreshing = ref(false)
// Edit mode: rows turn into inputs that save on change
const isEditing = ref(false)
const search = ref('')

const transactionType = computed({
  get: () => filters.value.transactionType,
  set: (value) => (filters.value = { ...filters.value, transactionType: value }),
})

const removeFilter = (bagKey) => (filters.value = omit(filters.value, bagKey))

const refresh = async () => {
  isRefreshing.value = true
  await onRefresh()
  isRefreshing.value = false
}

watch(filters, (value) => (search.value = value.description ?? ''), { immediate: true })
watchDebounced(search, (value) => value !== (filters.value.description ?? '') && (filters.value = { ...filters.value, description: value }), { debounce: 400 })
</script>
