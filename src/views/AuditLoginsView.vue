<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { useRevalidateOnReturn } from "@/composables/useRevalidateOnReturn";
import { ElMessage } from "element-plus";
import { listLoginLogs, type LoginLogQuery, type LoginLogVo } from "@/api/audit";
import { useI18n } from "vue-i18n";

const { t } = useI18n();

const loading = ref(false);
const rows = ref<LoginLogVo[]>([]);
const total = ref(0);

const query = reactive<LoginLogQuery>({
  username: "",
  success: undefined,
  page: 1,
  pageSize: 20,
});

async function load() {
  loading.value = true;
  try {
    const res = await listLoginLogs({
      username: query.username?.trim() || undefined,
      success: query.success,
      page: query.page,
      pageSize: query.pageSize,
    });
    rows.value = res.items;
    total.value = res.total;
  } catch (err) {
    ElMessage.error((err as Error).message ?? t("audit.logins.toastLoadFailed"));
  } finally {
    loading.value = false;
  }
}

function resetQuery() {
  query.username = "";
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

/** Returns a CSS class for the row · spec scenario "failure row visually distinct". */
function rowClass({ row }: { row: LoginLogVo }): string {
  return row.success ? "" : "sr-audit-logins__row--failed";
}

onMounted(load);
useRevalidateOnReturn(load);
</script>

<template>
  <div class="sr-audit-logins">
    <header class="sr-audit-logins__header">
      <div>
        <h1 class="sr-audit-logins__title">
          {{ t("audit.logins.title") }}
        </h1>
        <p class="sr-audit-logins__hint">
          {{ t("audit.logins.hint", { shown: rows.length, total }) }}
        </p>
      </div>
    </header>

    <div class="sr-audit-logins__toolbar">
      <el-input
        v-model="query.username"
        :placeholder="t('audit.logins.usernamePlaceholder')"
        clearable
        :disabled="loading"
        class="sr-audit-logins__search"
        @keyup.enter="load"
      />
      <el-select
        v-model="query.success"
        :placeholder="t('audit.logins.outcomeAny')"
        clearable
        :disabled="loading"
        class="sr-audit-logins__success-select"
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

    <div class="sr-audit-logins__scroll">
      <el-table
        v-loading="loading"
        :data="rows"
        show-overflow-tooltip
        :row-class-name="rowClass"
        stripe
        class="sr-audit-logins__table"
        :empty-text="t('audit.logins.empty')"
      >
        <el-table-column
          prop="username"
          :label="t('audit.logins.colUsername')"
          min-width="160"
          class-name="sr-mono"
        />
        <el-table-column
          prop="success"
          :label="t('audit.logins.colOutcome')"
          width="110"
        >
          <template #default="{ row }">
            <el-tag
              :type="row.success ? 'success' : 'danger'"
              disable-transitions
            >
              {{ row.success ? t("audit.success") : t("audit.failure") }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          prop="failureReason"
          :label="t('audit.logins.colFailureReason')"
          min-width="200"
        >
          <template #default="{ row }">
            {{ row.failureReason ?? "—" }}
          </template>
        </el-table-column>
        <el-table-column
          prop="ip"
          :label="t('audit.colIp')"
          width="140"
          class-name="sr-tabular"
        >
          <template #default="{ row }">
            {{ row.ip ?? "—" }}
          </template>
        </el-table-column>
        <el-table-column
          prop="userId"
          :label="t('audit.colUserId')"
          width="160"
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
      </el-table>
    </div>

    <div class="sr-audit-logins__pager">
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

.sr-audit-logins {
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
  &__search { max-width: 320px; min-width: 240px; flex: 1; }
  &__success-select { width: 160px; }

  // Full-width fluid: fills the content area on wide screens (el-table fit=true
  // stretches the columns — no empty band on the right) and scrolls horizontally
  // inside this bordered box when the viewport is narrower than min-width (the
  // page itself never gets a horizontal scrollbar).
  &__scroll {
    overflow-x: auto;
    border: 1px solid $color-hairline;
    border-radius: $radius-lg;
  }

  &__table {
    min-width: 1150px;
  }

  &__pager {
    margin-top: $space-4;
    display: flex;
    justify-content: flex-end;
  }

  // spec scenario: failed-login rows visually distinct via semantic-token tint
  :deep(.sr-audit-logins__row--failed) {
    background-color: $color-danger-soft;
    td {
      border-left: 3px solid $color-danger;
    }
  }
}

:deep(.sr-mono) {
  font-family: $font-family-mono;
  font-size: $font-size-body-sm;
}
</style>
