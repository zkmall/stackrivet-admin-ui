<script setup lang="ts">
import {
  computed, onMounted, onUnmounted, ref, watch, type Component,
} from "vue";
import { useI18n } from "vue-i18n";
import { useRoute, useRouter } from "vue-router";
import {
  Odometer, Setting, User, SwitchButton, ArrowDown, ArrowLeft, Search,
} from "@element-plus/icons-vue";
import { useAuthStore } from "@/stores/auth";
import { APP_ROUTES } from "@/router/registry";
import { setAppLocale, type AppLocale } from "@/i18n";
import type { MenuNode } from "@/types/auth";
import CommandPalette, { type CommandItem } from "@/components/CommandPalette.vue";
import brandMark from "@/assets/brand/mark-primary.svg";
import brandLogo from "@/assets/brand/logo-primary.svg";

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const collapsed = ref(false);
// Off-canvas sidebar state for narrow viewports (≤768px). On desktop the
// sidebar is a fixed grid column and this flag is inert.
const mobileNavOpen = ref(false);
const { t, locale } = useI18n();

// Views excluded from <keep-alive> by component name. TaskList polls on a timer
// cleared only in onBeforeUnmount, so it must mount/unmount fresh each visit
// rather than be cached (deactivated) with its poller still running.
const keepAliveExclude = ["TaskList"];

function pickLocale(next: AppLocale) {
  setAppLocale(next);
}

// Topbar identity: prefer the human nickname, fall back to the login name.
const displayName = computed(
  () => authStore.user?.nickname || authStore.user?.username || "—"
);

async function onLogout() {
  await authStore.logout();
  router.push("/login");
}

function onUserCommand(command: string) {
  if (command === "logout") onLogout();
}

// --- Navigation model -------------------------------------------------------
// The IA is StackRivet's own, modeled on developer-grade SaaS (Linear / Stripe /
// Vercel): the main rail carries only the high-frequency *build* surface; all
// low-frequency system administration + audit lives behind a dedicated Settings
// context (a separate nav realm, Stripe-style). Server menus still gate
// visibility & permission — see {@link canShow} — so routes the user lacks
// never render. Presentation order/grouping is owned here, not by the seed.

interface NavLeaf {
  key: string;
  path: string;
  icon: Component;
}
interface NavGroup {
  id: string;
  titleKey: string;
  items: NavLeaf[];
  /** Dev-only group (FE demos with no backing server menu). */
  dev?: boolean;
}

// The nav model is derived from the single APP_ROUTES registry — order and
// grouping come from the registry, presentation (rails, collapse) stays here.
// The standalone Dashboard leaf is the one main-rail route with no group.
const DASHBOARD: NavLeaf = (() => {
  const d = APP_ROUTES.find((r) => r.name === "Dashboard");
  return { key: d?.titleKey ?? "nav.dashboard", path: d?.path ?? "/dashboard", icon: d?.icon as Component };
})();

function buildGroups(realm: "main" | "settings"): NavGroup[] {
  const byId = new Map<string, NavGroup>();
  const order: string[] = [];
  for (const r of APP_ROUTES) {
    if (r.realm !== realm || !r.group) continue;
    let g = byId.get(r.group);
    if (!g) {
      g = { id: r.group, titleKey: r.groupTitleKey ?? r.group, items: [], dev: r.dev };
      byId.set(r.group, g);
      order.push(r.group);
    }
    g.items.push({ key: r.titleKey, path: r.path, icon: r.icon as Component });
  }
  return order.map((id) => byId.get(id) as NavGroup);
}

const MAIN_GROUPS: NavGroup[] = buildGroups("main");
const SETTINGS_GROUPS: NavGroup[] = buildGroups("settings");

/**
 * Flattened set of menu paths the server says this user may see. Visibility and
 * RBAC stay server-authoritative; the layout only decides *where* a permitted
 * destination renders.
 */
const permittedPaths = computed<Set<string>>(() => {
  const set = new Set<string>();
  const walk = (nodes: MenuNode[]) => {
    for (const n of nodes) {
      if (n.visible && n.path) set.add(n.path);
      if (n.children?.length) walk(n.children);
    }
  };
  walk(authStore.menus);
  return set;
});

