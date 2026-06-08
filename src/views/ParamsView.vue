<script setup lang="ts">
import { onMounted, reactive, ref, computed } from "vue";
import { useRevalidateOnReturn } from "@/composables/useRevalidateOnReturn";
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from "element-plus";
import { useAuthStore } from "@/stores/auth";
import {
  listParams,
  createParam,
  updateParam,
  deleteParam,
  type SysParamVo,
  type ParamListQuery,
} from "@/api/param";
import { useI18n } from "vue-i18n";
import { useEnums } from "@/composables/useEnums";

const auth = useAuthStore();
const can = (p: string) => auth.hasPermission(p);
const { t } = useI18n();
const { enumLabel } = useEnums();

const loading = ref(false);
const rows = ref<SysParamVo[]>([]);
const total = ref(0);

const query = reactive<ParamListQuery>({
  keyword: "",
  valueType: "",
  scope: "",
  page: 1,
  pageSize: 20,
});

async function load() {
  loading.value = true;
  try {
    const res = await listParams({
      keyword: query.keyword?.trim() || undefined,
      valueType: query.valueType || undefined,
      scope: query.scope || undefined,
      page: query.page,
      pageSize: query.pageSize,
    });
    rows.value = res.items;
    total.value = res.total;
  } catch (err) {
    ElMessage.error((err as Error).message ?? t("params.toastLoadFailed"));
  } finally {
    loading.value = false;
  }
}

function resetQuery() {
  query.keyword = "";
  query.valueType = "";
  query.scope = "";
  query.page = 1;
  load();
}

function onPageChange(next: number) {
  query.page = next;
  load();
}

function onPageSizeChange(next: number) {
  query.pageSize = next;
  query.page = 1;
  load();
}

function fmtDate(value: string | null): string {
  if (!value) return "—";
  return value.replace("T", " ").slice(0, 19);
}

function valueTypeTagType(t: string): "info" | "success" | "warning" | "primary" {
  if (t === "number") return "success";
  if (t === "boolean") return "warning";
  if (t === "json") return "info";
  return "primary";
}

/**
 * Display string for the value cell. The server already returns "********" for
 * encrypted params, but we render eight bullet characters in the UI to make
 * the redaction visually distinct from any user-typed `********` literal
 * (per system-param spec scenario).
 */
function displayValue(row: SysParamVo): string {
  if (row.encrypted) return "••••••••";
  if (!row.value) return "—";
  return row.value;
}

// -------------------------------------------------------------- form dialog

const dialogVisible = ref(false);
const dialogMode = ref<"create" | "edit">("create");
const formRef = ref<FormInstance>();
const form = reactive({
  id: "",
  key: "",
  value: "",
  valueType: "string",
  scope: "system",
  encrypted: false,
  remark: "",
});

const valuePlaceholder = computed(() => {
  switch (form.valueType) {
    case "number":  return t("params.valuePhNumber");
    case "boolean": return t("params.valuePhBoolean");
    case "json":    return t("params.valuePhJson");
    default:        return t("params.valuePhString");
  }
});

const rules: FormRules = {
  key: [
    { required: true, message: t("params.valKeyRequired"), trigger: "blur" },
    { pattern: /^[A-Za-z0-9_.:-]+$/, message: t("params.valKeyPattern"), trigger: "blur" },
    { max: 128, message: t("params.valKeyMax"), trigger: "blur" },
  ],
  value: [
    { required: true, message: t("params.valValueRequired"), trigger: "blur" },
    { max: 4096, message: t("params.valValueMax"), trigger: "blur" },
  ],
  valueType: [{ required: true, message: t("params.valTypeRequired"), trigger: "change" }],
};

function openCreate() {
  dialogMode.value = "create";
  form.id = "";
  form.key = "";
  form.value = "";
  form.valueType = "string";
  form.scope = "system";
  form.encrypted = false;
  form.remark = "";
  dialogVisible.value = true;
}

function openEdit(row: SysParamVo) {
  dialogMode.value = "edit";
  form.id = row.id;
  form.key = row.key;
  // For encrypted rows the server returns "********". Force the admin to retype
  // the actual value rather than risk persisting the literal string "********"
  // back to the database.
  form.value = row.encrypted ? "" : row.value;
  form.valueType = row.valueType;
  form.scope = row.scope;
  form.encrypted = row.encrypted;
  form.remark = row.remark ?? "";
  dialogVisible.value = true;
}

