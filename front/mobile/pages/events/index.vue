<template>
  <div class="mx-page">
    <app-top-toolbar />
    <event-form ref="formRef" />
  </div>
</template>

<script setup>
import RouteConstants from '~/core/constants/RouteConstants'
import { useToolbar } from '~/mobile/composables/useToolbar'

const formRef = useTemplateRef('formRef')
const { t } = useI18n()

useToolbar().init({
  title: computed(() => formRef.value?.title ?? t('event_page.title_add')),
  backRoute: RouteConstants.ROUTE_EVENT_LIST,
})
</script>
