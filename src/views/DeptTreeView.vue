<script setup lang="ts">
import { onMounted, reactive, ref, computed } from "vue";
import { useRevalidateOnReturn } from "@/composables/useRevalidateOnReturn";
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from "element-plus";
import { useAuthStore } from "@/stores/auth";
import {
  getDeptTree,
  createDept,
  updateDept,
  deleteDept,
  type DeptTreeNode,
} from "@/api/dept";
import { useI18n } from "vue-i18n";

const auth = useAuthStore();
const can = (p: string) => auth.hasPermission(p);
const { t } = useI18n();

const loading = ref(false);
const treeRaw = ref<DeptTreeNode[]>([]);
const selected = ref<DeptTreeNode | null>(null);
const expandedKeys = ref<string[]>([]);

async function load() {
  loading.value = true;
  try {
    treeRaw.value = await getDeptTree();
    // auto-expand root level on first load
    if (expandedKeys.value.length === 0) {
      expandedKeys.value = treeRaw.value.map((n) => n.id);
    }
  } catch (err) {
    ElMessage.error((err as Error).message ?? t("dept.toastLoadFailed"));
  } finally {
    loading.value = false;
  }
}

function onNodeClick(node: DeptTreeNode) {
  selected.value = node;
  mode.value = "edit";
  form.id = node.id;
  form.parentId = node.parentId ?? "";
  form.name = node.name;
  form.code = node.code ?? "";
  form.sortOrder = node.sortOrder;
  form.status = node.status;
}

const treeProps = { children: "children", label: "name" };

// -------------------------------------------------------------- form

const mode = ref<"create" | "edit" | "idle">("idle");
const formRef = ref<FormInstance>();
const form = reactive({
  id: "",
  parentId: "",
  name: "",
  code: "",
  sortOrder: 0,
  status: "active",
});
const rules: FormRules = {
  name: [
    { required: true, message: t("dept.valNameRequired"), trigger: "blur" },
    { max: 128, message: t("dept.valNameMax"), trigger: "blur" },
  ],
  code: [
    {
      pattern: /^[A-Za-z0-9_:.-]*$/,
      message: t("dept.valCodePattern"),
      trigger: "blur",
    },
    { max: 64, message: t("dept.valCodeMax"), trigger: "blur" },
  ],
};

const formTitle = computed(() => {
  if (mode.value === "create") return form.parentId ? t("dept.formTitleNewChild", { parent: parentName(form.parentId) }) : t("dept.formTitleNewRoot");
  if (mode.value === "edit") return t("dept.formTitleEdit", { name: selected.value?.name ?? "" });
  return t("dept.formTitleIdle");
});

function parentName(id: string): string {
  // Flatten the tree for label lookup. Cheap because the tree is small.
  const find = (nodes: DeptTreeNode[]): string | null => {
    for (const n of nodes) {
      if (n.id === id) return n.name;
      const sub = find(n.children);
      if (sub) return sub;
    }
    return null;
  };
  return find(treeRaw.value) ?? id;
}

function openCreateRoot() {
  mode.value = "create";
  selected.value = null;
  resetForm();
}

function openCreateChild() {
  if (!selected.value) {
    ElMessage.warning(t("dept.selectParentFirst"));
    return;
  }
  const parent = selected.value;
  mode.value = "create";
  resetForm();
  form.parentId = parent.id;
}

function resetForm() {
  form.id = "";
  form.parentId = "";
  form.name = "";
  form.code = "";
  form.sortOrder = 0;
  form.status = "active";
}

async function submit() {
  if (!formRef.value) return;
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;
  try {
    if (mode.value === "create") {
      await createDept({
        parentId: form.parentId || null,
        name: form.name,
        code: form.code || null,
        sortOrder: form.sortOrder,
        status: form.status,
      });
      ElMessage.success(t("dept.toastCreated"));
    } else {
      await updateDept(form.id, {
        parentId: form.parentId,
        name: form.name,
        code: form.code || null,
        sortOrder: form.sortOrder,
        status: form.status,
      });
      ElMessage.success(t("dept.toastUpdated"));
    }
    selected.value = null;
    mode.value = "idle";
    resetForm();
    load();
  } catch (err) {
    ElMessage.error((err as Error).message ?? t("dept.toastSaveFailed"));
  }
}

async function confirmDelete() {
  if (!selected.value) return;
  const node = selected.value;
  try {
    await ElMessageBox.confirm(
      t("dept.deleteConfirm", { name: node.name }),
      t("dept.deleteTitle"),
      { type: "warning", confirmButtonText: t("common.delete"), cancelButtonText: t("common.cancel") }
    );
  } catch {
    return;
  }
  try {
    await deleteDept(node.id);
    ElMessage.success(t("dept.toastDeleted"));
    selected.value = null;
    mode.value = "idle";
    resetForm();
    load();
  } catch (err) {
    ElMessage.error((err as Error).message ?? t("dept.toastDeleteFailed"));
  }
}