/** True when the path resolves to a real route (seeded-but-unbuilt views skip). */
function routeExists(path: string): boolean {
  try {
    return router.resolve(path).name !== "NotFound";
  } catch {
    return false;
  }
}

function canShow(path: string, devOnly = false): boolean {
  if (!routeExists(path)) return false;
  // Dev-only groups (FE demos) bypass server permission — they have no seed row.
  if (devOnly) return import.meta.env.DEV;
  return permittedPaths.value.has(path);
}

function visibleLeaves(g: NavGroup): NavLeaf[] {
  return g.items.filter((it) => canShow(it.path, g.dev));
}

type RenderGroup = NavGroup & { leaves: NavLeaf[] };

function renderGroups(groups: NavGroup[]): RenderGroup[] {
  return groups
    .map((g) => ({ ...g, leaves: visibleLeaves(g) }))
    .filter((g) => g.leaves.length > 0);
}

const mainGroups = computed<RenderGroup[]>(() => renderGroups(MAIN_GROUPS));
const settingsGroups = computed<RenderGroup[]>(() => renderGroups(SETTINGS_GROUPS));
const dashboardVisible = computed(() => canShow(DASHBOARD.path));

// --- Settings realm ---------------------------------------------------------
const SETTINGS_PREFIXES = ["/system", "/audit", "/settings"];
const inSettings = computed(() =>
  SETTINGS_PREFIXES.some((p) => route.path === p || route.path.startsWith(p + "/"))
);
const activeGroups = computed(() => (inSettings.value ? settingsGroups.value : mainGroups.value));
const firstSettingsPath = computed(
  () => settingsGroups.value[0]?.leaves[0]?.path ?? "/system/users"
);

function enterSettings() {
  navigateTo(firstSettingsPath.value);
}
function exitSettings() {
  navigateTo("/dashboard");
}

const activePath = computed(() => route.path);

function isActive(itemPath: string): boolean {
  return activePath.value === itemPath || activePath.value.startsWith(itemPath + "/");
}

// --- Collapsible groups: multi-open, persisted, active-auto-expand ----------
// The deliberate anti-accordion: toggling one group NEVER closes another, the
// open set survives navigation (localStorage), and the group owning the active
// route auto-expands additively. This is the modern-SaaS consensus — accordion
// (auto-close) is reserved for FAQ/settings panels, never primary navigation.
const OPEN_STORAGE_KEY = "sr.nav.openGroups";

function loadOpenGroups(): Set<string> {
  try {
    const raw = localStorage.getItem(OPEN_STORAGE_KEY);
    if (raw) return new Set(JSON.parse(raw) as string[]);
  } catch {
    /* corrupt value — fall through to defaults */
  }
  return new Set(["build", "org", "platformCfg", "audit"]);
}

const openGroups = ref<Set<string>>(loadOpenGroups());

function isOpen(id: string): boolean {
  return openGroups.value.has(id);
}

function toggleGroup(id: string) {
  const next = new Set(openGroups.value);
  if (next.has(id)) {
    next.delete(id);
  } else {
    next.add(id);
  }
  openGroups.value = next;
  try {
    localStorage.setItem(OPEN_STORAGE_KEY, JSON.stringify([...next]));
  } catch {
    /* private mode / quota — open state is non-critical */
  }
}

watch(
  () => route.path,
  () => {
    const owner = [...MAIN_GROUPS, ...SETTINGS_GROUPS].find((g) =>
      g.items.some((it) => isActive(it.path))
    );
    if (owner && !openGroups.value.has(owner.id)) {
      openGroups.value = new Set(openGroups.value).add(owner.id);
    }
  },
  { immediate: true }
);

// --- Command palette (⌘K / Ctrl+K) ------------------------------------------
const cmdkOpen = ref(false);

// Show the modifier the user actually presses: ⌘ on macOS, Ctrl elsewhere.
const shortcutHint = /mac|iphone|ipad/i.test(navigator.userAgent) ? "⌘K" : "Ctrl K";

