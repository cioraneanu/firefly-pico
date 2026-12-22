<template>
  <section class="overflow-x-auto rounded-xl bg-card ring-1 ring-fg/10">
    <div role="table" class="min-w-245">
      <template v-for="group in groups" :key="group.label">
        <div v-if="group.label" role="row" class="flex h-9 items-center justify-between border-y border-line bg-soft/55 px-4 text-xs font-medium text-dim first:border-t-0">
          <span>
            <b class="mr-2 font-medium text-fg">{{ group.label }}</b>
            {{ group.relative }}
          </span>
          <app-count-up :value="group.total" class="tabular-nums" />
        </div>
        <div class="divide-y divide-line">
          <d-transaction-row
            v-for="transaction in group.items"
            :key="transaction.id"
            :value="transaction"
            :editing
            :actions="getActions(transaction)"
            @delete="emit('delete', $event)"
            @saved="emit('saved', $event)"
          />
        </div>
      </template>
    </div>
    <d-empty v-if="!list.length && isFinished" :icon="IconCoins">
      <slot />
    </d-empty>
    <div ref="sentinel" class="flex h-10 items-center justify-center text-dim">
      <icon-loader-2 v-if="isLoading" :size="18" class="d-spin" />
    </div>
  </section>
</template>

<script setup>
import { IconCoins, IconLoader2 } from '@tabler/icons-vue'
import { useElementVisibility } from '@vueuse/core'

// Transactions grouped by day. Asks for the next page when its end scrolls into view. The slot goes under the empty state.
const props = defineProps({
  list: { type: Array, default: () => [] },
  isLoading: Boolean,
  isFinished: Boolean,
  editing: Boolean,
  getActions: { type: Function, default: () => [] },
})
const emit = defineEmits(['load', 'delete', 'saved'])

const sentinel = ref(null)
const isSentinelVisible = useElementVisibility(sentinel)
watchEffect(() => isSentinelVisible.value && !props.isFinished && !props.isLoading && emit('load'))

const groups = useTransactionGroups(toRef(props, 'list'))
</script>
