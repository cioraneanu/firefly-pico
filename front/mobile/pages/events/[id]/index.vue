<template>
  <div class="mx-page">
    <app-top-toolbar>
      <template v-if="event" #right>
        <button type="button" class="mx-ib" :aria-label="$t('event_page.title_edit')" @click="navigateTo(`${eventRoute}/edit`)">
          <app-icon :icon="IconPencil" :size="18" :stroke="2" />
        </button>
        <button type="button" class="mx-ib" :aria-label="$t('todo_page.more')" aria-haspopup="dialog" @click="isMenuOpen = true">
          <app-icon :icon="IconDots" :size="18" :stroke="2" />
        </button>
      </template>
    </app-top-toolbar>

    <main class="mx-body">
      <empty-list v-if="!event" :title="$t('event_page.not_found')" :subtitle="$t('event_page.not_found_hint')" />

      <app-list v-else v-model:refreshing="isRefreshing" finished @refresh="onRefresh">
        <app-card :form="false" pad>
          <div class="mx-pig">
            <div class="flex items-center gap-2">
              <span class="mx-lead"><app-icon :icon="icon" :size="18" :stroke="2" /></span>
              <span class="mx-row__m">
                <span class="mx-row__s">{{ period || $t('kit.no_date') }}</span>
              </span>
              <app-icon v-if="isPinned" :icon="IconPinned" :size="14" :stroke="2" class="flex-none text-[var(--muted-foreground)]" />
              <event-status-chip :status="status" />
            </div>

            <div class="mx-hero" :aria-busy="isLoading">
              <div class="mx-kpi">
                <small class="flex items-center gap-2">{{ $t('event_page.net_cost') }}<span v-if="isLoading" class="mx-spin" /></small>
                <b class="mx-money">{{ netCostFormatted }}</b>
              </div>
              <div class="flex gap-4">
                <div class="mx-total">
                  <span>{{ $t('event_page.expenses') }}</span>
                  <b class="mx-money text-14">{{ expensesFormatted }}</b>
                </div>
                <div class="mx-total">
                  <span>{{ $t('transaction.type.income') }}</span>
                  <b class="mx-money text-14">{{ incomeFormatted }}</b>
                </div>
              </div>
            </div>

            <template v-if="budgetProgress">
              <div class="mx-prog"><span :class="{ over: budgetProgress.isOver }" :style="{ width: `${budgetProgress.barPercentage}%` }" /></div>
              <div class="meta">
                <span class="mx-money">{{ percentageFormatted }} / {{ formatAmount(budgetProgress.budget) }}</span>
                <span class="mx-money" :class="{ 'text-[var(--destructive)]': budgetProgress.isOver }">{{ remainingFormatted }}</span>
              </div>
            </template>

            <p v-if="totals?.isEstimate" class="mx-d">{{ $t('event_page.estimate_hint') }}</p>
            <p v-if="missingRatesMessage" class="mx-ferr">{{ missingRatesMessage }}</p>
            <div v-if="error" class="flex items-center justify-between gap-2">
              <p class="mx-ferr">{{ error }}</p>
              <button type="button" class="mx-btn xs out" @click="refresh">{{ $t('todo_page.retry') }}</button>
            </div>
          </div>
        </app-card>

        <div class="grid grid-cols-2 gap-2">
          <button type="button" class="mx-btn pri" @click="navigateTo(addTransactionRoute)">
            <app-icon :icon="IconPlus" :size="16" :stroke="2" />
            <span>{{ $t('event_page.add_transaction') }}</span>
          </button>
          <button type="button" class="mx-btn out" @click="isLinkOpen = true">
            <app-icon :icon="IconLink" :size="16" :stroke="2" />
            <span>{{ $t('event_page.link_existing') }}</span>
          </button>
        </div>

        <app-tabs v-model="tab" :items="tabs" />

        <event-transactions v-if="tab === 'transactions'" ref="transactionsRef" :event="event" :initial-filters="transactionFilters" />

        <template v-else>
          <app-card :title="$t('categories')" :form="false">
            <dashboard-bar-list :bars="bars" :get-icon="(bar) => bar.icon" :empty-text="$t('event_page.no_expenses')" @select="onSelectCategory" />
          </app-card>

          <app-card v-if="stats.length > 0" :title="$t('event_page.statistics')" :form="false">
            <div class="mx-kv">
              <div v-for="stat in stats" :key="stat.label">
                <span>{{ stat.label }}</span>
                <b class="mx-money">{{ stat.value }}</b>
              </div>
            </div>
          </app-card>

          <app-card v-if="currencyBreakdown.length > 0" :title="$t('currencies')" :form="false">
            <div class="mx-kv">
              <div v-for="item in currencyBreakdown" :key="item.key">
                <span>{{ item.code }}</span>
                <b class="mx-money">{{ item.netCost }}</b>
              </div>
            </div>
          </app-card>

          <app-card v-if="description" :title="$t('description')" :form="false">
            <p class="text-14 whitespace-pre-line wrap-anywhere">{{ description }}</p>
          </app-card>
        </template>
      </app-list>
    </main>

    <template v-if="event">
      <event-link-sheet v-if="isLinkOpen" :event="event" @close="isLinkOpen = false" @linked="onLinked" />

      <app-sheet v-model:show="isMenuOpen" :title="name">
        <button v-for="action in actions" :key="action.label" type="button" class="mx-opt" @click="onAction(action)">
          <span class="ic"><app-icon :icon="action.icon" :size="16" :stroke="2" /></span>
          <span class="lb">{{ action.label }}</span>
        </button>
      </app-sheet>

      <app-sheet v-model:show="isPinOpen" :title="$t('event_page.pin')" :description="$t('event_page.pin_hint')">
        <div class="mx-form p-2">
          <app-date v-model="pinUntil" :label="$t('event_page.pin_until')" :min-date="new Date()" />
          <div class="mx-d">{{ $t('event_page.pin_until_hint') }}</div>
        </div>
        <template #footer>
          <button type="button" class="mx-btn pri" @click="onPin">{{ $t('event_page.pin') }}</button>
        </template>
      </app-sheet>
    </template>
  </div>
