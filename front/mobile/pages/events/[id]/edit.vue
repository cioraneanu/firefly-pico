<template>
  <div class="mx-page">
    <app-top-toolbar />
    <event-form />
  </div>
</template>

<script setup>
import RouteConstants from '~/core/constants/RouteConstants'
import { useToolbar } from '~/mobile/composables/useToolbar'

const { t } = useI18n()

useToolbar().init({
  title: t('event_page.title_edit'),
  backRoute: `${RouteConstants.ROUTE_EVENT_ID}/${useRoute().params.id}`,
})
</script>
