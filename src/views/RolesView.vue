<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref } from "vue";
import { useRevalidateOnReturn } from "@/composables/useRevalidateOnReturn";
import {
  ElMessage,
  ElMessageBox,
  type FormInstance,
  type FormRules,
} from "element-plus";
import { useAuthStore } from "@/stores/auth";
import type { MenuNode } from "@/types/auth";
import {
  listRoles,
  getRole,
  createRole,
  updateRole,
  deleteRole,
  type RoleVo,
  type RoleListQuery,
  type RoleCreatePayload,
  type RoleUpdatePayload,
} from "@/api/role";
import { useI18n } from "vue-i18n";
import { useEnums } from "@/composables/useEnums";

const auth = useAuthStore();
const can = (p: string) => auth.hasPermission(p);
const { t } = useI18n();
const { statusLabel } = useEnums();

// -------------------------------------------------------------- list state

const loading = ref(false);
const roles = ref<RoleVo[]>([]);
const total = ref(0);

const query = reactive<RoleListQuery>({
  keyword: "",
  status: "",
  page: 1,
  pageSize: 20,
});

async function loadRoles() {
  loading.value = true;
  try {
    const res = await listRoles({
      keyword: query.keyword?.trim() || undefined,
      status: query.status || undefined,
      page: query.page,
      pageSize: query.pageSize,
    });
    roles.value = res.items;
    total.value = res.total;
  } catch (err) {
    ElMessage.error((err as Error).message ?? t("roles.toastLoadFailed"));
  } finally {
    loading.value = false;
  }
}

function resetQuery() {
  query.keyword = "";
  query.status = "";
  query.page = 1;
  loadRoles();
}

function onPageChange(next: number) {
  query.page = next;
  loadRoles();
}

function onPageSizeChange(next: number) {
  query.pageSize = next;
  query.page = 1;
  loadRoles();
}

function fmtDate(iso: string | null): string {
  if (!iso) return "—";
  return iso.replace("T", " ").slice(0, 19);
}

// -------------------------------------------------------------- tag helpers

function statusTagType(s: string): "success" | "info" {
  return s === "active" ? "success" : "info";
}

function scopeTagType(s: string): "success" | "info" | "warning" | "danger" {
  if (s === "all") return "danger";
  if (s === "dept_tree") return "warning";
  if (s === "dept") return "info";
  return "success";
}

function scopeLabel(s: string): string {
  if (s === "all") return t("roles.scopeAll");
  if (s === "dept_tree") return t("roles.scopeDeptTree");
  if (s === "dept") return t("roles.scopeDept");
  return t("roles.scopeSelf");
}

// -------------------------------------------------------------- menu tree

const menuTree = computed<MenuNode[]>(() => auth.menus);
const visibleMenuIds = computed(() => {
  const ids = new Set<string>();
  const visit = (nodes: MenuNode[]) => {
    for (const node of nodes) {
      ids.add(node.id);
      if (node.children?.length) visit(node.children);
    }
  };
  visit(menuTree.value);
  return ids;
});
const treeRef = ref<InstanceType<
  typeof import("element-plus")["ElTree"]
> | null>(null);
const treeProps = { children: "children", label: "title" } as const;

// -------------------------------------------------------------- edit drawer

type DrawerMode = "create" | "edit";

const drawerVisible = ref(false);
const drawerMode = ref<DrawerMode>("create");
const drawerLoading = ref(false);
const formRef = ref<FormInstance | null>(null);
const originalMenuIds = ref<string[]>([]);

interface RoleForm {
  id: string | null;
  code: string;
  name: string;
  dataScope: "all" | "dept_tree" | "dept" | "self";
  status: "active" | "disabled";
  menuIds: string[];
}

const form = reactive<RoleForm>({
  id: null,
  code: "",
  name: "",
  dataScope: "self",
  status: "active",
  menuIds: [],
});

const rules: FormRules = {
  code: [
    { required: true, message: t("roles.valCodeRequired"), trigger: "blur" },
    {
      pattern: /^[A-Za-z0-9_:.-]+$/,
      message: t("roles.valCodePattern"),
      trigger: "blur",
    },
    { max: 64, message: t("roles.valMax64"), trigger: "blur" },
  ],
  name: [
    { required: true, message: t("roles.valNameRequired"), trigger: "blur" },
    { max: 128, message: t("roles.valMax128"), trigger: "blur" },
  ],
};

function resetForm() {
  form.id = null;
  form.code = "";
  form.name = "";
  form.dataScope = "self";
  form.status = "active";
  form.menuIds = [];
  originalMenuIds.value = [];
}

