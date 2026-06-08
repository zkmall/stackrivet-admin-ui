<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { useRevalidateOnReturn } from "@/composables/useRevalidateOnReturn";
import { ElMessage } from "element-plus";
import { useAuthStore } from "@/stores/auth";
import {
  applyGen,
  getGenTable,
  importTable,
  listDatabaseTables,
  listGenTables,
  previewGen,
  updateGenTable,
  type DatabaseTableVo,
  type GenColumnVo,
  type GenPreviewVo,
  type GenTableVo,
} from "@/api/generator";
import { useI18n } from "vue-i18n";
import { useEnums } from "@/composables/useEnums";

const auth = useAuthStore();
const can = (p: string) => auth.hasPermission(p);
const { t } = useI18n();
const { enumLabel } = useEnums();

// --- imported tables ---
const loading = ref(false);
const tables = ref<GenTableVo[]>([]);
const total = ref(0);
const query = reactive<{ page: number; pageSize: number }>({ page: 1, pageSize: 20 });

async function loadTables() {
  loading.value = true;
  try {
    const res = await listGenTables({ ...query });
    tables.value = res.items;
    total.value = res.total;
  } finally {
    loading.value = false;
  }
}

// --- import dialog ---
const importVisible = ref(false);
const importLoading = ref(false);
const dbTables = ref<DatabaseTableVo[]>([]);
const importForm = reactive<{ tableName: string; stripPrefix: string; author: string }>({
  tableName: "",
  stripPrefix: "",
  author: "",
});

async function openImport() {
  importForm.tableName = "";
  importForm.stripPrefix = "";
  importForm.author = "";
  importVisible.value = true;
  importLoading.value = true;
  try {
    const res = await listDatabaseTables({ page: 1, pageSize: 200 });
    dbTables.value = res.items;
  } finally {
    importLoading.value = false;
  }
}

async function doImport() {
  if (!importForm.tableName) {
    ElMessage.warning(t("generator.selectTableWarn"));
    return;
  }
  await importTable({
    tableName: importForm.tableName,
    stripPrefix: importForm.stripPrefix || undefined,
    author: importForm.author || undefined,
  });
  ElMessage.success(t("generator.imported", { name: importForm.tableName }));
  importVisible.value = false;
  await loadTables();
}

// --- configure drawer ---
const configVisible = ref(false);
const current = ref<GenTableVo | null>(null);
const columns = ref<GenColumnVo[]>([]);
const queryTypes = ["eq", "like", "between", "in"];
const controlTypes = [
  "input",
  "textarea",
  "number",
  "switch",
  "date",
  "datetime",
  "select",
  "asset",
];

async function openConfig(row: GenTableVo) {
  const detail = await getGenTable(row.id);
  current.value = detail;
  columns.value = detail.columns.map((c) => ({ ...c }));
  configVisible.value = true;
}

async function saveConfig() {
  if (!current.value) return;
  await updateGenTable(current.value.id, {
    columns: columns.value.map((c) => ({
      columnName: c.columnName,
      fieldLabel: c.fieldLabel,
      listVisible: c.listVisible,
      formVisible: c.formVisible,
      queryEnabled: c.queryEnabled,
      queryType: c.queryType,
      controlType: c.controlType,
      sortOrder: c.sortOrder,
    })),
  });
  ElMessage.success(t("generator.configSaved"));
  configVisible.value = false;
  await loadTables();
}

// --- preview / apply drawer ---
const previewVisible = ref(false);
const previewLoading = ref(false);
const previewFiles = ref<GenPreviewVo[]>([]);
const previewTableId = ref<string | null>(null);

async function openPreview(row: GenTableVo) {
  previewTableId.value = row.id;
  previewVisible.value = true;
  previewLoading.value = true;
  try {
    previewFiles.value = await previewGen(row.id);
  } finally {
    previewLoading.value = false;
  }
}

const skipCount = computed(() => previewFiles.value.filter((f) => f.status === "SKIP").length);

function statusTag(status: string): "success" | "warning" | "info" {
  if (status === "CREATE") return "success";
  if (status === "SKIP") return "warning";
  return "info";
}