async function submit() {
  if (!formRef.value) return;
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;
  try {
    if (dialogMode.value === "create") {
      await createParam({
        key: form.key,
        value: form.value,
        valueType: form.valueType,
        scope: form.scope,
        encrypted: form.encrypted,
        remark: form.remark || null,
      });
      ElMessage.success(t("params.toastCreated"));
    } else {
      await updateParam(form.id, {
        value: form.value,
        valueType: form.valueType,
        scope: form.scope,
        encrypted: form.encrypted,
        remark: form.remark || null,
      });
      ElMessage.success(t("params.toastUpdated"));
    }
    dialogVisible.value = false;
    load();
  } catch (err) {
    ElMessage.error((err as Error).message ?? t("params.toastSaveFailed"));
  }
}

async function confirmDelete(row: SysParamVo) {
  try {
    await ElMessageBox.confirm(
      t("params.deleteConfirm", { key: row.key }),
      t("params.deleteTitle"),
      { type: "warning", confirmButtonText: t("common.delete"), cancelButtonText: t("common.cancel") }
    );
  } catch {
    return;
  }
  try {
    await deleteParam(row.id);
    ElMessage.success(t("params.toastDeleted"));
    load();
  } catch (err) {
    ElMessage.error((err as Error).message ?? t("params.toastDeleteFailed"));
  }
}

onMounted(load);
useRevalidateOnReturn(load);
</script>

