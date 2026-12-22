<template>
  <d-page v-if="event" :title="name" :description="period">
    <template #title>
      <d-event-status :status />
      <d-badge v-if="isPinned" variant="outline" class="text-dim"><icon-pinned :size="12" />{{ $t('event_page.pinned_badge') }}</d-badge>
    </template>
    <template #actions>
      <d-refresh-button :action="onRefresh" />
      <d-button :icon="IconPencil" :to="`${eventRoute}/edit`">{{ $t('todo_page.edit') }}</d-button>
      <d-button :icon="IconLink" @click="isLinkOpen = true">{{ $t('event_page.link_existing') }}</d-button>
      <d-button variant="primary" :icon="IconPlus" :to="addTransactionRoute">{{ $t('event_page.add_transaction') }}</d-button>
      <d-menu :items="menu" />
    </template>

    <div v-if="error" class="flex items-center gap-3 rounded-xl bg-danger/10 px-4 py-2.5 text-sm text-danger">
      <span class="flex-1">{{ error }}</span>
      <d-button size="sm" @click="refresh">{{ $t('todo_page.retry') }}</d-button>
    </div>

    <section class="flex flex-col gap-4 rounded-xl bg-card p-4 ring-1 ring-fg/10" :aria-busy="isLoading">
      <div class="flex flex-wrap items-end gap-x-10 gap-y-4">
        <div class="flex flex-col">
          <span class="flex items-center gap-1.5 text-[13px] text-dim">{{ $t('event_page.net_cost') }}<icon-loader-2 v-if="isLoading" :size="13" class="d-spin" /></span>
          <b class="text-3xl font-semibold tracking-[-0.02em] tabular-nums">{{ netCostFormatted }}</b>
        </div>
        <div v-for="item in amounts" :key="item.label" class="flex flex-col">
          <span class="text-[13px] text-dim">{{ item.label }}</span>
          <b class="text-lg font-semibold tabular-nums">{{ item.value }}</b>
        </div>
      </div>
      <div v-if="budgetProgress" class="flex flex-col gap-1.5">
        <d-progress :value="budgetProgress.percentage" />
        <div class="flex justify-between text-[13px] tabular-nums text-dim">
          <span>{{ percentageFormatted }}</span>
          <span :class="budgetProgress.isOver && 'text-danger'">{{ remainingFormatted }}</span>
        </div>
      </div>
      <p v-if="totals?.isEstimate" class="text-[13px] text-dim">{{ $t('event_page.estimate_hint') }}</p>
      <p v-if="missingRatesMessage" class="text-[13px] text-danger">{{ missingRatesMessage }}</p>
    </section>

    <div class="grid items-start gap-6 lg:grid-cols-2">
      <div class="flex flex-col gap-6">
        <d-card :title="$t('categories')">
          <div v-if="categoryBreakdown.length" class="-mx-2 -my-0.5 grid grid-cols-[minmax(112px,1fr)_minmax(40px,1.4fr)_auto] gap-x-3">
            <button
              v-for="item in categoryBreakdown"
              :key="item.key"
              type="button"
              class="col-span-3 grid h-[34px] cursor-pointer grid-cols-subgrid items-center rounded-lg px-2 text-left transition-colors hover:bg-soft/60"
              @click="onSelectCategory(item)"
            >
              <span class="flex min-w-0 items-center gap-2">
                <app-icon :icon="item.icon" :size="14" :stroke="2" class="shrink-0 text-dim" />
                <span class="truncate">{{ item.name }}</span>
              </span>
              <span class="h-2 overflow-hidden rounded-full bg-soft">
                <span class="block h-full rounded-full bg-fg transition-[width]" :style="{ width: `${item.percentage}%` }" />
              </span>
              <span class="whitespace-nowrap text-right font-medium tabular-nums"
                >{{ item.amountFormatted }} <span class="ml-1 inline-block w-9 font-normal text-dim">{{ item.percentageFormatted }}</span></span
              >
            </button>
          </div>
          <d-empty v-else :icon="IconCategory" :title="$t('event_page.no_expenses')" />
        </d-card>
        <d-card v-if="description" :title="$t('description')">
          <p class="whitespace-pre-line text-sm wrap-anywhere">{{ description }}</p>
        </d-card>
      </div>

      <div class="flex flex-col gap-6">
        <d-card v-for="card in cards" :key="card.title" :title="card.title">
          <dl class="-my-2 flex flex-col divide-y divide-line text-sm">
            <div v-for="row in card.rows" :key="row.label" class="flex justify-between gap-3 py-2">
              <dt class="text-dim">{{ row.label }}</dt>
              <dd class="font-medium tabular-nums">{{ row.value }}</dd>
            </div>
          </dl>
        </d-card>
      </div>
    </div>

    <section ref="transactionsSection" class="flex scroll-mt-18 flex-col gap-4">
      <div class="flex flex-wrap items-center gap-2">
        <h2 class="text-base font-semibold tracking-[-0.01em]">{{ $t('toolbar.transactions') }}</h2>
        <d-badge v-if="transactionsCount !== null" class="tabular-nums text-dim">{{ transactionsCount }}</d-badge>
        <span class="flex-1" />
        <d-button :icon="IconFilter" @click="isFiltersOpen = true">
          {{ $t('desktop.filters') }}
          <d-badge v-if="activeFilters.length" class="px-1.5 text-dim tabular-nums">{{ activeFilters.length }}</d-badge>
        </d-button>
      </div>
      <d-filter-chips v-if="activeFilters.length" :filters="activeFilters" @remove="filters = omit(filters, $event)" @clear="filters = {}" />
      <d-transaction-table :list :is-loading="isLoadingList" :is-finished :get-actions="getRowActions" @load="onLoadMore" @delete="onDelete">
        <d-button v-if="activeFilters.length" size="sm" @click="filters = {}">{{ $t('filters.clear') }}</d-button>
      </d-transaction-table>
    </section>

    <d-transaction-filters v-model="filters" v-model:open="isFiltersOpen" :show-event="false" />
    <d-event-dialog v-if="route.params.action === 'edit'" />
    <d-event-link-dialog v-if="isLinkOpen" :event @close="isLinkOpen = false" @linked="onRefreshList" />
    <d-event-pin-dialog v-if="isPinOpen" :event @close="isPinOpen = false" />
  </d-page>

  <d-page v-else :title="$t('event')">
    <d-empty :icon="IconConfetti" :title="$t('event_page.not_found')" :text="$t('event_page.not_found_hint')" />
  </d-page>