async function doApply(overwrite: boolean) {
  if (!previewTableId.value) return;
  const res = await applyGen(previewTableId.value, overwrite);
  ElMessage.success(t("generator.applied", { applied: res.applied, skipped: res.skipped }));
  previewFiles.value = res.files;
  await loadTables();
}

function statusTagType(s: string): "success" | "info" | "warning" | "danger" {
  if (s === "generated") return "success";
  if (s === "disabled") return "info";
  return "warning";
}

function genStatusLabel(s: string): string {
  if (s === "generated") return t("generator.statusGenerated");
  if (s === "disabled") return t("common.statusDisabled");
  if (s === "imported") return t("generator.statusImported");
  if (s === "pending") return t("generator.statusPending");
  return s;
}

onMounted(loadTables);
useRevalidateOnReturn(loadTables);
</script>

<template>
  <div class="sr-generator">
    <header class="sr-generator__header">
      <div>
        <h1 class="sr-generator__title">
          {{ t("generator.title") }}
        </h1>
        <p class="sr-generator__hint">
          {{ t("generator.hint") }}
        </p>
      </div>
      <el-button
        v-if="can('generator:table:import')"
        type="primary"
        @click="openImport"
      >
        {{ t("generator.importTable") }}
      </el-button>
    </header>

    <div class="sr-generator__scroll">
      <el-table
        v-loading="loading"
        :data="tables"
        border
        stripe
        class="sr-generator__table"
      >
        <el-table-column
          prop="tableName"
          :label="t('generator.colTable')"
          min-width="160"
        />
        <el-table-column
          prop="className"
          :label="t('generator.colClass')"
          min-width="140"
        />
        <el-table-column
          prop="moduleName"
          :label="t('generator.colModule')"
          min-width="120"
        />
        <el-table-column
          :label="t('common.status')"
          width="120"
        >
          <template #default="{ row }">
            <el-tag
              :type="statusTagType(row.status)"
              disable-transitions
            >
              {{ genStatusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          :label="t('common.actions')"
          width="260"
          fixed="right"
        >
          <template #default="{ row }">
            <el-button
              v-if="can('generator:table:config')"
              size="small"
              @click="openConfig(row)"
            >
              {{ t("generator.configure") }}
            </el-button>
            <el-button
              v-if="can('generator:table:preview')"
              size="small"
              type="primary"
              plain
              @click="openPreview(row)"
            >
              {{ t("generator.preview") }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-pagination
      class="sr-generator__pager"
      :current-page="query.page"
      :page-size="query.pageSize"
      :total="total"
      layout="prev, pager, next, total"
      @current-change="
        (p: number) => {
          query.page = p;
          loadTables();
        }
      "
    />

    <!-- Import dialog -->
    <el-dialog
      v-model="importVisible"
      :title="t('generator.importDialogTitle')"
      width="640px"
    >
      <el-form label-position="top">
        <el-form-item :label="t('generator.fieldTable')">
          <el-select
            v-model="importForm.tableName"
            v-loading="importLoading"
            filterable
            :placeholder="t('generator.selectTablePlaceholder')"
            class="sr-generator__full"
          >
            <el-option
              v-for="table in dbTables"
              :key="table.tableName"
              :label="table.tableComment ? table.tableName + ' — ' + table.tableComment : table.tableName"
              :value="table.tableName"
            />
          </el-select>
        </el-form-item>
        <el-form-item :label="t('generator.fieldStripPrefix')">
          <el-input
            v-model="importForm.stripPrefix"
            :placeholder="t('generator.stripPrefixPlaceholder')"
          />
        </el-form-item>
        <el-form-item :label="t('generator.fieldAuthor')">
          <el-input v-model="importForm.author" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="importVisible = false">
          {{ t("common.cancel") }}
        </el-button>
        <el-button
          type="primary"
          @click="doImport"
        >
          {{ t("generator.importBtn") }}
        </el-button>
      </template>
    </el-dialog>

    <!-- Configure drawer -->
    <el-drawer
      v-model="configVisible"
      :title="current ? t('generator.configureTitle', { name: current.className }) : t('generator.configureTitleDefault')"
      size="720px"
    >
      <el-table
        :data="columns"
        border
        size="small"
      >
        <el-table-column
          prop="columnName"
          :label="t('generator.colColumn')"
          width="150"
        />
        <el-table-column
          prop="javaType"
          :label="t('generator.colJava')"
          width="110"
        />
        <el-table-column
          :label="t('generator.colLabel')"
          min-width="140"
        >
          <template #default="{ row }">
            <el-input
              v-model="row.fieldLabel"
              size="small"
            />
          </template>
        </el-table-column>
        <el-table-column
          :label="t('generator.colList')"
          width="64"
        >
          <template #default="{ row }">
            <el-switch v-model="row.listVisible" />
          </template>
        </el-table-column>
        <el-table-column
          :label="t('generator.colForm')"
          width="64"
        >
          <template #default="{ row }">
            <el-switch v-model="row.formVisible" />
          </template>
        </el-table-column>
        <el-table-column
          :label="t('generator.colQuery')"
          width="64"
        >
          <template #default="{ row }">
            <el-switch v-model="row.queryEnabled" />
          </template>
        </el-table-column>
        <el-table-column
          :label="t('generator.colQueryType')"
          width="120"
        >
          <template #default="{ row }">
            <el-select
              v-model="row.queryType"
              size="small"
            >
              <el-option
                v-for="q in queryTypes"
                :key="q"
                :label="enumLabel('queryType', q)"
                :value="q"
              />
            </el-select>
          </template>
        </el-table-column>
        <el-table-column
          :label="t('generator.colControl')"
          width="130"
        >
          <template #default="{ row }">
            <el-select
              v-model="row.controlType"
              size="small"
            >
              <el-option
                v-for="ct in controlTypes"
                :key="ct"
                :label="enumLabel('controlType', ct)"
                :value="ct"
              />
            </el-select>
          </template>
        </el-table-column>
      </el-table>
      <template #footer>
        <el-button @click="configVisible = false">
          {{ t("common.cancel") }}
        </el-button>
        <el-button
          type="primary"
          @click="saveConfig"
        >
          {{ t("common.save") }}
        </el-button>
      </template>
    </el-drawer>

    <!-- Preview / apply drawer -->
    <el-drawer
      v-model="previewVisible"
      :title="t('generator.previewTitle')"
      size="640px"
    >
      <el-table
        v-loading="previewLoading"
        :data="previewFiles"
        border
        size="small"
      >
        <el-table-column
          prop="path"
          :label="t('generator.colFile')"
          min-width="320"
          show-overflow-tooltip
        />
        <el-table-column
          prop="fileType"
          :label="t('generator.colType')"
          width="100"
        />
        <el-table-column
          :label="t('common.status')"
          width="110"
        >
          <template #default="{ row }">
            <el-tag
              :type="statusTag(row.status)"
              disable-transitions
            >
              {{ enumLabel('genFile', row.status) }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
      <p
        v-if="skipCount > 0"
        class="sr-generator__skip-hint"
      >
        {{ t("generator.skipHint", { n: skipCount }) }}
      </p>
      <template #footer>
        <el-button @click="previewVisible = false">
          {{ t("generator.close") }}
        </el-button>
        <el-button
          v-if="can('generator:table:apply')"
          type="primary"
          @click="doApply(false)"
        >
          {{ t("generator.apply") }}
        </el-button>
        <el-button
          v-if="can('generator:table:apply') && skipCount > 0"
          type="danger"
          plain
          @click="doApply(true)"
        >
          {{ t("generator.applyOverwrite") }}
        </el-button>
      </template>
    </el-drawer>
  </div>
</template>

<style lang="scss" scoped>
@use "@/styles/tokens.scss" as *;

.sr-generator {
  padding: $space-5 $space-6;

  &__header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    margin-bottom: $space-5;
  }

  &__title {
    font-size: 22px;
    font-weight: 600;
    letter-spacing: -0.02em;
    color: $color-ink-strong;
    margin: 0;
  }

  &__hint {
    color: $color-ink-mute;
    margin: $space-1 0 0;
    font-size: 13px;
  }

  &__scroll {
    overflow-x: auto;
  }

  &__table {
    min-width: 800px;
  }

  &__pager {
    margin-top: $space-4;
    justify-content: flex-end;
  }

  &__full {
    width: 100%;
  }

  &__skip-hint {
    margin: $space-3 0 0;
    color: $color-warning;
    font-size: 13px;
  }
}
</style>