function openCreate() {
  drawerMode.value = "create";
  resetForm();
  drawerVisible.value = true;
  nextTick(() => treeRef.value?.setCheckedKeys([], true));
}

async function openEdit(row: RoleVo) {
  drawerMode.value = "edit";
  drawerVisible.value = true;
  drawerLoading.value = true;
  resetForm();
  try {
    const detail = await getRole(row.id);
    form.id = detail.id;
    form.code = detail.code;
    form.name = detail.name;
    form.dataScope = detail.dataScope;
    form.status = detail.status;
    form.menuIds = detail.menuIds.slice();
    originalMenuIds.value = detail.menuIds.slice();
    nextTick(() => {
      treeRef.value?.setCheckedKeys(form.menuIds, false);
    });
  } catch (err) {
    ElMessage.error((err as Error).message ?? t("roles.toastDetailFailed"));
    drawerVisible.value = false;
  } finally {
    drawerLoading.value = false;
  }
}

async function submitForm() {
  if (!formRef.value) return;
  try {
    await formRef.value.validate();
  } catch {
    return;
  }
  drawerLoading.value = true;
  // Read the full set of checked nodes (incl. parent dirs even when only
  // their children are picked) so the server stores the complete grant set.
  const checked = treeRef.value?.getCheckedKeys(false) as string[] ?? [];
  const halfChecked = (treeRef.value?.getHalfCheckedKeys() as string[]) ?? [];
  const visibleSelection = [...new Set<string>([...checked, ...halfChecked])];
  const retainedHiddenGrants = drawerMode.value === "edit"
    ? originalMenuIds.value.filter((id) => !visibleMenuIds.value.has(id))
    : [];
  const menuIds = [...new Set<string>([...retainedHiddenGrants, ...visibleSelection])];

  try {
    if (drawerMode.value === "create") {
      const payload: RoleCreatePayload = {
        code: form.code,
        name: form.name,
        dataScope: form.dataScope,
        status: form.status,
        menuIds,
      };
      await createRole(payload);
      ElMessage.success(t("roles.toastCreated"));
    } else if (form.id) {
      const payload: RoleUpdatePayload = {
        name: form.name,
        dataScope: form.dataScope,
        status: form.status,
        menuIds,
      };
      await updateRole(form.id, payload);
      ElMessage.success(t("roles.toastUpdated"));
    }
    // Clear the loading mask BEFORE flipping the v-model so el-drawer's
    // close animation isn't held up by the form's v-loading overlay.
    drawerLoading.value = false;
    drawerVisible.value = false;
    loadRoles();
    return;
  } catch (err) {
    ElMessage.error((err as Error).message ?? t("roles.toastSaveFailed"));
  } finally {
    drawerLoading.value = false;
  }
}

// -------------------------------------------------------------- delete

async function confirmDelete(row: RoleVo) {
  try {
    await ElMessageBox.confirm(
      t("roles.deleteConfirm", { code: row.code }),
      t("roles.deleteTitle"),
      { type: "warning", confirmButtonText: t("common.delete"), cancelButtonText: t("common.cancel") }
    );
  } catch {
    return;
  }
  try {
    await deleteRole(row.id);
    ElMessage.success(t("roles.toastDeleted"));
    loadRoles();
  } catch (err) {
    // Surface server-side has-users guard inline.
    ElMessage.error((err as Error).message ?? t("roles.toastDeleteFailed"));
  }
}

onMounted(loadRoles);
useRevalidateOnReturn(loadRoles);
</script>

