<template>
  <app-list :pullable="false" :loading="isLoading" :finished="isFinished" @load="onLoadMore">
    <transaction-list-tools v-model="filters" :active-filters="activeFilters" :show-event="false" />

    <div v-if="list.length > 0" class="mx-list">
      <template v-for="group in groups" :key="group.label">
        <div v-if="group.label" class="mx-grp">
          <span
            ><b>{{ group.dayOfWeek }}</b> · {{ group.label }}</span
          >
          <app-count-up :value="group.total" class="mx-tnum mx-money" />
        </div>
        <transaction-list-item v-for="item in group.items" :key="item.id" :value="item" @on-edit="onEdit" @on-delete="onDelete">
          <template #actions>
            <button type="button" class="mx-swipe__del mx-swipe__clone" @click.stop="onUnlink(item)">
              <app-icon :icon="IconUnlink" :size="18" :stroke="2" />
              <span class="text-center">{{ $t('event_page.unlink') }}</span>
            </button>
          </template>
        </transaction-list-item>
      </template>
    </div>

    <empty-list v-else-if="isFinished && activeFilters.length > 0" filtered />
    <empty-list v-else-if="isFinished" :icon="TablerIconConstants.transaction" :hint="$t('transaction_list_page.empty_hint')" :subtitle="$t('event_page.no_transactions_hint')" />
  </app-list>
</template>

<script setup>
import { IconUnlink } from '@tabler/icons-vue'
import TablerIconConstants from '~/core/constants/TablerIconConstants'

// The transactions of one event. The event itself is not one of the filters, so it can't be removed
const props = defineProps({
  event: { type: Object, required: true },
  initialFilters: { type: Object, default: () => ({}) },
})

const { list, isLoading, isFinished, onLoadMore, onRefresh, onEdit, onDelete, filters, activeFilters } = useTransactionList({ event: () => props.event, initialFilters: props.initialFilters })
const groups = useTransactionGroups(list)

const { unlink } = useEventActions(() => props.event)
const onUnlink = async (transaction) => {
  if (await unlink(transaction)) list.value = list.value.filter((item) => item.id !== transaction.id)
}

defineExpose({ refresh: onRefresh })
</script>
