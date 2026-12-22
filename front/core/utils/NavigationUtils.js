// Leaves a page for the one it was opened from (whatever its query was), without adding that one to the history a second time
export const goBackTo = (path) => {
  const router = useRouter()
  return router.options.history.state.back?.split('?')[0] === path ? router.back() : navigateTo(path, { replace: true })
}
