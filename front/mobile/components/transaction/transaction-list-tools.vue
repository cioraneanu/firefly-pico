<template>
  <app-list-search v-model="search" :placeholder="$t('transaction_list_page.search')">
    <template #right>
      <button type="button" class="mx-ib out mx-ib40 mx-fbtn" :aria-label="$t('filters.transaction_filters')" @click="transactionFiltersRef.show()">
        <app-icon :icon="IconAdjustmentsHorizontal" :size="18" :stroke="2" />
        <span v-if="activeFilters.length > 0" class="mx-fbtn__n">{{ activeFilters.length }}</span>
      </button>
    </template>
  </app-list-search>

  <div v-if="activeFilters.length > 0" class="mxe-fchips justify-start items-center">
    <span v-for="activeFilter in activeFilters" :key="activeFilter.bagKey" class="mx-chip fill">
      <span>{{ activeFilter.display }}</span>
      <button type="button" :aria-label="$t('clear')" @click="filters = { ...filters, [activeFilter.bagKey]: null }">
        <app-icon :icon="IconX" :size="12" :stroke="2" />
      </button>
    </span>
    <button type="button" class="mx-btn xs ghost" @click="filters = {}">{{ $t('general.clear_filters') }}</button>
  </div>

  <transaction-filters ref="transactionFiltersRef" v-model="filters" :show-event="showEvent" />
</template>

<script setup>
import { watchDebounced } from '@vueuse/core'
import { IconAdjustmentsHorizontal, IconX } from '@tabler/icons-vue'

// Search box, filters button and applied filters of a transactions list
const filters = defineModel({ type: Object, required: true })
defineProps({
  activeFilters: { type: Array, default: () => [] },
  showEvent: { type: Boolean, default: true },
})

const transactionFiltersRef = useTemplateRef('transactionFiltersRef')

// The search box is the description filter
const search = ref('')
watch(
  () => filters.value.description,
  (value) => (search.value = value ?? ''),
  { immediate: true },
)
watchDebounced(search, (value) => (filters.value.description ?? '') !== value && (filters.value = { ...filters.value, description: value || null }), { debounce: 500 })
</script>