const cmdkItems = computed<CommandItem[]>(() => {
  const out: CommandItem[] = [];
  if (dashboardVisible.value) {
    out.push({ label: t(DASHBOARD.key), path: DASHBOARD.path, group: t("nav.workspace"), icon: DASHBOARD.icon });
  }
  for (const g of mainGroups.value) {
    for (const it of g.leaves) {
      out.push({ label: t(it.key), path: it.path, group: t(g.titleKey), icon: it.icon });
    }
  }
  for (const g of settingsGroups.value) {
    for (const it of g.leaves) {
      out.push({ label: t(it.key), path: it.path, group: t("nav.settings"), icon: it.icon });
    }
  }
  return out;
});

function onGlobalKey(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) {
    e.preventDefault();
    cmdkOpen.value = !cmdkOpen.value;
  }
}
onMounted(() => window.addEventListener("keydown", onGlobalKey));
onUnmounted(() => window.removeEventListener("keydown", onGlobalKey));

// --- Recently-visited (⌘K empty-state "jump back") --------------------------
// Tracks the last handful of real destinations the user opened, so the palette
// opens onto a quick jump-back list instead of a cold full index — pairs with
// keep-alive (state survives) to make hopping between a few pages frictionless.
const destByPath = computed<Map<string, CommandItem>>(() => {
  const m = new Map<string, CommandItem>();
  for (const it of cmdkItems.value) m.set(it.path, it);
  return m;
});

const RECENT_STORAGE_KEY = "sr.nav.recent";

function loadRecent(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as string[];
  } catch {
    /* corrupt value — start fresh */
  }
  return [];
}

const recentPaths = ref<string[]>(loadRecent());

const recentItems = computed<CommandItem[]>(() =>
  recentPaths.value
    .filter((p) => p !== route.path) // never suggest the page you're already on
    .map((p) => destByPath.value.get(p))
    .filter((x): x is CommandItem => Boolean(x))
    .slice(0, 5)
);

watch(
  () => route.path,
  (p) => {
    if (!destByPath.value.has(p)) return; // only track first-class destinations
    const next = [p, ...recentPaths.value.filter((x) => x !== p)].slice(0, 8);
    recentPaths.value = next;
    try {
      localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* private mode / quota — recents are non-critical */
    }
  },
  { immediate: true }
);

// --- Breadcrumb -------------------------------------------------------------
// Route name -> nav i18n key, so the breadcrumb's current-page label localizes
// instead of showing the hardcoded English route.meta.title.
const ROUTE_TITLE_KEY: Record<string, string> = Object.fromEntries(
  APP_ROUTES.map((r) => [r.name, r.titleKey])
);

const currentPageTitle = computed(() => {
  const key = ROUTE_TITLE_KEY[route.name as string];
  if (key) {
    const translated = t(key);
    if (translated !== key) return translated;
  }
  return (route.meta.title as string) ?? "Page";
});

const breadcrumbRoot = computed(() =>
  inSettings.value ? t("nav.settings") : t("nav.workspace")
);

function navigateTo(path: string) {
  router.push(path);
  // Collapse the off-canvas drawer after picking a destination on mobile.
  mobileNavOpen.value = false;
}
</script>

