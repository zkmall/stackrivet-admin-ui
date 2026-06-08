// StackRivet admin entry.
// Import order matters: design tokens → Element Plus base CSS → StackRivet overrides.
// This ordering is the difference between "default Element Plus" and "StackRivet design system".

import { createApp } from "vue";
import { createPinia } from "pinia";

import App from "./App.vue";
import router from "./router";
import { useAuthStore } from "@/stores/auth";
import { i18n } from "@/i18n";

// 1. StackRivet base styles (reset, fonts, utilities, tokens)
import "@/styles/index.scss";

// 2. Element Plus base CSS — must come BEFORE overrides
import "element-plus/dist/index.css";

// 3. StackRivet Element Plus overrides — applied last so the cascade wins
import "@/styles/element-overrides.scss";

const app = createApp(App);
const pinia = createPinia();
app.use(pinia);
app.use(i18n);

// Reflect the initial locale on <html lang> for a11y / screen-readers.
if (typeof document !== "undefined") {
  document.documentElement.lang = i18n.global.locale.value as string;
}

// Rehydrate auth state from localStorage + verify against /me BEFORE mounting
// the router, so the first navigation already sees the correct isAuthenticated.
// The router guard waits on this completion implicitly via the synchronous boot below.
const auth = useAuthStore(pinia);
auth.bootstrap().finally(() => {
  app.use(router);
  app.mount("#app");
});
