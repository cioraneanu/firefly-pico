<template>
  <div class="mx-page">
    <app-top-toolbar>
      <template #right>
        <button type="button" class="mx-ib out" :aria-pressed="showSearchTotal" :aria-label="$t('filters.compute_total')" @click="onToggleSearchTotal">
          <app-icon :icon="IconSum" :size="18" :stroke="2" />
        </button>
        <app-button-list-add @click="onAdd" />
      </template>
    </app-top-toolbar>

    <main class="mx-body">
      <app-list v-model:refreshing="isRefreshing" :loading="isLoading" :finished="isFinished" @load="onLoadMore" @refresh="onRefresh">
        <transaction-list-tools v-model="filters" :active-filters="activeFilters" />

        <div v-if="showSearchTotal" class="mx-list mx-stot">
          <span class="mx-stot__l" :title="$t('filters.total_hint')">{{ $t('total') }}</span>
          <span v-if="isComputingSearchTotal" class="mx-spin" />
          <span v-if="isSearchTotalTooBig" class="mx-stot__m">{{ $t('filters.total_too_many') }}</span>
          <b v-else class="mx-tnum mx-money mx-stot__v"><app-count-up :value="searchTotalFormatted ?? '—'" /></b>
          <currency-dropdown v-if="!isSearchTotalTooBig" v-model="searchTotalCurrency" />
        </div>

        <div v-if="list.length > 0" class="mx-list">
          <template v-for="group in groups" :key="group.label">
            <div v-if="group.label" class="mx-grp">
              <span
                ><b>{{ group.dayOfWeek }}</b> · {{ group.label }}</span
              >
              <app-count-up :value="group.total" class="mx-tnum mx-money" />
            </div>
            <transaction-list-item v-for="item in group.items" :key="item.id" :value="item" clonable @on-edit="onEdit" @on-delete="onDelete" />
          </template>
        </div>

        <div v-else-if="!isFinished" class="mx-list mx-tx-sk" aria-busy="true">
          <div v-for="width in [58, 44, 66, 38, 52, 47]" :key="width" class="mx-skrow">
            <span class="mx-sk" style="width: 36px; height: 36px; border-radius: 10px" />
            <span class="m">
              <span class="mx-sk" :style="{ width: `${width}%`, height: '12px' }" />
              <span class="mx-sk" :style="{ width: `${width - 14}%`, height: '10px' }" />
            </span>
            <span class="mx-sk" style="width: 56px; height: 12px" />
          </div>
        </div>

        <empty-list v-else-if="activeFiltersCount > 0" filtered>
          <template #action>
            <button type="button" class="mx-btn out" @click="onClearFilters">
              <app-icon :icon="IconAdjustmentsOff" :size="16" :stroke="2" />
              <span>{{ $t('general.clear_filters') }}</span>
            </button>
          </template>
        </empty-list>

        <empty-list v-else :icon="TablerIconConstants.transaction" :hint="$t('transaction_list_page.empty_hint')">
          <template #action>
            <button type="button" class="mx-btn pri" @click="onAdd">
              <app-icon :icon="IconPlus" :size="16" :stroke="2" />
              <span>{{ $t('transaction.title_add_transaction') }}</span>
            </button>
          </template>
        </empty-list>

        <p v-if="list.length > 0" class="mx-foot">{{ $t('transaction_list_page.showing', { count: list.length, total: listTotalCount }) }}</p>
      </app-list>
    </main>
  </div>
</template>

<script setup>
import { IconAdjustmentsOff, IconPlus, IconSum } from '@tabler/icons-vue'
import TablerIconConstants from '~/core/constants/TablerIconConstants.js'
import { useToolbar } from '~/mobile/composables/useToolbar'
import { animateSwipeList } from '~/core/utils/AnimationUtils.js'

const { t } = useI18n()

const {
  isLoading,
  isFinished,
  isRefreshing,
  listTotalCount,
  list,
  onAdd,
  onEdit,
  onDelete,
  onLoadMore,
  onRefresh,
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

// Rows grouped by day, each with its net total (same as the desktop list)
const groups = useTransactionGroups(list)

const toolbar = useToolbar()
toolbar.init({
  title: t('transaction.title_list'),
  subtitle: computed(() => `${listTotalCount.value} ${t('items')}`),
})

animateSwipeList(list)
</script>
