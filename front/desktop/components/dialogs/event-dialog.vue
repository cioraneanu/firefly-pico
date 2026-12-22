<template>
  <d-form-dialog :form :title="form.title" :deletable="false" @close="close">
    <template v-if="form.itemId && !form.isConverting" #info>
      <d-info>
        <d-button variant="ghost" size="sm" :icon="IconTag" class="text-fg" @click="convertToTag">{{ $t('event_page.convert_to_tag') }}</d-button>
      </d-info>
    </template>
    <d-field :label="$t('name')" :rules="[rule.required()]" :value="form.name">
      <d-input v-model="form.name" autofocus />
    </d-field>
    <d-field :label="$t('icon')">
      <d-icon-select v-model="form.icon" />
    </d-field>
    <d-field :label="$t('event_page.start_date')">
      <d-date v-model="form.startDate" clearable />
    </d-field>
    <d-field :label="$t('event_page.end_date')" :rules="form.endDateRules" :value="form.endDate">
      <d-date v-model="form.endDate" clearable />
    </d-field>
    <d-field :label="$t('budget')" :rules="form.budgetRules" :value="form.budget">
      <d-input v-model="form.budget" type="number" step="0.01" min="0" :suffix="Currency.getSymbol(form.currency)" class="max-w-50" />
    </d-field>
    <d-field :label="$t('currency')" :rules="[rule.required()]" :value="form.currency">
      <d-currency-select v-model="form.currency" />
    </d-field>
    <d-field :label="$t('event_page.participants')" :rules="form.participantsRules" :value="form.participants">
      <d-input v-model="form.participants" type="number" min="1" step="1" class="max-w-50" />
    </d-field>
    <d-field :label="$t('description')" top>
      <d-textarea v-model="form.description" />
    </d-field>
  </d-form-dialog>
</template>

<script setup>
import { IconTag } from '@tabler/icons-vue'
import RouteConstants from '~/core/constants/RouteConstants'
import Currency from '~/core/models/Currency'
import { rule } from '~/core/utils/ValidationUtils'

// Closing goes where it was opened from: the event, the tag being converted or the list
const route = useRoute()
const closeRoute = route.params.id
  ? `${RouteConstants.ROUTE_EVENT_ID}/${route.params.id}`
  : route.query.tag_id
    ? `${RouteConstants.ROUTE_TAG_ID}/${route.query.tag_id}`
    : RouteConstants.ROUTE_EVENT_LIST
const { close } = useRouteDialog(closeRoute)

const form = reactive(useEventForm())
const { convertToTag } = useEventActions(() => form.item)
</script>