<template>
  <div class="sr-roles">
    <header class="sr-roles__header">
      <div>
        <h1 class="sr-roles__title">
          {{ t("roles.title") }}
        </h1>
        <p class="sr-roles__hint">
          {{ t("roles.hint", { shown: roles.length, total }) }}
        </p>
      </div>
      <el-button
        v-if="can('system:role:create')"
        type="primary"
        @click="openCreate"
      >
        {{ t("roles.newRole") }}
      </el-button>
    </header>

    <div class="sr-roles__toolbar">
      <el-input
        v-model="query.keyword"
        :placeholder="t('roles.searchPlaceholder')"
        clearable
        :disabled="loading"
        class="sr-roles__search"
        @keyup.enter="loadRoles"
      />
      <el-select
        v-model="query.status"
        :placeholder="t('common.statusAny')"
        clearable
        :disabled="loading"
        class="sr-roles__status-select"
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
      <el-button
        :disabled="loading"
        @click="loadRoles"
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

    <div class="sr-roles__scroll">
      <el-table
        v-loading="loading"
        :data="roles"
        stripe
        class="sr-roles__table"
        :empty-text="t('roles.emptyText')"
      >
        <el-table-column
          prop="code"
          :label="t('roles.colCode')"
          min-width="180"
        />
        <el-table-column
          prop="name"
          :label="t('roles.colName')"
          min-width="220"
        />
        <el-table-column
          prop="dataScope"
          :label="t('roles.colDataScope')"
          width="160"
        >
          <template #default="{ row }">
            <el-tag
              :type="scopeTagType(row.dataScope)"
              disable-transitions
            >
              {{ scopeLabel(row.dataScope) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          prop="status"
          :label="t('common.status')"
          width="110"
        >
          <template #default="{ row }">
            <el-tag
              :type="statusTagType(row.status)"
              disable-transitions
            >
              {{ statusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          :label="t('roles.colMenuGrants')"
          width="130"
          align="right"
          class-name="sr-tabular"
        >
          <template #default="{ row }">
            {{ row.menuIds.length }}
          </template>
        </el-table-column>
        <el-table-column
          prop="createdAt"
          :label="t('common.createdAt')"
          width="180"
          class-name="sr-tabular"
        >
          <template #default="{ row }">
            {{ fmtDate(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column
          :label="t('common.actions')"
          width="200"
          fixed="right"
        >
          <template #default="{ row }">
            <el-button
              link
              type="primary"
              :disabled="!can('system:role:update')"
              @click="openEdit(row)"
            >
              {{ t("common.edit") }}
            </el-button>
            <el-button
              link
              type="danger"
              :disabled="!can('system:role:delete')"
              @click="confirmDelete(row)"
            >
              {{ t("common.delete") }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div class="sr-roles__pager">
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

    <!-- Create / edit drawer ------------------------------------------------ -->
    <el-drawer
      v-model="drawerVisible"
      :title="drawerMode === 'create' ? t('roles.drawerCreate') : t('roles.drawerEdit')"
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
        <el-form-item
          :label="t('roles.colCode')"
          prop="code"
        >
          <el-input
            v-model="form.code"
            :disabled="drawerMode === 'edit'"
            :placeholder="t('roles.codePlaceholder')"
          />
        </el-form-item>
        <el-form-item
          :label="t('roles.colName')"
          prop="name"
        >
          <el-input
            v-model="form.name"
            :placeholder="t('roles.namePlaceholder')"
          />
        </el-form-item>
        <el-form-item :label="t('roles.colDataScope')">
          <el-select
            v-model="form.dataScope"
            class="sr-roles__full"
          >
            <el-option
              :label="t('roles.scopeSelf')"
              value="self"
            />
            <el-option
              :label="t('roles.scopeDept')"
              value="dept"
            />
            <el-option
              :label="t('roles.scopeDeptTree')"
              value="dept_tree"
            />
            <el-option
              :label="t('roles.scopeAll')"
              value="all"
            />
          </el-select>
          <p class="sr-roles__field-hint">
            {{ t("roles.dataScopeHint") }}
          </p>
        </el-form-item>
        <el-form-item :label="t('common.status')">
          <el-select
            v-model="form.status"
            class="sr-roles__full"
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
        <el-form-item :label="t('roles.fieldGrants')">
          <div class="sr-roles__tree-wrap">
            <el-tree
              ref="treeRef"
              :data="menuTree"
              :props="treeProps"
              node-key="id"
              show-checkbox
              default-expand-all
              :check-strictly="false"
            />
          </div>
          <p class="sr-roles__field-hint">
            {{ t("roles.grantsHint") }}
          </p>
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
          {{ drawerMode === 'create' ? t("common.create") : t("common.save") }}
        </el-button>
      </template>
    </el-drawer>
  </div>
</template>

<style lang="scss" scoped>
@use "@/styles/tokens.scss" as *;

.sr-roles {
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
  &__toolbar {
    display: flex;
    gap: $space-3;
    margin-bottom: $space-4;
  }
  &__search { max-width: 340px; }
  &__status-select { width: 160px; }
  &__full { width: 100%; }
  &__field-hint {
    margin: $space-1 0 0;
    font-size: $font-size-caption;
    color: $color-ink-mute;
  }
  &__scroll {
    overflow-x: auto;
    border: 1px solid $color-hairline;
    border-radius: $radius-lg;
  }
  &__table {
    min-width: 1180px;
  }
  &__pager {
    margin-top: $space-4;
    display: flex;
    justify-content: flex-end;
  }
  &__tree-wrap {
    border: 1px solid $color-hairline;
    border-radius: $radius-md;
    padding: $space-2 $space-3;
    max-height: 340px;
    overflow: auto;
    width: 100%;
  }
}
</style>