<template>
  <div
    class="admin-shell"
    :class="{ 'is-collapsed': collapsed, 'is-mobile-open': mobileNavOpen }"
  >
    <div
      class="mobile-backdrop"
      aria-hidden="true"
      @click="mobileNavOpen = false"
    />
    <aside class="admin-shell__sidebar">
      <div class="brand">
        <img
          v-if="collapsed"
          class="brand__mark"
          :src="brandMark"
          alt="StackRivet"
          width="28"
          height="30"
        >
        <img
          v-else
          class="brand__logo"
          :src="brandLogo"
          alt="StackRivet"
        >
      </div>

      <nav class="nav">
        <!-- Header zone: Dashboard (workspace) vs. a back-link (settings realm) -->
        <template v-if="!inSettings">
          <button
            v-if="dashboardVisible"
            class="nav__item"
            :class="{ 'is-active': isActive('/dashboard') }"
            type="button"
            :title="collapsed ? t('nav.dashboard') : undefined"
            :aria-label="t('nav.dashboard')"
            @click="navigateTo('/dashboard')"
          >
            <el-icon class="nav__icon">
              <Odometer />
            </el-icon>
            <span
              v-if="!collapsed"
              class="nav__label"
            >{{ t("nav.dashboard") }}</span>
          </button>
        </template>
        <template v-else>
          <button
            class="nav__back"
            type="button"
            :title="collapsed ? t('nav.backToWorkspace') : undefined"
            :aria-label="t('nav.backToWorkspace')"
            @click="exitSettings"
          >
            <el-icon class="nav__back-icon">
              <ArrowLeft />
            </el-icon>
            <span
              v-if="!collapsed"
              class="nav__label"
            >{{ t("nav.backToWorkspace") }}</span>
          </button>
          <div
            v-if="!collapsed"
            class="nav__realm-title"
          >
            {{ t("nav.settings") }}
          </div>
        </template>

        <!-- Collapsible groups (multi-open · persisted · auto-expand active) -->
        <div
          v-for="g in activeGroups"
          :key="g.id"
          class="nav__group"
        >
          <button
            v-if="!collapsed"
            class="nav__group-header"
            type="button"
            :aria-expanded="isOpen(g.id)"
            @click="toggleGroup(g.id)"
          >
            <span class="nav__group-title">{{ t(g.titleKey) }}</span>
            <el-icon
              class="nav__group-caret"
              :class="{ 'is-open': isOpen(g.id) }"
            >
              <ArrowDown />
            </el-icon>
          </button>
          <div
            v-show="collapsed || isOpen(g.id)"
            class="nav__group-items"
          >
            <button
              v-for="item in g.leaves"
              :key="item.path"
              class="nav__item"
              :class="{ 'is-active': isActive(item.path) }"
              type="button"
              :title="collapsed ? t(item.key) : undefined"
              :aria-label="t(item.key)"
              @click="navigateTo(item.path)"
            >
              <el-icon class="nav__icon">
                <component :is="item.icon" />
              </el-icon>
              <span
                v-if="!collapsed"
                class="nav__label"
              >{{ t(item.key) }}</span>
            </button>
          </div>
        </div>
      </nav>

      <div class="sidebar-footer">
        <button
          v-if="!inSettings"
          class="nav__item nav__settings-entry"
          type="button"
          :title="collapsed ? t('nav.settings') : undefined"
          :aria-label="t('nav.settings')"
          @click="enterSettings"
        >
          <el-icon class="nav__icon">
            <Setting />
          </el-icon>
          <span
            v-if="!collapsed"
            class="nav__label"
          >{{ t("nav.settings") }}</span>
        </button>
        <button
          class="collapse-toggle"
          type="button"
          @click="collapsed = !collapsed"
        >
          {{ collapsed ? "›" : "‹" }}
        </button>
      </div>
    </aside>

    <div class="admin-shell__main">
      <header class="admin-shell__topbar">
        <div class="topbar-left">
          <button
            class="topbar-hamburger"
            type="button"
            :aria-label="t('nav.toggleMenu')"
            :aria-expanded="mobileNavOpen"
            @click="mobileNavOpen = !mobileNavOpen"
          >
            ☰
          </button>
          <span class="topbar-breadcrumb sr-text-mute">{{ breadcrumbRoot }}</span>
          <span class="topbar-sep">/</span>
          <span class="topbar-current">{{ currentPageTitle }}</span>
        </div>
        <div class="topbar-right">
          <button
            class="topbar-search"
            type="button"
            :aria-label="t('nav.search')"
            @click="cmdkOpen = true"
          >
            <el-icon class="topbar-search__icon">
              <Search />
            </el-icon>
            <span class="topbar-search__label">{{ t("nav.search") }}</span>
            <kbd class="topbar-search__kbd">{{ shortcutHint }}</kbd>
          </button>
          <div class="topbar-locale">
            <button
              type="button"
              class="topbar-locale__btn"
              :class="{ 'is-active': locale === 'en-US' }"
              :aria-pressed="locale === 'en-US'"
              @click="pickLocale('en-US')"
            >
              EN
            </button>
            <span class="topbar-locale__sep">·</span>
            <button
              type="button"
              class="topbar-locale__btn"
              :class="{ 'is-active': locale === 'zh-CN' }"
              :aria-pressed="locale === 'zh-CN'"
              @click="pickLocale('zh-CN')"
            >
              中
            </button>
          </div>
          <span class="topbar-status">
            <span class="status-dot" />
            {{ t("app.statusOk") }}
          </span>
          <el-dropdown
            class="topbar-user"
            trigger="click"
            @command="onUserCommand"
          >
            <span class="topbar-user__trigger">
              <el-icon class="topbar-user__avatar"><User /></el-icon>
              <span class="topbar-user__name">{{ displayName }}</span>
              <el-icon class="topbar-user__caret"><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item disabled>
                  {{ t("app.signedInAs", { name: authStore.user?.username ?? "—" }) }}
                </el-dropdown-item>
                <el-dropdown-item
                  divided
                  command="logout"
                >
                  <el-icon><SwitchButton /></el-icon>
                  {{ t("app.logout") }}
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <main class="admin-shell__content">
        <!-- keep-alive preserves each visited page's in-memory state (scroll,
             filters, half-filled forms) so leaving A for B and returning to A
             restores A instead of a blank remount — the SV "state preservation"
             answer to losing your place, without a RuoYi-style in-app tab bar.
             Capped so memory can't grow unbounded across a long session. -->
        <router-view v-slot="{ Component: Page }">
          <keep-alive
            :max="8"
            :exclude="keepAliveExclude"
          >
            <component :is="Page" />
          </keep-alive>
        </router-view>
      </main>
    </div>

    <CommandPalette
      v-model="cmdkOpen"
      :items="cmdkItems"
      :recent="recentItems"
      @navigate="navigateTo"
    />
  </div>
