<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { useRevalidateOnReturn } from "@/composables/useRevalidateOnReturn";
import { ElMessage } from "element-plus";
import { listExceptionLogs, type ExceptionLogQuery, type ExceptionLogVo } from "@/api/audit";
import { useI18n } from "vue-i18n";

const { t } = useI18n();

const loading = ref(false);
const rows = ref<ExceptionLogVo[]>([]);
const total = ref(0);
const expanded = ref<Set<string>>(new Set());

const query = reactive<ExceptionLogQuery>({
  traceId: "",
  exceptionType: "",
  path: "",
  page: 1,
  pageSize: 20,
});

async function load() {
  loading.value = true;
  try {
    const res = await listExceptionLogs({
      traceId: query.traceId?.trim() || undefined,
      exceptionType: query.exceptionType?.trim() || undefined,
      path: query.path?.trim() || undefined,
      page: query.page,
      pageSize: query.pageSize,
    });
    rows.value = res.items;
    total.value = res.total;
  } catch (err) {
    ElMessage.error((err as Error).message ?? t("audit.exceptions.toastLoadFailed"));
  } finally {
    loading.value = false;
  }
}

function resetQuery() {
  query.traceId = "";
  query.exceptionType = "";
  query.path = "";
  query.page = 1;
  load();
}

function onPageChange(next: number) { query.page = next; load(); }
function onPageSizeChange(next: number) { query.pageSize = next; query.page = 1; load(); }

function fmtDate(value: string | null): string {
  if (!value) return "—";
  return value.replace("T", " ").slice(0, 19);
}

function shortType(t: string): string {
  if (!t) return "—";
  const i = t.lastIndexOf(".");
  return i < 0 ? t : t.substring(i + 1);
}

function toggleStack(id: string) {
  if (expanded.value.has(id)) expanded.value.delete(id);
  else expanded.value.add(id);
  // Re-assign to trigger reactivity (Set mutation doesn't notify Vue automatically).
  expanded.value = new Set(expanded.value);
}

onMounted(load);
useRevalidateOnReturn(load);
</script>

