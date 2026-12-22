<template>
  <span class="mx-chip" :class="classes[status.code]"
    ><span>{{ $t(status.t) }}</span></span
  >
</template>

<script setup>
defineProps({
  status: { type: Object, required: true },
})

const classes = { active: 'ok', upcoming: 'ty tr', completed: 'fill' }
</script>