</template>

<style scoped lang="scss">
@use "@/styles/tokens.scss" as *;

.admin-shell {
  display: grid;
  grid-template-columns: $layout-sidebar-width 1fr;
  height: 100vh;
  overflow: hidden; // chrome is fixed; only .admin-shell__content scrolls
  background: $color-canvas-soft;
  transition: grid-template-columns $transition-normal;

  &.is-collapsed {
    grid-template-columns: $layout-sidebar-collapsed 1fr;
  }
}

.admin-shell__sidebar {
  background: $color-canvas;
  border-right: 1px solid $color-hairline;
  display: flex;
  flex-direction: column;
  padding: $space-3 0;
  height: 100vh; // pin to viewport so nav stays put while content scrolls
  min-height: 0;
  overflow-y: auto; // long nav scrolls within the rail, not the whole page
}

.brand {
  display: flex;
  align-items: center;
  gap: $space-2;
  padding: $space-2 $space-4 $space-4;
  border-bottom: 1px solid $color-hairline-faint;

  &__mark {
    display: block;
    width: 28px;
    height: 30px;
    object-fit: contain;
  }

  &__logo {
    display: block;
    height: 30px;
    width: auto;
    object-fit: contain;
  }
}

.nav {
  display: flex;
  flex-direction: column;
  padding: $space-3 $space-2;
  gap: 2px;
  flex: 1;
}

.nav__item {
  display: flex;
  align-items: center;
  gap: $space-3;
  height: 36px;
  padding: 0 $space-3;
  border: none;
  border-radius: $radius-md;
  background: transparent;
  color: $color-ink-mute;
  font-size: $font-size-body;
  font-weight: $font-weight-medium;
  cursor: pointer;
  text-align: left;
  transition: background-color $transition-fast, color $transition-fast;
  position: relative;

  &:hover {
    background: $color-canvas-soft;
    color: $color-ink;
  }

  &.is-active {
    background: $color-brand-primary-soft;
    color: $color-brand-primary;

    &::before {
      content: "";
      position: absolute;
      left: -2px;
      top: 6px;
      bottom: 6px;
      width: 2px;
      background: $color-brand-primary;
      border-radius: $radius-xs;
    }
  }
}

.nav__icon {
  font-size: 16px; // el-icon sizes its SVG from font-size
  width: 16px;
  flex-shrink: 0;
  opacity: 0.9;
}

