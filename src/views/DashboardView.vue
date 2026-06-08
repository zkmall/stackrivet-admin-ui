<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRevalidateOnReturn } from "@/composables/useRevalidateOnReturn";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import { getDashboardOverview, type DashboardOverview } from "@/api/dashboard";

const { t } = useI18n();
const auth = useAuthStore();
const router = useRouter();

const overview = ref<DashboardOverview | null>(null);
const loading = ref(true);
const error = ref<string | null>(null);

interface Kpi {
  labelKey: string;
  value: number;
}

const kpis = computed<Kpi[]>(() => {
  const o = overview.value;
  return [
    { labelKey: "dashboard.kpiActiveUsers", value: o?.users ?? 0 },
    { labelKey: "dashboard.kpiModulesGenerated", value: o?.generatedModules ?? 0 },
    { labelKey: "dashboard.kpiAssetsStored", value: o?.assets ?? 0 },
    { labelKey: "dashboard.kpiAsyncTasks", value: o?.tasks ?? 0 },
  ];
});

const recent = computed(() => overview.value?.recentGenerations ?? []);

type TagType = "primary" | "info" | "success" | "warning" | "danger";
function tagType(status: string): TagType {
  if (status === "generated" || status === "success") return "success";
  if (status === "imported") return "info";
  if (status === "running") return "warning";
  if (status === "failed") return "danger";
  return "info";
}

function fmt(n: number): string {
  return n.toLocaleString();
}

function fmtWhen(iso: string | null): string {
  if (!iso) return "—";
  return iso.replace("T", " ").slice(0, 16);
}

async function load() {
  loading.value = true;
  error.value = null;
  try {
    overview.value = await getDashboardOverview();
  } catch (e) {
    error.value = (e as Error).message ?? t("common.loadFailed");
  } finally {
    loading.value = false;
  }
}

onMounted(load);
useRevalidateOnReturn(load);
</script>

<template>
  <div class="dashboard">
    <header class="page-header">
      <!-- Page location is shown once, by the topbar breadcrumb. The page body
           leads with the H1 so we don't repeat "Workspace · Dashboard" here. -->
      <h1 class="sr-display-md">
        {{ t("dashboard.welcome", { name: auth.user?.username ?? "admin" }) }}
      </h1>
      <p class="page-header__sub sr-text-mute">
        {{ t("dashboard.subtitle") }}
      </p>
    </header>

    <el-alert
      v-if="error"
      :title="error"
      type="error"
      show-icon
      :closable="false"
    />

    <section
      v-loading="loading"
      class="kpi-grid"
    >
      <article
        v-for="kpi in kpis"
        :key="kpi.labelKey"
        class="kpi-card"
      >
        <p class="kpi-card__label sr-text-eyebrow">
          {{ t(kpi.labelKey) }}
        </p>
        <p class="kpi-card__value sr-tabular">
          {{ fmt(kpi.value) }}
        </p>
      </article>
    </section>

    <section class="recent">
      <header class="recent__header">
        <h2 class="sr-heading-md">
          {{ t("dashboard.recentGenerations") }}
        </h2>
        <el-button
          type="primary"
          @click="router.push('/generator')"
        >
          {{ t("dashboard.newModule") }}
        </el-button>
      </header>

      <el-table
        v-loading="loading"
        :data="recent"
        stripe
      >
        <el-table-column
          prop="id"
          :label="t('dashboard.colRunId')"
          width="280"
        >
          <template #default="{ row }">
            <span class="sr-text-mono sr-text-mute">{{ row.id }}</span>
          </template>
        </el-table-column>
        <el-table-column
          prop="module"
          :label="t('dashboard.colModule')"
        >
          <template #default="{ row }">
            {{ row.module ?? row.className ?? "—" }}
          </template>
        </el-table-column>
        <el-table-column
          prop="author"
          :label="t('dashboard.colBy')"
          width="140"
        >
          <template #default="{ row }">
            {{ row.author ?? "—" }}
          </template>
        </el-table-column>
        <el-table-column
          prop="updatedAt"
          :label="t('dashboard.colWhen')"
          width="180"
        >
          <template #default="{ row }">
            {{ fmtWhen(row.updatedAt) }}
          </template>
        </el-table-column>
        <el-table-column
          prop="status"
          :label="t('common.status')"
          width="150"
        >
          <template #default="{ row }">
            <el-tag
              :type="tagType(row.status)"
              disable-transitions
            >
              {{ row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <template #empty>
          {{ t("common.empty") }}
        </template>
      </el-table>
    </section>
  </div>
</template>

<style scoped lang="scss">
@use "@/styles/tokens.scss" as *;

.dashboard {
  display: flex;
  flex-direction: column;
  gap: $space-6;
}

.page-header {
  display: flex;
  flex-direction: column;
  gap: $space-2;

  &__sub {
    max-width: $layout-text-measure;
    font-size: $font-size-body-lg;
    line-height: 1.5;
  }
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: $space-4;

  @media (max-width: 1024px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.kpi-card {
  background: $color-canvas;
  border: 1px solid $color-hairline;
  border-radius: $radius-lg;
  padding: $space-5;
  display: flex;
  flex-direction: column;
  gap: $space-2;
  min-height: 96px;

  &__label { margin: 0; }

  &__value {
    margin: 0;
    font-size: $font-size-display-md;
    font-weight: $font-weight-semibold;
    letter-spacing: -0.025em;
    color: $color-ink-strong;
    line-height: 1.1;
  }
}

.recent {
  background: $color-canvas;
  border: 1px solid $color-hairline;
  border-radius: $radius-lg;
  overflow: hidden;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: $space-4 $space-5;
    border-bottom: 1px solid $color-hairline-faint;

    h2 { margin: 0; }
  }
}
</style>
