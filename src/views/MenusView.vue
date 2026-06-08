<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { useRevalidateOnReturn } from "@/composables/useRevalidateOnReturn";
import {
  ElMessage,
  ElMessageBox,
  type FormInstance,
  type FormRules,
} from "element-plus";
import { useAuthStore } from "@/stores/auth";
import {
  getMenuTree,
  createMenu,
  updateMenu,
  deleteMenu,
  type MenuTreeNodeVo,
  type MenuCreatePayload,
  type MenuUpdatePayload,
} from "@/api/menu";
import { useI18n } from "vue-i18n";
import { useEnums } from "@/composables/useEnums";

const auth = useAuthStore();
const can = (p: string) => auth.hasPermission(p);
const { t } = useI18n();
const { enumLabel } = useEnums();

// -------------------------------------------------------------- tree state

const loading = ref(false);
const tree = ref<MenuTreeNodeVo[]>([]);
const treeProps = { children: "children", label: "title" } as const;

async function loadTree() {
  loading.value = true;
  try {
    tree.value = await getMenuTree();
  } catch (err) {
    ElMessage.error((err as Error).message ?? t("menus.toastLoadFailed"));
  } finally {
    loading.value = false;
  }
}

// Flatten the tree once per render so the parent cascader can present a
// flat option list keyed by id with " · " path crumbs.
interface FlatOption {
  id: string;
  pathLabel: string;
  depth: number;
}

const flatOptions = computed<FlatOption[]>(() => {
  const out: FlatOption[] = [];
  const visit = (nodes: MenuTreeNodeVo[], crumbs: string[]) => {
    for (const n of nodes) {
      const next = [...crumbs, n.title];
      out.push({ id: n.id, pathLabel: next.join(" · "), depth: crumbs.length });
      if (n.children?.length) visit(n.children, next);
    }
  };
  visit(tree.value, []);
  return out;
});

// -------------------------------------------------------------- drawer state

type DrawerMode = "create" | "edit";

const drawerVisible = ref(false);
const drawerMode = ref<DrawerMode>("create");
const drawerLoading = ref(false);
const formRef = ref<FormInstance | null>(null);

interface MenuForm {
  id: string | null;
  parentId: string;
  type: "dir" | "menu" | "button" | "api";
  title: string;
  path: string;
  component: string;
  permission: string;
  icon: string;
  sortOrder: number;
  visible: boolean;
  status: "active" | "disabled";
}

const form = reactive<MenuForm>({
  id: null,
  parentId: "",
  type: "menu",
  title: "",
  path: "",
  component: "",
  permission: "",
  icon: "",
  sortOrder: 0,
  visible: true,
  status: "active",
});

const rules: FormRules = {
  type: [{ required: true, message: t("menus.valTypeRequired"), trigger: "change" }],
  title: [
    { required: true, message: t("menus.valTitleRequired"), trigger: "blur" },
    { max: 128, message: t("menus.valMax128"), trigger: "blur" },
  ],
  permission: [
    {
      pattern: /^[A-Za-z0-9_:.-]*$/,
      message: t("menus.valPermPattern"),
      trigger: "blur",
    },
    { max: 128, message: t("menus.valMax128"), trigger: "blur" },
  ],
  sortOrder: [
    { type: "integer", min: 0, message: t("menus.valSortMin"), trigger: "blur" },
  ],
};

function resetForm() {
  form.id = null;
  form.parentId = "";
  form.type = "menu";
  form.title = "";
  form.path = "";
  form.component = "";
  form.permission = "";
  form.icon = "";
  form.sortOrder = 0;
  form.visible = true;
  form.status = "active";
}

function openCreate(parentId: string | null = null) {
  drawerMode.value = "create";
  resetForm();
  if (parentId) form.parentId = parentId;
  drawerVisible.value = true;
}

function openEdit(row: MenuTreeNodeVo) {
  drawerMode.value = "edit";
  resetForm();
  form.id = row.id;
  form.parentId = row.parentId ?? "";
  form.type = row.type;
  form.title = row.title;
  form.path = row.path ?? "";
  form.component = row.component ?? "";
  form.permission = row.permission ?? "";
  form.icon = row.icon ?? "";
  form.sortOrder = row.sortOrder ?? 0;
  form.visible = row.visible;
  form.status = row.status;
  drawerVisible.value = true;
}

