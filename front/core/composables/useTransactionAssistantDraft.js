import { cloneDeep } from 'lodash-es'
import Transaction from '~/core/models/Transaction'
import { useTransactionForm } from '~/core/composables/useTransactionForm.js'

export const useTransactionAssistantDraft = () => {
  const item = ref(new Transaction().getEmpty())
  const itemId = computed(() => null)
  const { applyAssistantTransaction } = useTransactionForm({ item, itemId })

  const buildTransactionItemFromAssistant = async (assistantTransaction) => {
    // Every draft starts over, so it never takes the event of the previous one. The tick lets the form's watchers see the new item first
    item.value = new Transaction().getEmpty()
    await nextTick()
    await applyAssistantTransaction(assistantTransaction)
    await nextTick()
    return cloneDeep(item.value)
  }

  return {
    buildTransactionItemFromAssistant,
  }
}
