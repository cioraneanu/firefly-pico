import { translate } from '~/plugins/plugin-i18n.js'

export const rule = {
  // TODO: Interpolate fieldName into the message. The field name should be translated as well. Ex. The "description" field is required.
  required: () => ({ required: true, message: translate('validation.required') }),

  positive: () => ({
    validator: (value) => Number.isFinite(Number(value)) && Number(value) > 0,
    message: translate('validation.positive'),
  }),

  integerRange: (min, max) => ({
    validator: (value) => Number.isInteger(Number(value)) && Number(value) >= min && Number(value) <= max,
    message: translate('validation.integer_range', { min, max }),
  }),

  afterDate: (date, allowEqual = false) => ({
    validator: (value) => {
      if (!value || !date) {
        return true
      }
      return allowEqual ? new Date(value) >= new Date(date) : new Date(value) > new Date(date)
    },
    message: translate('validation.date_after'),
  }),
}
