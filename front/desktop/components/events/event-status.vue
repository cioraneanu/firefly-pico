<template>
  <d-badge :variant="variants[status.code]">{{ $t(status.t) }}</d-badge>
</template>

<script setup>
defineProps({ status: Object })

const variants = { active: 'success', upcoming: 'info', past: 'outline', completed: 'secondary' }
</script>
