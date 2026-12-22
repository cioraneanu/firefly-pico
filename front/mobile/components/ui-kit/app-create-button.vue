<template>
  <button type="button" class="mx-ib sm" :aria-label="title" @click="creating = true">
    <app-icon :icon="IconPlus" :size="18" :stroke="2" />
  </button>
  <app-sheet v-model:show="creating" :title>
    <div class="mx-create">
      <component :is="page" />
    </div>
  </app-sheet>
</template>

<script setup>
import { IconPlus } from '@tabler/icons-vue'

const props = defineProps({ entity: { type: String, required: true }, options: { type: Array, required: true } })
const emit = defineEmits(['select'])
const { t } = useI18n()
const title = computed(() => t(`${props.entity}_page.title_add`))
const creating = useSelectCreate(
  () => props.options,
  (item) => emit('select', item),
)

const pages = {
  account: () => import('~/mobile/pages/accounts/[[id]].vue'),
  budget: () => import('~/mobile/pages/budgets/[[id]].vue'),
  category: () => import('~/mobile/pages/categories/[[id]].vue'),
  currency: () => import('~/mobile/pages/currencies/[[id]].vue'),
  event: () => import('~/mobile/pages/events/index.vue'),
  piggy_bank: () => import('~/mobile/pages/piggy-banks/[[id]].vue'),
  subscription: () => import('~/mobile/pages/subscriptions/[[id]].vue'),
  tag: () => import('~/mobile/pages/tags/[[id]].vue'),
}
const page = defineAsyncComponent(pages[props.entity])
</script>