async function submitForm() {
  if (!formRef.value) return;
  try {
    await formRef.value.validate();
  } catch {
    return;
  }
  drawerLoading.value = true;
  try {
    if (drawerMode.value === "create") {
      const payload: MenuCreatePayload = {
        parentId: form.parentId || null,
        type: form.type,
        title: form.title,
        path: form.path || null,
        component: form.component || null,
        permission: form.permission || null,
        icon: form.icon || null,
        sortOrder: form.sortOrder,
        visible: form.visible,
        status: form.status,
      };
      await createMenu(payload);
      ElMessage.success(t("menus.toastCreated"));
    } else if (form.id) {
      // For update we always send parentId (empty = "move to root", id = re-parent).
      const payload: MenuUpdatePayload = {
        parentId: form.parentId || "",
        type: form.type,
        title: form.title,
        path: form.path || null,
        component: form.component || null,
        permission: form.permission || null,
        icon: form.icon || null,
        sortOrder: form.sortOrder,
        visible: form.visible,
        status: form.status,
      };
      await updateMenu(form.id, payload);
      ElMessage.success(t("menus.toastUpdated"));
    }
    drawerVisible.value = false;
    loadTree();
  } catch (err) {
    ElMessage.error((err as Error).message ?? t("menus.toastSaveFailed"));
  } finally {
    drawerLoading.value = false;
  }
}

async function confirmDelete(row: MenuTreeNodeVo) {
  try {
    await ElMessageBox.confirm(
      t("menus.deleteConfirm", { title: row.title }),
      t("menus.deleteTitle"),
      { type: "warning", confirmButtonText: t("common.delete"), cancelButtonText: t("common.cancel") }
    );
  } catch {
    return;
  }
  try {
    await deleteMenu(row.id);
    ElMessage.success(t("menus.toastDeleted"));
    loadTree();
  } catch (err) {
    ElMessage.error((err as Error).message ?? t("menus.toastDeleteFailed"));
  }
}

function typeTagType(t: string): "primary" | "info" | "warning" | "success" | "danger" {
  if (t === "dir") return "info";
  if (t === "menu") return "primary";
  if (t === "button") return "warning";
  return "danger"; // api
}

onMounted(loadTree);
useRevalidateOnReturn(loadTree);
</script>