.nav__label {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

// Collapsible group header (the anti-accordion toggle).
.nav__group {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.nav__group-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: $space-3 $space-3 $space-1;
  border: none;
  background: transparent;
  cursor: pointer;
  color: $color-ink-faint;
  font-size: $font-size-eyebrow;
  font-weight: $font-weight-semibold;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  transition: color $transition-fast;

  &:hover {
    color: $color-ink-mute;
  }
}

.nav__group-caret {
  font-size: 12px;
  opacity: 0.6;
  transition: transform $transition-fast;

  &.is-open {
    transform: rotate(180deg);
  }
}

.nav__group-items {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

// Settings realm: back-link + realm title.
.nav__back {
  display: flex;
  align-items: center;
  gap: $space-2;
  width: 100%;
  height: 32px;
  padding: 0 $space-3;
  border: none;
  border-radius: $radius-md;
  background: transparent;
  color: $color-ink-mute;
  font-size: $font-size-body-sm;
  font-weight: $font-weight-medium;
  cursor: pointer;
  text-align: left;
  transition: background-color $transition-fast, color $transition-fast;

  &:hover {
    background: $color-canvas-soft;
    color: $color-ink;
  }
}

.nav__back-icon {
  font-size: 14px;
  flex-shrink: 0;
}

.nav__realm-title {
  padding: $space-2 $space-3 $space-1;
  font-size: $font-size-heading-sm;
  font-weight: $font-weight-semibold;
  color: $color-ink-strong;
}

.nav__settings-entry {
  margin-bottom: $space-2;
}

.sidebar-footer {
  padding: $space-3 $space-2;
  border-top: 1px solid $color-hairline-faint;
}

.collapse-toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 28px;
  border: 1px solid $color-hairline;
  background: $color-canvas;
  border-radius: $radius-md;
  color: $color-ink-mute;
  font-size: 14px;
  cursor: pointer;
  transition: background-color $transition-fast, color $transition-fast;

  &:hover {
    background: $color-canvas-soft;
    color: $color-ink;
  }
}

.admin-shell__main {
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 100vh; // bound the column so the inner content area can own the scroll
  min-height: 0;
}

.admin-shell__topbar {
  height: $layout-topbar-height;
  flex-shrink: 0; // sticky top bar — never collapses or scrolls away
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 $space-6;
  background: $color-canvas;
  border-bottom: 1px solid $color-hairline;
}

.topbar-left {
  display: flex;
  align-items: center;
  gap: $space-2;
  font-size: $font-size-body-sm;
  color: $color-ink;
}

.topbar-sep {
  color: $color-ink-faint;
}

.topbar-current {
  font-weight: $font-weight-semibold;
  color: $color-ink-strong;
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: $space-5;
  font-size: $font-size-body-sm;
}

// ⌘K search pill — the keyboard-first entry point.
.topbar-search {
  display: inline-flex;
  align-items: center;
  gap: $space-2;
  height: 32px;
  padding: 0 $space-2 0 $space-3;
  border: 1px solid $color-hairline;
  border-radius: $radius-md;
  background: $color-canvas-soft;
  color: $color-ink-mute;
  font-size: $font-size-body-sm;
  cursor: pointer;
  transition: border-color $transition-fast, color $transition-fast;

  &:hover {
    border-color: $color-hairline-strong;
    color: $color-ink;
  }

  &__icon {
    font-size: 15px;
  }

  &__label {
    font-weight: $font-weight-medium;
  }

  &__kbd {
    font-family: $font-family-mono;
    font-size: $font-size-caption;
    color: $color-ink-faint;
    background: $color-canvas;
    border: 1px solid $color-hairline;
    border-radius: $radius-xs;
    padding: 0 5px;
  }
}

.topbar-status {
  display: inline-flex;
  align-items: center;
  gap: $space-2;
  color: $color-ink-mute;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: $radius-full;
  background: $color-success;
  box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.12);
}