<template>
  <div class="sr-audit-exc">
    <header class="sr-audit-exc__header">
      <div>
        <h1 class="sr-audit-exc__title">
          {{ t("audit.exceptions.title") }}
        </h1>
        <p class="sr-audit-exc__hint">
          {{ t("audit.exceptions.hint", { shown: rows.length, total }) }}
        </p>
      </div>
    </header>

    <div class="sr-audit-exc__toolbar">
      <el-input
        v-model="query.traceId"
        :placeholder="t('audit.exceptions.traceIdPlaceholder')"
        clearable
        :disabled="loading"
        class="sr-audit-exc__trace-input"
      />
      <el-input
        v-model="query.exceptionType"
        :placeholder="t('audit.exceptions.typePlaceholder')"
        clearable
        :disabled="loading"
        class="sr-audit-exc__type-input"
      />
      <el-input
        v-model="query.path"
        :placeholder="t('audit.exceptions.pathPlaceholder')"
        clearable
        :disabled="loading"
        class="sr-audit-exc__path-input"
      />
      <el-button
        :disabled="loading"
        @click="load"
      >
        {{ t("common.search") }}
      </el-button>
      <el-button
        :disabled="loading"
        @click="resetQuery"
      >
        {{ t("common.reset") }}
      </el-button>
    </div>

    <div class="sr-audit-exc__scroll">
      <el-table
        v-loading="loading"
        :data="rows"
        show-overflow-tooltip
        stripe
        class="sr-audit-exc__table"
        :empty-text="t('audit.exceptions.empty')"
      >
        <el-table-column
          prop="exceptionType"
          :label="t('audit.exceptions.colType')"
          min-width="200"
        >
          <template #default="{ row }">
            <span class="sr-audit-exc__type-cell">{{ shortType(row.exceptionType) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          prop="message"
          :label="t('audit.exceptions.colMessage')"
          min-width="280"
        >
          <template #default="{ row }">
            <span class="sr-audit-exc__msg">{{ row.message ?? "—" }}</span>
          </template>
        </el-table-column>
        <el-table-column
          prop="path"
          :label="t('audit.exceptions.colPath')"
          min-width="200"
          class-name="sr-mono"
        >
          <template #default="{ row }">
            {{ row.path ?? "—" }}
          </template>
        </el-table-column>
        <el-table-column
          prop="userId"
          :label="t('audit.colUser')"
          width="140"
          class-name="sr-mono"
        >
          <template #default="{ row }">
            {{ row.userId ?? "—" }}
          </template>
        </el-table-column>
        <el-table-column
          prop="createdAt"
          :label="t('audit.colAt')"
          width="180"
          class-name="sr-tabular"
        >
          <template #default="{ row }">
            {{ fmtDate(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column
          prop="traceId"
          :label="t('audit.colTrace')"
          width="140"
          class-name="sr-mono"
        >
          <template #default="{ row }">
            {{ row.traceId ?? "—" }}
          </template>
        </el-table-column>
        <el-table-column
          :label="t('audit.exceptions.colStack')"
          width="100"
        >
          <template #default="{ row }">
            <el-button
              link
              type="primary"
              @click="toggleStack(row.id)"
            >
              {{ expanded.has(row.id) ? t("audit.exceptions.hide") : t("audit.exceptions.show") }}
            </el-button>
          </template>
        </el-table-column>
        <el-table-column type="expand">
          <template #default="{ row }">
            <pre
              v-if="expanded.has(row.id) && row.stackDigest"
              class="sr-audit-exc__stack"
            >{{ row.stackDigest }}</pre>
            <p
              v-else-if="expanded.has(row.id)"
              class="sr-audit-exc__stack-empty"
            >
              {{ t("audit.exceptions.noStack") }}
            </p>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div class="sr-audit-exc__pager">
      <el-pagination
        background
        layout="total, sizes, prev, pager, next, jumper"
        :total="total"
        :page-size="query.pageSize"
        :current-page="query.page"
        :page-sizes="[20, 50, 100, 200]"
        :disabled="loading"
        @current-change="onPageChange"
        @size-change="onPageSizeChange"
      />
    </div>
  </div>
</template>

<style lang="scss" scoped>
@use "@/styles/tokens.scss" as *;

.sr-audit-exc {
  padding: $space-5 $space-6;

  &__header { margin-bottom: $space-5; }
  &__title {
    font-size: $font-size-heading-lg;
    font-weight: $font-weight-semibold;
    letter-spacing: -0.02em;
    color: $color-ink-strong;
    margin: 0;
  }
  &__hint {
    color: $color-ink-mute;
    margin: $space-1 0 0;
    font-size: $font-size-body-sm;
    max-width: $layout-text-measure;
  }

  &__toolbar {
    display: flex;
    gap: $space-3;
    margin-bottom: $space-4;
    flex-wrap: wrap;
  }
  &__trace-input { width: 200px; }
  &__type-input { width: 240px; }
  &__path-input { width: 220px; }

  &__scroll {
    overflow-x: auto;
    border: 1px solid $color-hairline;
    border-radius: $radius-lg;
  }

  &__table {
    min-width: 1300px;
  }

  &__type-cell {
    font-family: $font-family-mono;
    font-size: $font-size-body-sm;
    color: $color-danger-ink;
    font-weight: $font-weight-medium;
  }
  &__msg {
    color: $color-ink;
    word-break: break-word;
  }
  &__stack {
    font-family: $font-family-mono;
    font-size: $font-size-caption;
    color: $color-ink-mute;
    background: $color-canvas-sunken;
    border: 1px solid $color-hairline;
    border-radius: $radius-sm;
    max-height: 320px;
    overflow-y: auto;
    padding: $space-3;
    margin: $space-2 0;
    white-space: pre-wrap;
    word-break: break-all;
  }
  &__stack-empty {
    color: $color-ink-mute;
    font-size: $font-size-body-sm;
    margin: $space-2 0;
  }

  &__pager {
    margin-top: $space-4;
    display: flex;
    justify-content: flex-end;
  }
}

:deep(.sr-mono) {
  font-family: $font-family-mono;
  font-size: $font-size-body-sm;
}
</style>