</template>

<script setup>
import { IconCircleCheck, IconDots, IconLink, IconPencil, IconPinned, IconPinnedOff, IconPlus, IconRotate, IconTag } from '@tabler/icons-vue'
import RouteConstants from '~/core/constants/RouteConstants'
import { useToolbar } from '~/mobile/composables/useToolbar'

const { t } = useI18n()

const {
  id,
  event,
  name,
  icon,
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
const { isCompleted, complete, reopen, convertToTag, isPinned, canPin, getPinSuggestion, pin, unpin, addTransactionRoute } = useEventActions(event)

const eventRoute = `${RouteConstants.ROUTE_EVENT_ID}/${id}`

// In the URL, so coming back from a transaction opens the same tab
const route = useRoute()
const router = useRouter()
const tab = computed({
  get: () => route.query.tab ?? 'overview',
  set: (value) => {
    transactionFilters.value = {}
    router.replace({ query: value === 'overview' ? {} : { tab: value } })
  },
})
const tabs = computed(() => [
  { label: t('desktop.nav.overview'), value: 'overview' },
  { label: [t('toolbar.transactions'), transactionsCount.value !== null && `(${transactionsCount.value})`].filter(Boolean).join(' '), value: 'transactions' },
])

const bars = computed(() =>
  categoryBreakdown.value.map((item) => ({ ...item, id: item.key, label: item.name, value: `${item.amountFormatted} · ${item.percentageFormatted}`, percent: item.percentage })),
)
const transactionFilters = ref({})
const onSelectCategory = (item) => {
  const filters = getCategoryFilters(item)
  if (!filters) return
  tab.value = 'transactions'
  transactionFilters.value = filters
}

const transactionsRef = useTemplateRef('transactionsRef')
const isRefreshing = ref(false)
const onRefresh = async () => {
  isRefreshing.value = true
  await Promise.all([refresh(), transactionsRef.value?.refresh()])
  isRefreshing.value = false
}

const isLinkOpen = ref(false)
const onLinked = () => transactionsRef.value?.refresh()

// ---

const isMenuOpen = ref(false)
const actions = computed(() =>
  [
    canPin.value && { label: t('event_page.pin'), icon: IconPinned, action: onOpenPin },
    isPinned.value && { label: t('event_page.unpin'), icon: IconPinnedOff, action: unpin },
    isCompleted.value ? { label: t('event_page.reopen'), icon: IconRotate, action: reopen } : { label: t('event_page.mark_completed'), icon: IconCircleCheck, action: complete },
    { label: t('event_page.convert_to_tag'), icon: IconTag, action: convertToTag },
  ].filter(Boolean),
)
const onAction = ({ action }) => {
  isMenuOpen.value = false
  action()
}

const isPinOpen = ref(false)
const pinUntil = ref(null)
const onOpenPin = () => {
  pinUntil.value = getPinSuggestion()
  isPinOpen.value = true
}
const onPin = () => {
  isPinOpen.value = false
  pin(pinUntil.value)
}

useToolbar().init({
  title: computed(() => name.value || t('event')),
  backRoute: RouteConstants.ROUTE_EVENT_LIST,
})
</script>
