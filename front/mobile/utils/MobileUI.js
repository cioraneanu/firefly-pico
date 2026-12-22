import { useMobileFeedback } from '~/mobile/composables/useMobileFeedback'

export default {
  toast: (message, type, duration, options) => useMobileFeedback().pushToast(message, type, duration, options),

  saved: () => useMobileFeedback().flashSaved(),

  confirm: (title, message, options) => useMobileFeedback().askConfirm(title, message, options),
}