</template>

<script setup>
import { IconCategory, IconCircleCheck, IconConfetti, IconFilter, IconLink, IconLoader2, IconPencil, IconPinned, IconPinnedOff, IconPlus, IconRotate, IconTag, IconUnlink } from '@tabler/icons-vue'
import { omit } from 'lodash-es'
import RouteConstants from '~/core/constants/RouteConstants'

const { t } = useI18n()
const route = useRoute()

const {
  id,
  event,
  name,
  description,
  period,
  status,
  isLoading,
  error,
  refresh,
  totals,
  formatAmount,
  netCostFormatted,
  expensesFormatted,
  incomeFormatted,
  percentageFormatted,
  budgetProgress,
  remainingFormatted,
  transactionsCount,
  stats,
  categoryBreakdown,
  getCategoryFilters,
  currencyBreakdown,
  missingRatesMessage,
} = useEventOverview()
const { isCompleted, complete, reopen, convertToTag, isPinned, canPin, unpin, unlink, addTransactionRoute } = useEventActions(event)
const { list, isLoading: isLoadingList, isFinished, onLoadMore, onRefresh: onRefreshList, onDelete, filters, activeFilters } = useTransactionList({ event, initialFilters: {} })

const eventRoute = `${RouteConstants.ROUTE_EVENT_ID}/${id}`
const isFiltersOpen = ref(false)
const isLinkOpen = ref(false)
const isPinOpen = ref(false)

const onRefresh = () => Promise.all([refresh(), onRefreshList()])

const amounts = computed(() => [
  { label: t('event_page.expenses'), value: expensesFormatted.value },
  { label: t('transaction.type.income'), value: incomeFormatted.value },
  ...(budgetProgress.value ? [{ label: t('budget'), value: formatAmount(budgetProgress.value.budget) }] : []),
])
const cards = computed(() =>
  [
    { title: t('event_page.statistics'), rows: stats.value },
    { title: t('currencies'), rows: currencyBreakdown.value.map((item) => ({ label: item.code, value: item.netCost })) },
  ].filter(({ rows }) => rows.length),
)

const transactionsSection = useTemplateRef('transactionsSection')
const onSelectCategory = (item) => {
  const categoryFilters = getCategoryFilters(item)
  if (!categoryFilters) return
  filters.value = categoryFilters
  transactionsSection.value.scrollIntoView({ behavior: 'smooth' })
}

const getRowActions = (transaction) => [
  {
    label: t('event_page.unlink'),
    icon: IconUnlink,
    action: async () => (await unlink(transaction)) && (list.value = list.value.filter((item) => item.id !== transaction.id)),
  },
]

const menu = computed(() =>
  [
    canPin.value && { label: t('event_page.pin'), icon: IconPinned, action: () => (isPinOpen.value = true) },
    isPinned.value && { label: t('event_page.unpin'), icon: IconPinnedOff, action: unpin },
    isCompleted.value ? { label: t('event_page.reopen'), icon: IconRotate, action: reopen } : { label: t('event_page.mark_completed'), icon: IconCircleCheck, action: complete },
    { label: t('event_page.convert_to_tag'), icon: IconTag, action: convertToTag },
  ].filter(Boolean),
)
</script>