<template>
  <div class="sr-params">
    <header class="sr-params__header">
      <div>
        <h1 class="sr-params__title">
          {{ t("params.title") }}
        </h1>
        <p class="sr-params__hint">
          {{ t("params.hint", { shown: rows.length, total }) }}
        </p>
      </div>
      <el-button
        v-if="can('system:param:create')"
        type="primary"
        @click="openCreate"
      >
        {{ t("params.newParam") }}
      </el-button>
    </header>

    <div class="sr-params__toolbar">
      <el-input
        v-model="query.keyword"
        :placeholder="t('params.searchPlaceholder')"
        clearable
        :disabled="loading"
        class="sr-params__search"
        @keyup.enter="load"
      />
      <el-select
        v-model="query.valueType"
        :placeholder="t('params.typeAny')"
        clearable
        :disabled="loading"
        class="sr-params__type-select"
      >
        <el-option
          :label="enumLabel('valueType', 'string')"
          value="string"
        />
        <el-option
          :label="enumLabel('valueType', 'number')"
          value="number"
        />
        <el-option
          :label="enumLabel('valueType', 'boolean')"
          value="boolean"
        />
        <el-option
          :label="enumLabel('valueType', 'json')"
          value="json"
        />
      </el-select>
      <el-select
        v-model="query.scope"
        :placeholder="t('params.scopeAny')"
        clearable
        :disabled="loading"
        class="sr-params__scope-select"
      >
        <el-option
          :label="enumLabel('scope', 'system')"
          value="system"
        />
        <el-option
          :label="enumLabel('scope', 'tenant')"
          value="tenant"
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

    <div class="sr-params__scroll">
      <el-table
        v-loading="loading"
        :data="rows"
        show-overflow-tooltip
        stripe
        class="sr-params__table"
        :empty-text="t('params.empty')"
      >
        <el-table-column
          prop="key"
          :label="t('params.colKey')"
          min-width="220"
          class-name="sr-params__key-cell"
        />
        <el-table-column
          :label="t('params.colValue')"
          min-width="280"
        >
          <template #default="{ row }">
            <span
              :class="['sr-params__value', row.encrypted ? 'sr-params__value--redacted' : '']"
            >
              {{ displayValue(row) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column
          prop="valueType"
          :label="t('params.colType')"
          width="110"
        >
          <template #default="{ row }">
            <el-tag
              :type="valueTypeTagType(row.valueType)"
              disable-transitions
            >
              {{ enumLabel('valueType', row.valueType) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          prop="scope"
          :label="t('params.colScope')"
          width="100"
        />
        <el-table-column
          prop="encrypted"
          :label="t('params.colEncrypted')"
          width="110"
        >
          <template #default="{ row }">
            <span
              v-if="row.encrypted"
              class="sr-params__lock"
            >●</span>
            <span
              v-else
              class="sr-params__lock sr-params__lock--off"
            >○</span>
          </template>
        </el-table-column>
        <el-table-column
          prop="remark"
          :label="t('params.colRemark')"
          min-width="200"
        >
          <template #default="{ row }">
            {{ row.remark ?? "—" }}
          </template>
        </el-table-column>
        <el-table-column
          prop="updatedAt"
          :label="t('common.updatedAt')"
          width="180"
          class-name="sr-tabular"
        >
          <template #default="{ row }">
            {{ fmtDate(row.updatedAt) }}
          </template>
        </el-table-column>
        <el-table-column
          :label="t('common.actions')"
          width="180"
          fixed="right"
        >
          <template #default="{ row }">
            <el-button
              link
              type="primary"
              :disabled="!can('system:param:update')"
              @click="openEdit(row)"
            >
              {{ t("common.edit") }}
            </el-button>
            <el-button
              link
              type="danger"
              :disabled="!can('system:param:delete')"
              @click="confirmDelete(row)"
            >
              {{ t("common.delete") }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div class="sr-params__pager">
      <el-pagination
        background
        layout="total, sizes, prev, pager, next, jumper"
        :total="total"
        :page-size="query.pageSize"
        :current-page="query.page"
        :page-sizes="[10, 20, 50, 100]"
        :disabled="loading"
        @current-change="onPageChange"
        @size-change="onPageSizeChange"
      />
    </div>

    <!-- Create / edit dialog ----------------------------------------------- -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogMode === 'create' ? t('params.dialogCreate') : t('params.dialogEdit')"
      width="560px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-position="top"
      >
        <el-form-item
          :label="t('params.fieldKey')"
          prop="key"
        >
          <el-input
            v-model="form.key"
            :disabled="dialogMode === 'edit'"
            :placeholder="t('params.keyPlaceholder')"
          />
        </el-form-item>
        <el-form-item
          :label="t('params.fieldValueType')"
          prop="valueType"
        >
          <el-select
            v-model="form.valueType"
            class="sr-params__full"
          >
            <el-option
              :label="enumLabel('valueType', 'string')"
              value="string"
            />
            <el-option
              :label="enumLabel('valueType', 'number')"
              value="number"
            />
            <el-option
              :label="enumLabel('valueType', 'boolean')"
              value="boolean"
            />
            <el-option
              :label="enumLabel('valueType', 'json')"
              value="json"
            />
          </el-select>
        </el-form-item>
        <el-form-item
          :label="t('params.fieldValue')"
          prop="value"
        >
          <el-input
            v-model="form.value"
            type="textarea"
            :rows="3"
            :placeholder="valuePlaceholder"
            maxlength="4096"
            show-word-limit
          />
        </el-form-item>
        <el-form-item :label="t('params.fieldScope')">
          <el-select
            v-model="form.scope"
            class="sr-params__full"
          >
            <el-option
              :label="t('params.scopeSystem')"
              value="system"
            />
            <el-option
              :label="t('params.scopeTenant')"
              value="tenant"
            />
          </el-select>
        </el-form-item>
        <el-form-item :label="t('params.fieldEncrypted')">
          <el-switch v-model="form.encrypted" />
          <span class="sr-params__hint-inline">
            {{ t("params.encryptedHint") }}
          </span>
        </el-form-item>
        <el-form-item :label="t('params.fieldRemark')">
          <el-input
            v-model="form.remark"
            type="textarea"
            :rows="2"
            maxlength="255"
            show-word-limit
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">
          {{ t("common.cancel") }}
        </el-button>
        <el-button
          type="primary"
          @click="submit"
        >
          {{ dialogMode === 'create' ? t('common.create') : t('common.save') }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style lang="scss" scoped>
@use "@/styles/tokens.scss" as *;

.sr-params {
  padding: $space-5 $space-6;

  &__header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    margin-bottom: $space-5;
  }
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
  &__hint-inline {
    color: $color-ink-mute;
    font-size: $font-size-caption;
    margin-left: $space-3;
  }

  &__toolbar {
    display: flex;
    gap: $space-3;
    margin-bottom: $space-4;
    flex-wrap: wrap;
  }
  &__search { max-width: 340px; min-width: 240px; flex: 1; }
  &__type-select { width: 140px; }
  &__scope-select { width: 140px; }
  &__full { width: 100%; }

  &__scroll {
    overflow-x: auto;
    border: 1px solid $color-hairline;
    border-radius: $radius-lg;
  }

  &__table {
    min-width: 1180px;
  }

  &__key-cell {
    font-family: $font-family-mono;
    font-size: $font-size-body-sm;
    color: $color-ink-strong;
  }

  &__value {
    font-family: $font-family-mono;
    font-size: $font-size-body-sm;
    color: $color-ink;
    word-break: break-all;
    &--redacted {
      letter-spacing: 0.2em;
      color: $color-ink-mute;
    }
  }

  &__lock {
    color: $color-warning-ink;
    font-size: $font-size-body;
    &--off {
      color: $color-ink-disabled;
    }
  }

  &__pager {
    margin-top: $space-4;
    display: flex;
    justify-content: flex-end;
  }
}
</style>
