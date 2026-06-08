<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { useRevalidateOnReturn } from "@/composables/useRevalidateOnReturn";
import { ElMessage } from "element-plus";
import { listOperationLogs, type OperationLogQuery, type OperationLogVo } from "@/api/audit";
import { useI18n } from "vue-i18n";

const { t } = useI18n();

const loading = ref(false);
const rows = ref<OperationLogVo[]>([]);
const total = ref(0);

const query = reactive<OperationLogQuery>({
  keyword: "",
  userId: "",
  operationType: "",
  success: undefined,
  page: 1,
  pageSize: 20,
});

async function load() {
  loading.value = true;
  try {
    const res = await listOperationLogs({
      keyword: query.keyword?.trim() || undefined,
      userId: query.userId?.trim() || undefined,
      operationType: query.operationType || undefined,
      success: query.success,
      page: query.page,
      pageSize: query.pageSize,
    });
    rows.value = res.items;
    total.value = res.total;
  } catch (err) {
    ElMessage.error((err as Error).message ?? t("audit.ops.toastLoadFailed"));
  } finally {
    loading.value = false;
  }
}

function resetQuery() {
  query.keyword = "";
  query.userId = "";
  query.operationType = "";
  query.success = undefined;
  query.page = 1;
  load();
}

function onPageChange(next: number) { query.page = next; load(); }
function onPageSizeChange(next: number) { query.pageSize = next; query.page = 1; load(); }

function fmtDate(value: string | null): string {
  if (!value) return "—";
  return value.replace("T", " ").slice(0, 19);
}

function methodTag(m: string): "success" | "warning" | "danger" | "info" {
  if (m === "GET") return "info";
  if (m === "POST") return "success";
  if (m === "PUT" || m === "PATCH") return "warning";
  if (m === "DELETE") return "danger";
  return "info";
}

onMounted(load);
useRevalidateOnReturn(load);
</script>

<template>
  <div class="sr-audit-ops">
    <header class="sr-audit-ops__header">
      <div>
        <h1 class="sr-audit-ops__title">
          {{ t("audit.ops.title") }}
        </h1>
        <p class="sr-audit-ops__hint">
          {{ t("audit.ops.hint", { shown: rows.length, total }) }}
        </p>
      </div>
    </header>

    <div class="sr-audit-ops__toolbar">
      <el-input
        v-model="query.keyword"
        :placeholder="t('audit.ops.searchPlaceholder')"
        clearable
        :disabled="loading"
        class="sr-audit-ops__search"
        @keyup.enter="load"
      />
      <el-input
        v-model="query.userId"
        :placeholder="t('audit.ops.userIdPlaceholder')"
        clearable
        :disabled="loading"
        class="sr-audit-ops__userid-input"
      />
      <el-select
        v-model="query.operationType"
        :placeholder="t('audit.ops.typeAny')"
        clearable
        :disabled="loading"
        class="sr-audit-ops__type-select"
      >
        <el-option
          label="read"
          value="read"
        />
        <el-option
          label="create"
          value="create"
        />
        <el-option
          label="update"
          value="update"
        />
        <el-option
          label="delete"
          value="delete"
        />
      </el-select>
      <el-select
        v-model="query.success"
        :placeholder="t('audit.ops.successAny')"
        clearable
        :disabled="loading"
        class="sr-audit-ops__success-select"
      >
        <el-option
          :label="t('audit.success')"
          :value="true"
        />
        <el-option
          :label="t('audit.failure')"
          :value="false"
        />
      </el-select>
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

    <div class="sr-audit-ops__scroll">
      <el-table
        v-loading="loading"
        :data="rows"
        show-overflow-tooltip
        stripe
        class="sr-audit-ops__table"
        :empty-text="t('audit.ops.empty')"
      >
        <el-table-column
          prop="method"
          :label="t('audit.ops.colMethod')"
          min-width="90"
        >
          <template #default="{ row }">
            <el-tag
              :type="methodTag(row.method)"
              disable-transitions
            >
              {{ row.method }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          prop="path"
          :label="t('audit.ops.colPath')"
          min-width="240"
          class-name="sr-mono"
        />
        <el-table-column
          prop="operation"
          :label="t('audit.ops.colOperation')"
          min-width="200"
        />
        <el-table-column
          prop="username"
          :label="t('audit.colUser')"
          min-width="140"
        >
          <template #default="{ row }">
            {{ row.username ?? "—" }}
          </template>
        </el-table-column>
        <el-table-column
          prop="ip"
          :label="t('audit.colIp')"
          min-width="140"
          class-name="sr-tabular"
        >
          <template #default="{ row }">
            {{ row.ip ?? "—" }}
          </template>
        </el-table-column>
        <el-table-column
          prop="success"
          :label="t('audit.ops.colStatus')"
          min-width="90"
        >
          <template #default="{ row }">
            <el-tag
              :type="row.success ? 'success' : 'danger'"
              disable-transitions
            >
              {{ row.success ? t("audit.ops.ok") : t("audit.ops.fail") }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          prop="durationMs"
          :label="t('audit.ops.colMs')"
          min-width="80"
          class-name="sr-tabular"
        />
        <el-table-column
          prop="createdAt"
          :label="t('audit.colAt')"
          min-width="180"
          class-name="sr-tabular"
        >
          <template #default="{ row }">
            {{ fmtDate(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column
          prop="traceId"
          :label="t('audit.colTrace')"
          min-width="170"
          class-name="sr-mono"
        >
          <template #default="{ row }">
            {{ row.traceId ?? "—" }}
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div class="sr-audit-ops__pager">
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

.sr-audit-ops {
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
  &__search { max-width: 280px; min-width: 220px; flex: 1; }
  &__userid-input { width: 140px; }
  &__type-select { width: 130px; }
  &__success-select { width: 140px; }

  // Scroll wrapper: the grid keeps a natural min-width and scrolls horizontally
  // inside this box when the viewport is narrow; when it's wide enough, fit=true
  // stretches the columns to fill (no empty gap on the right).
  &__scroll {
    overflow-x: auto;
    border: 1px solid $color-hairline;
    border-radius: $radius-lg;
  }

  &__table {
    min-width: 1330px;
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
