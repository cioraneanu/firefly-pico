// The nested form belongs to the picker, so its save and close actions leave the current route alone.
export const selectCreateKey = Symbol('selectCreate')

export function useSelectCreate(options, select) {
  const creating = ref(false)
  const close = () => (creating.value = false)

  const saved = async (id) => {
    close()
    // Wait for the store update to reach the picker's filtered options (allowed account types, active budgets, ...).
    await nextTick()
    const item = options().find((option) => option.id === id)
    if (item) select(item)
  }

  provide(selectCreateKey, { close, saved })
  return creating
}
