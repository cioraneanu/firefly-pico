<template>
  <d-event-overview :key="route.params.id" />
</template>

<script setup>
// Jumping to another event (⌘K) stays on this page, the key starts its overview over
const route = useRoute()
</script>
