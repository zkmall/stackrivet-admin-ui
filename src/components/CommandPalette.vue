<script setup lang="ts">
/**
 * StackRivet command palette (⌘K / Ctrl+K).
 *
 * The keyboard-first jump bar — the signature interaction of developer-grade
 * SaaS (Linear / Vercel / Stripe). Type to fuzzy-filter every reachable
 * destination, arrow-keys to move, Enter to navigate. Parent owns the
 * destination list (already permission- and route-displayItems) so this component
 * stays a pure presenter.
 */
import { computed, nextTick, ref, watch, type Component } from "vue";
import { useI18n } from "vue-i18n";
import { Search } from "@element-plus/icons-vue";

export interface CommandItem {
  label: string;
  path: string;
  group: string;
  icon: Component;
}

const props = defineProps<{
  modelValue: boolean;
  items: CommandItem[];
  /** Recently-visited destinations, shown on the empty-query state. */
  recent?: CommandItem[];
}>();
const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  navigate: [path: string];
}>();

const { t } = useI18n();
const query = ref("");
const activeIndex = ref(0);
const inputEl = ref<HTMLInputElement | null>(null);

// Empty query → show recents (a quick "jump back" list); the moment the user
// types, search the full destination set. The standard command-palette idiom.
const showingRecent = computed(
  () => !query.value.trim() && (props.recent?.length ?? 0) > 0
);

const displayItems = computed<CommandItem[]>(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return showingRecent.value ? props.recent! : props.items;
  return props.items.filter(
    (it) =>
      it.label.toLowerCase().includes(q) ||
      it.group.toLowerCase().includes(q) ||
      it.path.toLowerCase().includes(q)
  );
});

watch(
  () => props.modelValue,
  async (open) => {
    if (!open) return;
    query.value = "";
    activeIndex.value = 0;
    await nextTick();
    inputEl.value?.focus();
  }
);

watch(displayItems, () => {
  if (activeIndex.value >= displayItems.value.length) activeIndex.value = 0;
});

function close() {
  emit("update:modelValue", false);
}

function choose(item: CommandItem | undefined) {
  if (!item) return;
  emit("navigate", item.path);
  close();
}

function move(delta: number) {
  const n = displayItems.value.length;
  if (!n) return;
  activeIndex.value = (activeIndex.value + delta + n) % n;
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === "ArrowDown") {
    e.preventDefault();
    move(1);
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    move(-1);
  } else if (e.key === "Enter") {
    e.preventDefault();
    choose(displayItems.value[activeIndex.value]);
  } else if (e.key === "Escape") {
    e.preventDefault();
    close();
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="modelValue"
      class="cmdk"
      @click.self="close"
    >
      <div
        class="cmdk__panel"
        role="dialog"
        aria-modal="true"
      >
        <div class="cmdk__search">
          <el-icon class="cmdk__search-icon">
            <Search />
          </el-icon>
          <input
            ref="inputEl"
            v-model="query"
            class="cmdk__input"
            type="text"
            :placeholder="t('cmdk.placeholder')"
            @keydown="onKeydown"
          >
          <kbd class="cmdk__esc">esc</kbd>
        </div>

        <div class="cmdk__list">
          <div
            v-if="showingRecent"
            class="cmdk__section"
          >
            {{ t("cmdk.recent") }}
          </div>
          <button
            v-for="(item, i) in displayItems"
            :key="item.path"
            class="cmdk__item"
            :class="{ 'is-active': i === activeIndex }"
            type="button"
            @mouseenter="activeIndex = i"
            @click="choose(item)"
          >
            <el-icon class="cmdk__item-icon">
              <component :is="item.icon" />
            </el-icon>
            <span class="cmdk__item-label">{{ item.label }}</span>
            <span class="cmdk__item-group">{{ item.group }}</span>
          </button>
          <div
            v-if="!displayItems.length"
            class="cmdk__empty"
          >
            {{ t("cmdk.empty") }}
          </div>
        </div>

        <div class="cmdk__footer">
          <span class="cmdk__hint">
            <kbd>↑</kbd><kbd>↓</kbd> {{ t("cmdk.navigate") }}
          </span>
          <span class="cmdk__hint">
            <kbd>↵</kbd> {{ t("cmdk.select") }}
          </span>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped lang="scss">
@use "@/styles/tokens.scss" as *;

.cmdk {
  position: fixed;
  inset: 0;
  z-index: 200;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding-top: 12vh;
  background: rgba(15, 23, 42, 0.45);
  backdrop-filter: blur(2px);
}

.cmdk__panel {
  width: min(560px, calc(100vw - #{$space-6}));
  background: $color-canvas;
  border: 1px solid $color-hairline;
  border-radius: $radius-lg;
  box-shadow: $shadow-modal;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.cmdk__search {
  display: flex;
  align-items: center;
  gap: $space-3;
  padding: $space-3 $space-4;
  border-bottom: 1px solid $color-hairline-faint;
}

.cmdk__search-icon {
  font-size: 18px;
  color: $color-ink-faint;
  flex-shrink: 0;
}

.cmdk__input {
  flex: 1;
  border: none;
  outline: none;
  background: transparent;
  font-family: $font-family-sans;
  font-size: $font-size-body-lg;
  color: $color-ink-strong;

  &::placeholder {
    color: $color-ink-faint;
  }
}

.cmdk__esc {
  font-family: $font-family-mono;
  font-size: $font-size-caption;
  color: $color-ink-faint;
  background: $color-canvas-soft;
  border: 1px solid $color-hairline;
  border-radius: $radius-xs;
  padding: 1px 6px;
}

.cmdk__list {
  max-height: 52vh;
  overflow-y: auto;
  padding: $space-2;
}

.cmdk__section {
  padding: $space-2 $space-3 $space-1;
  font-size: $font-size-eyebrow;
  font-weight: $font-weight-semibold;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: $color-ink-faint;
}

.cmdk__item {
  display: flex;
  align-items: center;
  gap: $space-3;
  width: 100%;
  padding: $space-2 $space-3;
  border: none;
  border-radius: $radius-md;
  background: transparent;
  color: $color-ink;
  font-size: $font-size-body;
  text-align: left;
  cursor: pointer;

  &.is-active {
    background: $color-brand-primary-soft;
    color: $color-brand-primary;
  }
}

.cmdk__item-icon {
  font-size: 16px;
  flex-shrink: 0;
  opacity: 0.9;
}

.cmdk__item-label {
  flex: 1;
  font-weight: $font-weight-medium;
}

.cmdk__item-group {
  font-size: $font-size-caption;
  color: $color-ink-faint;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.cmdk__empty {
  padding: $space-5;
  text-align: center;
  color: $color-ink-faint;
  font-size: $font-size-body-sm;
}

.cmdk__footer {
  display: flex;
  gap: $space-5;
  padding: $space-2 $space-4;
  border-top: 1px solid $color-hairline-faint;
  background: $color-canvas-soft;
}

.cmdk__hint {
  display: inline-flex;
  align-items: center;
  gap: $space-1;
  font-size: $font-size-caption;
  color: $color-ink-mute;

  kbd {
    font-family: $font-family-mono;
    font-size: 11px;
    color: $color-ink-mute;
    background: $color-canvas;
    border: 1px solid $color-hairline;
    border-radius: $radius-xs;
    padding: 0 4px;
  }
}
</style>
