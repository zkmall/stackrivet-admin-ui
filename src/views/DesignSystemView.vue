<!--
  DesignSystemView is a STYLE GUIDE / SHOWCASE page.

  The inline `#hex` swatches and `style="background:#XXXXXX"` attributes below are
  INTENTIONAL showcase content — they let a reviewer see the token's literal hex value
  next to the rendered surface. These are NOT design-system violations.

  When auditing token compliance per docs/development-standards.md,
  exclude this file:

    grep -rEn '#[0-9A-Fa-f]{3,8}' src/ \
      --include='*.vue' --include='*.scss' --include='*.ts' \
      | grep -v 'src/styles/tokens.scss' \
      | grep -v 'src/views/DesignSystemView.vue'

  Every functional component (Button / Input / Card / etc.) on this page still
  resolves its colors through Element Plus + element-overrides.scss tokens.
-->
<script setup lang="ts">
import { ref } from "vue";

const buttonRow = ref(false);
const formRef = ref({ name: "", email: "", role: "developer" });
</script>

<template>
  <div class="ds">
    <header class="page-header">
      <p class="sr-text-eyebrow">
        Design System · v0.1
      </p>
      <h1 class="sr-display-md">
        StackRivet visual language
      </h1>
      <p class="page-header__sub sr-text-mute">
        A working canvas for the redesigned Element Plus theme. Brand accent
        <code class="sr-text-mono">#5E63E0</code>, 6px button radius, hairline-first elevation,
        Inter + JetBrains Mono. Every token resolves through
        <code class="sr-text-mono">src/styles/tokens.scss</code>.
      </p>
    </header>

    <!-- COLORS ============================================================= -->
    <section class="ds-section">
      <h2 class="sr-heading-md">
        Brand &amp; surface tokens
      </h2>
      <div class="swatches">
        <div
          class="swatch"
          style="background:#5E63E0; color:#fff;"
        >
          brand-primary<br>#5E63E0
        </div>
        <div
          class="swatch"
          style="background:#7176E8; color:#fff;"
        >
          brand-hover<br>#7176E8
        </div>
        <div
          class="swatch"
          style="background:#4A4FC9; color:#fff;"
        >
          brand-active<br>#4A4FC9
        </div>
        <div
          class="swatch"
          style="background:#EDEDFA; color:#4A4FC9;"
        >
          brand-soft<br>#EDEDFA
        </div>
        <div
          class="swatch"
          style="background:#0F172A; color:#fff;"
        >
          ink<br>#0F172A
        </div>
        <div
          class="swatch"
          style="background:#64748B; color:#fff;"
        >
          ink-mute<br>#64748B
        </div>
        <div
          class="swatch"
          style="background:#E2E8F0; color:#0F172A;"
        >
          hairline<br>#E2E8F0
        </div>
        <div
          class="swatch"
          style="background:#FAFAFA; color:#0F172A; border:1px solid #E2E8F0;"
        >
          canvas-soft<br>#FAFAFA
        </div>
      </div>
    </section>

    <!-- TYPE ================================================================= -->
    <section class="ds-section">
      <h2 class="sr-heading-md">
        Type scale
      </h2>
      <div class="type-stack">
        <div class="type-row">
          <p class="sr-display-md">
            Display md · 28 / 600 / -0.025em
          </p>
          <span class="sr-text-mono sr-text-faint">.sr-display-md</span>
        </div>
        <div class="type-row">
          <p class="sr-heading-lg">
            Heading lg · 22 / 600 / -0.02em
          </p>
          <span class="sr-text-mono sr-text-faint">.sr-heading-lg</span>
        </div>
        <div class="type-row">
          <p class="sr-heading-md">
            Heading md · 18 / 600 / -0.015em
          </p>
          <span class="sr-text-mono sr-text-faint">.sr-heading-md</span>
        </div>
        <div class="type-row">
          <p>Body · 14 / 400. The quick brown fox jumps over the lazy dog.</p>
          <span class="sr-text-mono sr-text-faint">default</span>
        </div>
        <div class="type-row">
          <p class="sr-text-mono">
            Mono · JetBrains Mono · const tax = 12.34;
          </p>
          <span class="sr-text-mono sr-text-faint">.sr-text-mono</span>
        </div>
        <div class="type-row">
          <p class="sr-text-eyebrow">
            Eyebrow · 12 / 600 / uppercase
          </p>
          <span class="sr-text-mono sr-text-faint">.sr-text-eyebrow</span>
        </div>
      </div>
    </section>

    <!-- BUTTONS ============================================================= -->
    <section class="ds-section">
      <h2 class="sr-heading-md">
        Buttons
      </h2>
      <p class="sr-text-mute">
        6px radius, no shadow, hairline borders. Primary uses StackRivet
        brand-primary (NOT Element Plus default blue).
      </p>
      <div class="row-wrap">
        <el-button type="primary">
          Primary
        </el-button>
        <el-button>Default</el-button>
        <el-button text>
          Text
        </el-button>
        <el-button
          type="primary"
          disabled
        >
          Disabled
        </el-button>
        <el-button type="danger">
          Danger
        </el-button>
      </div>
      <div class="row-wrap">
        <el-button
          type="primary"
          size="small"
        >
          Small
        </el-button>
        <el-button type="primary">
          Medium
        </el-button>
        <el-button
          type="primary"
          size="large"
        >
          Large
        </el-button>
      </div>
    </section>

    <!-- TAGS ================================================================ -->
    <section class="ds-section">
      <h2 class="sr-heading-md">
        Tags &amp; status
      </h2>
      <div class="row-wrap">
        <el-tag>default</el-tag>
        <el-tag type="success">
          success
        </el-tag>
        <el-tag type="warning">
          warning
        </el-tag>
        <el-tag type="danger">
          danger
        </el-tag>
      </div>
    </section>

    <!-- INPUTS ============================================================== -->
    <section class="ds-section">
      <h2 class="sr-heading-md">
        Form controls
      </h2>
      <div class="form-grid">
        <el-form label-position="top">
          <el-form-item label="Full name">
            <el-input
              v-model="formRef.name"
              placeholder="Ada Lovelace"
            />
          </el-form-item>
          <el-form-item label="Work email">
            <el-input
              v-model="formRef.email"
              placeholder="ada@example.com"
            />
          </el-form-item>
          <el-form-item label="Role">
            <el-select
              v-model="formRef.role"
              placeholder="Select role"
            >
              <el-option
                label="Developer"
                value="developer"
              />
              <el-option
                label="Reviewer"
                value="reviewer"
              />
              <el-option
                label="Admin"
                value="admin"
              />
            </el-select>
          </el-form-item>
        </el-form>
      </div>
    </section>

    <!-- CARDS / NUMBERS ===================================================== -->
    <section class="ds-section">
      <h2 class="sr-heading-md">
        Numerics &amp; tabular figures
      </h2>
      <p class="sr-text-mute">
        Every numeric column uses <code class="sr-text-mono">font-variant-numeric: tabular-nums</code>
        so digits align column-wise. Compare:
      </p>
      <div class="num-compare">
        <div class="sr-card">
          <p class="sr-text-eyebrow">
            Default figures (proportional)
          </p>
          <ul class="num-list">
            <li>1,283.04</li>
            <li>11.91</li>
            <li>112,300.00</li>
            <li>9.99</li>
          </ul>
        </div>
        <div class="sr-card">
          <p class="sr-text-eyebrow">
            Tabular figures
          </p>
          <ul class="num-list sr-tabular">
            <li>1,283.04</li>
            <li>11.91</li>
            <li>112,300.00</li>
            <li>9.99</li>
          </ul>
        </div>
      </div>
    </section>

    <!-- DIALOG ============================================================== -->
    <section class="ds-section">
      <h2 class="sr-heading-md">
        Modal
      </h2>
      <el-button
        type="primary"
        @click="buttonRow = true"
      >
        Open modal
      </el-button>
      <el-dialog
        v-model="buttonRow"
        title="Confirm action"
        width="420"
      >
        <p>This modal uses the StackRivet shape stack: 12px radius, hairline border, soft modal shadow.</p>
        <template #footer>
          <el-button @click="buttonRow = false">
            Cancel
          </el-button>
          <el-button
            type="primary"
            @click="buttonRow = false"
          >
            Confirm
          </el-button>
        </template>
      </el-dialog>
    </section>
  </div>