onMounted(load);
useRevalidateOnReturn(load);
</script>

<template>
  <div class="sr-dept">
    <header class="sr-dept__header">
      <div>
        <h1 class="sr-dept__title">
          {{ t("dept.title") }}
        </h1>
        <p class="sr-dept__hint">
          {{ t("dept.hint") }}
        </p>
      </div>
      <el-button
        v-if="can('system:dept:create')"
        type="primary"
        @click="openCreateRoot"
      >
        {{ t("dept.newRoot") }}
      </el-button>
    </header>

    <div class="sr-dept__layout">
      <aside
        v-loading="loading"
        class="sr-dept__tree-panel"
      >
        <el-tree
          :data="treeRaw"
          :props="treeProps"
          :default-expanded-keys="expandedKeys"
          node-key="id"
          highlight-current
          @node-click="onNodeClick"
        >
          <template #default="{ data }">
            <span class="sr-dept__node">
              <span class="sr-dept__node-name">{{ data.name }}</span>
              <span
                v-if="data.code"
                class="sr-dept__node-code"
              >{{ data.code }}</span>
              <el-tag
                v-if="data.status === 'disabled'"
                size="small"
                type="info"
                disable-transitions
              >
                {{ t("common.statusDisabled") }}
              </el-tag>
            </span>
          </template>
        </el-tree>
      </aside>

      <section class="sr-dept__form-panel">
        <h2 class="sr-dept__form-title">
          {{ formTitle }}
        </h2>
        <el-form
          v-if="mode !== 'idle'"
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
        >
          <el-form-item
            :label="t('dept.fieldName')"
            prop="name"
          >
            <el-input v-model="form.name" />
          </el-form-item>
          <el-form-item
            :label="t('dept.fieldCode')"
            prop="code"
          >
            <el-input
              v-model="form.code"
              :placeholder="t('dept.codePlaceholder')"
            />
          </el-form-item>
          <el-form-item :label="t('dept.fieldSortOrder')">
            <el-input-number
              v-model="form.sortOrder"
              :min="0"
              :step="10"
            />
          </el-form-item>
          <el-form-item :label="t('common.status')">
            <el-select
              v-model="form.status"
              class="sr-dept__full"
            >
              <el-option
                :label="t('common.statusActive')"
                value="active"
              />
              <el-option
                :label="t('common.statusDisabled')"
                value="disabled"
              />
            </el-select>
          </el-form-item>
          <el-form-item
            v-if="mode === 'edit'"
            :label="t('dept.fieldParentId')"
          >
            <el-input
              v-model="form.parentId"
              :placeholder="t('dept.parentIdPlaceholder')"
            />
            <span class="sr-dept__hint-inline">
              {{ t("dept.parentCycleHint") }}
            </span>
          </el-form-item>

          <div class="sr-dept__actions">
            <el-button
              v-if="mode === 'edit' && can('system:dept:create')"
              @click="openCreateChild"
            >
              {{ t("dept.addChild") }}
            </el-button>
            <el-button
              v-if="mode === 'edit' && can('system:dept:delete')"
              type="danger"
              plain
              @click="confirmDelete"
            >
              {{ t("common.delete") }}
            </el-button>
            <el-button
              type="primary"
              :disabled="(mode === 'create' && !can('system:dept:create')) ||
                (mode === 'edit' && !can('system:dept:update'))"
              @click="submit"
            >
              {{ mode === 'create' ? t('common.create') : t('common.save') }}
            </el-button>
          </div>
        </el-form>
      </section>
    </div>
  </div>
</template>

<style lang="scss" scoped>
@use "@/styles/tokens.scss" as *;

.sr-dept {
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
    display: block;
    margin-top: $space-1;
  }

  &__layout {
    display: grid;
    grid-template-columns: minmax(280px, 360px) 1fr;
    gap: $space-5;
  }

  &__tree-panel {
    border: 1px solid $color-hairline;
    border-radius: $radius-lg;
    padding: $space-3;
    min-height: 480px;
    background: $color-canvas;
  }

  &__form-panel {
    border: 1px solid $color-hairline;
    border-radius: $radius-lg;
    padding: $space-5;
    background: $color-canvas;
  }
  &__form-title {
    font-size: $font-size-heading-md;
    font-weight: $font-weight-semibold;
    color: $color-ink-strong;
    margin: 0 0 $space-4;
  }
  &__full { width: 100%; }
  &__actions {
    display: flex;
    justify-content: flex-end;
    gap: $space-2;
    margin-top: $space-4;
  }

  &__node {
    display: inline-flex;
    align-items: center;
    gap: $space-2;
  }
  &__node-name { color: $color-ink-strong; }
  &__node-code {
    font-family: $font-family-mono;
    font-size: $font-size-caption;
    color: $color-ink-mute;
  }
}
</style>
