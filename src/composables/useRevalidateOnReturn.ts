import { onActivated } from "vue";

/**
 * Re-runs `loadFn` whenever a {@code <keep-alive>}-cached view is re-activated
 * (the user navigates back to it) — but NOT on the first activation, since the
 * view's own {@code onMounted} already did the initial load.
 *
 * Why: keep-alive preserves a page's in-memory UI state (scroll, filters,
 * half-filled forms) by NOT remounting it. The upside is instant, lossless
 * return; the downside is the data it showed can be stale by the time you come
 * back. Pairing keep-alive with this hook gives both — preserved UI state AND
 * fresh data on return — which is the production-correct behavior.
 *
 * Usage (leave the existing onMounted load in place, just add one line):
 *   onMounted(load);
 *   useRevalidateOnReturn(load);
 *
 * On a view rendered WITHOUT keep-alive, onActivated never fires, so this is an
 * inert no-op.
 */
export function useRevalidateOnReturn(loadFn: () => void): void {
  let firstActivation = true;
  onActivated(() => {
    if (firstActivation) {
      // The initial activation rides along with onMounted — skip to avoid a
      // duplicate first fetch.
      firstActivation = false;
      return;
    }
    loadFn();
  });
}