</template>

<style scoped lang="scss">
@use "@/styles/tokens.scss" as *;

.ds {
  display: flex;
  flex-direction: column;
  gap: $space-7;
}

.page-header {
  display: flex;
  flex-direction: column;
  gap: $space-2;

  &__sub {
    max-width: $layout-text-measure;
    font-size: $font-size-body-lg;
    line-height: 1.55;
  }

  code {
    background: $color-canvas-sunken;
    padding: 2px 6px;
    border-radius: $radius-sm;
    font-size: 13px;
    color: $color-ink-strong;
  }
}

.ds-section {
  display: flex;
  flex-direction: column;
  gap: $space-4;
  padding-bottom: $space-6;
  border-bottom: 1px solid $color-hairline-faint;

  &:last-child { border-bottom: none; }

  h2 { margin: 0; }

  code {
    background: $color-canvas-sunken;
    padding: 2px 6px;
    border-radius: $radius-sm;
    font-size: 13px;
  }
}

.swatches {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: $space-3;
}

.swatch {
  padding: $space-4;
  border-radius: $radius-md;
  font-size: $font-size-caption;
  font-family: $font-family-mono;
  line-height: 1.4;
  min-height: 64px;
  display: flex;
  align-items: flex-end;
}

.type-stack {
  display: flex;
  flex-direction: column;
  gap: $space-3;
}

.type-row {
  display: flex;
  align-items: baseline;
  gap: $space-5;
  justify-content: space-between;

  p { margin: 0; }
}

.row-wrap {
  display: flex;
  align-items: center;
  gap: $space-3;
  flex-wrap: wrap;
}

.form-grid {
  max-width: 480px;
}

.num-compare {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: $space-4;

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
  }
}

.num-list {
  list-style: none;
  margin: $space-3 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: $space-2;
  font-family: $font-family-sans;
  font-size: $font-size-body;
  color: $color-ink;
}
</style>