<template>
  <div class="sr-menus">
    <header class="sr-menus__header">
      <div>
        <h1 class="sr-menus__title">
          {{ t("menus.title") }}
        </h1>
        <p class="sr-menus__hint">
          {{ t("menus.hint", { count: flatOptions.length }) }}
        </p>
      </div>
      <el-button
        v-if="can('system:menu:create')"
        type="primary"
        @click="openCreate(null)"
      >
        {{ t("menus.newMenu") }}
      </el-button>
    </header>

    <div
      v-loading="loading"
      class="sr-menus__tree-card"
    >
      <el-tree
        :data="tree"
        :props="treeProps"
        node-key="id"
        default-expand-all
        :expand-on-click-node="false"
      >
        <template #default="{ data }">
          <div class="sr-menus__row">
            <div class="sr-menus__row-left">
              <el-tag
                :type="typeTagType(data.type)"
                size="small"
                disable-transitions
                class="sr-menus__type"
              >
                {{ enumLabel('menuType', data.type) }}
              </el-tag>
              <span class="sr-menus__row-title">{{ data.title }}</span>
              <code
                v-if="data.permission"
                class="sr-menus__perm"
              >{{ data.permission }}</code>
              <span
                v-if="data.path"
                class="sr-menus__path"
              >{{ data.path }}</span>
              <el-tag
                v-if="!data.visible"
                size="small"
                type="info"
                disable-transitions
              >
                {{ t("menus.tagHidden") }}
              </el-tag>
              <el-tag
                v-if="data.status === 'disabled'"
                size="small"
                type="info"
                disable-transitions
              >
                {{ t("common.statusDisabled") }}
              </el-tag>
            </div>
            <div class="sr-menus__row-actions">
              <el-button
                link
                type="primary"
                :disabled="!can('system:menu:create')"
                @click="openCreate(data.id)"
              >
                {{ t("menus.addChild") }}
              </el-button>
              <el-button
                link
                type="primary"
                :disabled="!can('system:menu:update')"
                @click="openEdit(data)"
              >
                {{ t("common.edit") }}
              </el-button>
              <el-button
                link
                type="danger"
                :disabled="!can('system:menu:delete')"
                @click="confirmDelete(data)"
              >
                {{ t("common.delete") }}
              </el-button>
            </div>
          </div>
        </template>
      </el-tree>
    </div>

    <!-- Create / edit drawer ----------------------------------------------- -->
    <el-drawer
      v-model="drawerVisible"
      :title="drawerMode === 'create' ? t('menus.drawerCreate') : t('menus.drawerEdit')"
      direction="rtl"
      size="640px"
      :destroy-on-close="true"
    >
      <el-form
        ref="formRef"
        v-loading="drawerLoading"
        :model="form"
        :rules="rules"
        label-position="top"
      >
        <el-form-item :label="t('menus.fieldParent')">
          <el-select
            v-model="form.parentId"
            class="sr-menus__full"
            clearable
            :placeholder="t('menus.parentPlaceholder')"
            filterable
          >
            <el-option
              v-for="opt in flatOptions"
              :key="opt.id"
              :label="opt.pathLabel"
              :value="opt.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item
          :label="t('menus.fieldType')"
          prop="type"
        >
          <el-radio-group v-model="form.type">
            <el-radio value="dir">
              {{ enumLabel('menuType', 'dir') }}
            </el-radio>
            <el-radio value="menu">
              {{ enumLabel('menuType', 'menu') }}
            </el-radio>
            <el-radio value="button">
              {{ enumLabel('menuType', 'button') }}
            </el-radio>
            <el-radio value="api">
              {{ enumLabel('menuType', 'api') }}
            </el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item
          :label="t('menus.fieldTitle')"
          prop="title"
        >
          <el-input
            v-model="form.title"
            :placeholder="t('menus.titlePlaceholder')"
          />
        </el-form-item>
        <el-form-item :label="t('menus.fieldPath')">
          <el-input
            v-model="form.path"
            :placeholder="t('menus.pathPlaceholder')"
          />
        </el-form-item>
        <el-form-item :label="t('menus.fieldComponent')">
          <el-input
            v-model="form.component"
            :placeholder="t('menus.componentPlaceholder')"
          />
        </el-form-item>
        <el-form-item
          :label="t('menus.fieldPermission')"
          prop="permission"
        >
          <el-input
            v-model="form.permission"
            :placeholder="t('menus.permissionPlaceholder')"
          />
        </el-form-item>
        <el-form-item :label="t('menus.fieldIcon')">
          <el-input
            v-model="form.icon"
            :placeholder="t('menus.iconPlaceholder')"
          />
        </el-form-item>
        <el-form-item
          :label="t('menus.fieldSortOrder')"
          prop="sortOrder"
        >
          <el-input-number
            v-model="form.sortOrder"
            :min="0"
            :step="1"
            class="sr-menus__full"
          />
        </el-form-item>
        <el-form-item :label="t('menus.fieldVisible')">
          <el-switch v-model="form.visible" />
        </el-form-item>
        <el-form-item :label="t('common.status')">
          <el-select
            v-model="form.status"
            class="sr-menus__full"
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
      </el-form>
      <template #footer>
        <el-button @click="drawerVisible = false">
          {{ t("common.cancel") }}
        </el-button>
        <el-button
          type="primary"
          :loading="drawerLoading"
          @click="submitForm"
        >
          {{ drawerMode === 'create' ? t('common.create') : t('common.save') }}
        </el-button>
      </template>
    </el-drawer>
  </div>
</template>

<style lang="scss" scoped>
@use "@/styles/tokens.scss" as *;

.sr-menus {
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
  }
  &__full { width: 100%; }
  &__tree-card {
    border: 1px solid $color-hairline;
    border-radius: $radius-lg;
    padding: $space-3;
    background: $color-canvas;
  }
  &__row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: $space-3;
    width: 100%;
    padding-right: $space-2;
  }
  &__row-left {
    display: flex;
    align-items: center;
    gap: $space-2;
  }
  &__row-title {
    font-weight: $font-weight-medium;
    color: $color-ink;
  }
  &__type { text-transform: uppercase; letter-spacing: 0.04em; }
  &__perm {
    font-family: $font-family-mono;
    font-size: $font-size-caption;
    color: $color-ink-mute;
    padding: 0 $space-1;
    border: 1px solid $color-hairline-faint;
    border-radius: $radius-xs;
  }
  &__path {
    font-family: $font-family-mono;
    font-size: $font-size-caption;
    color: $color-ink-faint;
  }
  &__row-actions {
    display: flex;
    align-items: center;
    gap: $space-2;
  }
}
</style>
