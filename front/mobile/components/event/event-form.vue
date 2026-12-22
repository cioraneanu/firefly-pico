<template>
  <app-form :name="formName" @submit="saveItem" @failed="onValidationError">
    <main class="mx-body has-save">
      <app-card :section="$t('settings.general')">
        <app-field v-model="name" name="name" :label="$t('name')" :rules="[rule.required()]" required />
        <icon-select v-model="icon" />
        <app-field v-model="description" name="description" type="textarea" rows="2" autosize :label="$t('description')" />
      </app-card>

      <app-card :section="$t('event_page.period')">
        <app-date v-model="startDate" name="startDate" :label="$t('event_page.start_date')" />
        <app-date v-model="endDate" name="endDate" :label="$t('event_page.end_date')" :rules="endDateRules" />
      </app-card>

      <app-card :section="$t('event_page.finances')">
        <app-field v-model="budget" name="budget" type="number" :label="$t('budget')" :rules="budgetRules" />
        <currency-select v-model="currency" name="currency" :rules="[rule.required()]" required />
        <app-field v-model="participants" name="participants" type="digit" :label="$t('event_page.participants')" :rules="participantsRules" />
      </app-card>

      <app-card-info v-if="itemId && !isConverting">
        <app-field-link :label="$t('event_page.convert_to_tag')" :icon="TablerIconConstants.tag" :is-link="false" @click="convertToTag" />
      </app-card-info>
    </main>

    <app-button-form-save />
  </app-form>
</template>

<script setup>
import TablerIconConstants from '~/core/constants/TablerIconConstants'
import { rule } from '~/core/utils/ValidationUtils.js'

const {
  item,
  itemId,
  saveItem,
  onValidationError,
  formName,
  name,
  icon,
  description,
  startDate,
  endDate,
  budget,
  currency,
  participants,
  endDateRules,
  budgetRules,
  participantsRules,
  isConverting,
  title,
} = useEventForm()
const { convertToTag } = useEventActions(item)

defineExpose({ title })
</script>