.topbar-user {
  &__trigger {
    display: inline-flex;
    align-items: center;
    gap: $space-2;
    cursor: pointer;
    padding: $space-1 $space-2;
    border-radius: $radius-md;
    color: $color-ink;
    transition: background-color $transition-fast;

    &:hover {
      background: $color-canvas-soft;
    }
  }

  &__avatar {
    font-size: 16px;
    color: $color-ink-mute;
  }

  &__name {
    font-weight: $font-weight-medium;
    max-width: 160px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__caret {
    font-size: 12px;
    color: $color-ink-faint;
  }
}

.topbar-locale {
  display: inline-flex;
  align-items: center;
  gap: $space-1;
  font-size: $font-size-caption;
  color: $color-ink-mute;

  &__btn {
    appearance: none;
    background: transparent;
    border: none;
    padding: 0 $space-1;
    color: inherit;
    cursor: pointer;
    font: inherit;
    font-weight: $font-weight-medium;
    letter-spacing: 0.02em;
    transition: color $transition-fast;

    &:hover {
      color: $color-ink;
    }

    &.is-active {
      color: $color-brand-primary;
    }
  }

  &__sep {
    color: $color-hairline-strong;
  }
}

.admin-shell__content {
  flex: 1;
  min-height: 0; // allow this flex child to shrink so overflow-y can scroll
  overflow-y: auto; // vertical scroll lives here — chrome stays fixed
  overflow-x: hidden; // never scroll the whole page sideways; a wide data grid
                      // scrolls inside its own el-table body-wrapper instead
                      // (SV pattern: the grid scrolls, the page chrome doesn't)
  // Fluid full-width: the content fills the space right of the sidebar with a
  // consistent gutter — the data-dense-console convention (Feishu / Aliyun /
  // Ant Design Pro / Linear / Stripe), not a centered reading-width column.
  // Wide data tables stay readable via their own content-width scroll wrappers.
  padding: $layout-page-padding-y $layout-page-padding-x;
  width: 100%;
}

// --- Mobile / off-canvas navigation (≤768px) --------------------------------
// Desktop keeps the sidebar as a permanent grid column; the hamburger and
// backdrop are inert (display:none). Below 768px the sidebar becomes a
// fixed off-canvas drawer toggled from the topbar, so the content area gets
// the full viewport width instead of being crushed beside a 220px rail.
.topbar-hamburger {
  display: none;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  margin-right: $space-1;
  border: 1px solid $color-hairline;
  border-radius: $radius-md;
  background: $color-canvas;
  color: $color-ink;
  font-size: 16px;
  line-height: 1;
  cursor: pointer;
  transition: background-color $transition-fast;

  &:hover {
    background: $color-canvas-soft;
  }
}

.mobile-backdrop {
  display: none;
}

@media (max-width: 768px) {
  .admin-shell,
  .admin-shell.is-collapsed {
    grid-template-columns: 1fr; // single column; sidebar overlays as a drawer
  }

  .admin-shell__sidebar {
    position: fixed;
    inset: 0 auto 0 0;
    width: $layout-sidebar-width;
    z-index: 60;
    transform: translateX(-100%);
    transition: transform $transition-normal;
    box-shadow: $shadow-modal;
  }

  .admin-shell.is-mobile-open .admin-shell__sidebar {
    transform: translateX(0);
  }

  .mobile-backdrop {
    position: fixed;
    inset: 0;
    z-index: 50;
    background: rgba(15, 23, 42, 0.4);
  }

  .admin-shell.is-mobile-open .mobile-backdrop {
    display: block;
  }

  .topbar-hamburger {
    display: inline-flex;
  }

  .admin-shell__topbar {
    padding: 0 $space-4;
  }

  .topbar-left {
    min-width: 0;
    flex: 1;
  }

  .topbar-breadcrumb,
  .topbar-sep,
  .topbar-status {
    display: none;
  }

  .topbar-current {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .topbar-right {
    flex-shrink: 0;
    gap: $space-3;
  }

  .topbar-search__label {
    display: none;
  }

  .topbar-search__kbd {
    display: none;
  }

  .topbar-user__name {
    display: none;
  }

  .admin-shell__content {
    padding: $space-4;
  }
}

@media (max-width: 480px) {
  .admin-shell__topbar {
    padding: 0 $space-3;
  }

  .topbar-locale {
    display: none;
  }

  .topbar-right {
    gap: $space-1;
  }
}
</style>
