<template>
  <d-dialog open :title="$t('event_page.pin')" :description="$t('event_page.pin_hint')" size="sm" @close="emit('close')">
    <d-field :label="$t('event_page.pin_until')" :hint="$t('event_page.pin_until_hint')" top>
      <d-date v-model="until" clearable />
    </d-field>
    <template #footer>
      <d-button @click="emit('close')">{{ $t('cancel') }}</d-button>
      <d-button variant="primary" :icon="IconPinned" :disabled="isPast" @click="onPin">{{ $t('event_page.pin_short') }}</d-button>
    </template>
  </d-dialog>
</template>

<script setup>
import { IconPinned } from '@tabler/icons-vue'
import { isBefore, startOfDay } from 'date-fns'

const props = defineProps({ event: Object })
const emit = defineEmits(['close'])

const { getPinSuggestion, pin } = useEventActions(() => props.event)
const until = ref(getPinSuggestion())
const isPast = computed(() => !!until.value && isBefore(until.value, startOfDay(new Date())))

const onPin = () => {
  pin(until.value)
  emit('close')
}
</script>
