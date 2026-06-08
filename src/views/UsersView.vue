<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref } from "vue";
import { useRevalidateOnReturn } from "@/composables/useRevalidateOnReturn";
import {
  ElMessage,
  type FormInstance,
  type FormRules,
} from "element-plus";
import { useAuthStore } from "@/stores/auth";
import {
  listUsers,
  getUser,
  createUser,
  updateUser,
  type UserListQuery,
  type UserVo,
  type UserCreatePayload,
  type UserUpdatePayload,
} from "@/api/users";
import { listRoles, type RoleVo } from "@/api/role";
import { getDeptTree, type DeptTreeNode } from "@/api/dept";
import { useI18n } from "vue-i18n";
import { useEnums } from "@/composables/useEnums";

const auth = useAuthStore();
const can = (p: string) => auth.hasPermission(p);
const { t } = useI18n();
const { statusLabel } = useEnums();

// -------------------------------------------------------------- list state

const loading = ref(false);
const rows = ref<UserVo[]>([]);
const total = ref(0);
const rolesMap = ref<Map<string, RoleVo>>(new Map());
const rolesLoaded = ref(false);
const deptTree = ref<DeptTreeNode[]>([]);
const deptNameMap = ref<Map<string, string>>(new Map());

const query = reactive<UserListQuery>({
  keyword: "",
  status: "",
  page: 1,
  pageSize: 20,
});

// The role catalog rarely changes and is shared by the table chips + the drawer
// multi-select, so fetch it once per view instead of re-pulling all 200 rows on
// every user-list reload (search / paginate / after create-edit). 200 is the
// server-side cap; the platform won't realistically host > 200 roles.
async function ensureRoles() {
  if (rolesLoaded.value) return;
  if (!can("system:role:list")) {
    rolesLoaded.value = true;
    return;
  }
  try {
    const rolesRes = await listRoles({ pageSize: 200 });
    const m = new Map<string, RoleVo>();
    for (const r of rolesRes.items) m.set(r.id, r);
    rolesMap.value = m;
  } catch {
    /* role catalog is optional context for users with user-list but no role-list grant */
  }
  rolesLoaded.value = true;
}

async function load() {
  loading.value = true;
  try {
    const [usersRes] = await Promise.all([
      listUsers({
        keyword: query.keyword?.trim() || undefined,
        status: query.status || undefined,
        page: query.page,
        pageSize: query.pageSize,
      }),
      ensureRoles(), // fetches the catalog on first call, no-op thereafter
    ]);
    rows.value = usersRes.items;
    total.value = usersRes.total;
  } catch (err) {
    ElMessage.error((err as Error).message ?? t("users.toastLoadFailed"));
  } finally {
    loading.value = false;
  }
}

// The department picker + table column source. Non-fatal: if the tree fails to
// load the user form still works, the dept select just shows no options.
async function loadDeptTree() {
  try {
    deptTree.value = await getDeptTree();
    const m = new Map<string, string>();
    const walk = (nodes: DeptTreeNode[]) => {
      for (const n of nodes) {
        m.set(n.id, n.name);
        if (n.children?.length) walk(n.children);
      }
    };
    walk(deptTree.value);
    deptNameMap.value = m;
  } catch {
    /* dept tree is optional context for the user form */
  }
}

function reset() {
  query.keyword = "";
  query.status = "";
  query.page = 1;
  load();
}

function search() {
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

function statusTagType(s: string): "success" | "info" | "danger" {
  if (s === "active") return "success";
  if (s === "locked") return "danger";
  return "info";
}

function roleCode(id: string): string {
  return rolesMap.value.get(id)?.code ?? id;
}

function deptName(id: string | null): string {
  if (!id) return "—";
  return deptNameMap.value.get(id) ?? id;
}

// ---------------------------------------------------------- create/edit drawer

type DrawerMode = "create" | "edit";
const mode = ref<DrawerMode>("edit");
const drawerVisible = ref(false);
const drawerLoading = ref(false);
const formRef = ref<FormInstance | null>(null);

interface UserForm {
  id: string;
  username: string;
  password: string;
  nickname: string;
  email: string;
  mobile: string;
  deptId: string;
  status: "active" | "disabled" | "locked";
  roleIds: string[];
}

const initialRoleIds = ref<string[]>([]);

const form = reactive<UserForm>({
  id: "",
  username: "",
  password: "",
  nickname: "",
  email: "",
  mobile: "",
  deptId: "",
  status: "active",
  roleIds: [],
});

const drawerTitle = computed(() =>
  mode.value === "create"
    ? t("users.drawerCreateTitle")
    : t("users.drawerEditTitle")
);

// username + password rules only register when their form-items are mounted
// (create mode), so an edit save isn't blocked by the create-only password.
const rules: FormRules = {
  username: [
    { required: true, message: t("users.valUsernameRequired"), trigger: "blur" },
    { min: 3, max: 64, message: t("users.valUsernameLen"), trigger: "blur" },
    { pattern: /^[A-Za-z0-9._-]+$/, message: t("users.valUsernamePattern"), trigger: "blur" },
  ],
  password: [
    { required: true, message: t("users.valPasswordRequired"), trigger: "blur" },
    { min: 6, max: 128, message: t("users.valPasswordMin"), trigger: "blur" },
  ],
  nickname: [
    { required: true, message: t("users.valNicknameRequired"), trigger: "blur" },
    { max: 64, message: t("users.valMax64"), trigger: "blur" },
  ],
  email: [
    { type: "email", message: t("users.valEmailInvalid"), trigger: "blur" },
    { max: 128, message: t("users.valMax128"), trigger: "blur" },
  ],
  mobile: [
    { max: 32, message: t("users.valMax32"), trigger: "blur" },
  ],
};

const roleOptions = computed<RoleVo[]>(() => {
  // Stable order: render in id-asc so the drawer picker doesn't reshuffle.
  return Array.from(rolesMap.value.values()).sort((a, b) =>
    a.id.localeCompare(b.id)
  );
});

function resetForm() {
  form.id = "";
  form.username = "";
  form.password = "";
  form.nickname = "";
  form.email = "";
  form.mobile = "";
  form.deptId = "";
  form.status = "active";
  form.roleIds = [];
  initialRoleIds.value = [];
}

function onCreate() {
  mode.value = "create";
  resetForm();
  drawerVisible.value = true;
  // Clear stale validation state from a prior edit/create session.
  nextTick(() => formRef.value?.clearValidate());
}

async function openEdit(row: UserVo) {
  mode.value = "edit";
  drawerVisible.value = true;
  drawerLoading.value = true;
  try {
    const detail = await getUser(row.id);
    form.id = detail.id;
    form.username = detail.username;
    form.password = "";
    form.nickname = detail.nickname ?? "";
    form.email = detail.email ?? "";
    form.mobile = detail.mobile ?? "";
    form.deptId = detail.deptId ?? "";
    form.status = (detail.status as UserForm["status"]) ?? "active";
    form.roleIds = detail.roleIds.slice();
    initialRoleIds.value = detail.roleIds.slice();
    nextTick(() => formRef.value?.clearValidate());
  } catch (err) {
    ElMessage.error((err as Error).message ?? t("users.toastDetailFailed"));
    drawerVisible.value = false;
  } finally {
    drawerLoading.value = false;
  }
}

function rolesChanged(): boolean {
  const a = [...initialRoleIds.value].sort();
  const b = [...form.roleIds].sort();
  if (a.length !== b.length) return true;
  return a.some((v, i) => v !== b[i]);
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
    if (mode.value === "create") {
      const payload: UserCreatePayload = {
        username: form.username.trim(),
        password: form.password,
        nickname: form.nickname,
        email: form.email || undefined,
        mobile: form.mobile || undefined,
        deptId: form.deptId || undefined,
        status: form.status,
        roleIds: form.roleIds,
      };
      await createUser(payload);
      ElMessage.success(t("users.toastCreated"));
    } else {
      const payload: UserUpdatePayload = {
        nickname: form.nickname,
        email: form.email || undefined,
        mobile: form.mobile || undefined,
        deptId: form.deptId || undefined,
        status: form.status,
      };
      // Only include roleIds when the user actually changed the selection,
      // so a field-only save preserves grants per the triadic-semantics
      // null-means-leave-alone server contract.
      if (rolesChanged()) {
        payload.roleIds = form.roleIds;
      }
      await updateUser(form.id, payload);
      ElMessage.success(t("users.toastUpdated"));
    }
    // Clear the loading mask BEFORE flipping the v-model so el-drawer's
    // close animation isn't held up by the form's v-loading overlay.
    drawerLoading.value = false;
    drawerVisible.value = false;
    load();
    return;
  } catch (err) {
    ElMessage.error((err as Error).message ?? t("users.toastSaveFailed"));
  } finally {
    drawerLoading.value = false;
  }
}

onMounted(() => {
  load();
  loadDeptTree();
});
// Revalidate the user list on return; the dept tree is effectively static so it
// stays a one-time load.
useRevalidateOnReturn(load);
</script>

<template>
  <div class="sr-users">
    <header class="sr-users__header">
      <div>
        <h1 class="sr-users__title">
          {{ t("users.title") }}
        </h1>
        <p class="sr-users__hint">
          {{ t("users.hint", { shown: rows.length, total }) }}
        </p>
      </div>
      <el-button
        v-if="can('system:user:create')"
        type="primary"
        @click="onCreate"
      >
        {{ t("users.newUser") }}
      </el-button>
    </header>

    <div class="sr-users__toolbar">
      <el-input
        v-model="query.keyword"
        :placeholder="t('users.searchPlaceholder')"
        clearable
        :disabled="loading"
        class="sr-users__search"
        @keyup.enter="search"
      />
      <el-select
        v-model="query.status"
        :placeholder="t('common.statusAny')"
        clearable
        :disabled="loading"
        class="sr-users__status-select"
      >
        <el-option
          :label="t('common.statusActive')"
          value="active"
        />
        <el-option
          :label="t('common.statusDisabled')"
          value="disabled"
        />
        <el-option
          :label="t('common.statusLocked')"
          value="locked"
        />
      </el-select>
      <el-button
        :disabled="loading"
        @click="search"
      >
        {{ t("common.search") }}
      </el-button>
      <el-button
        :disabled="loading"
        @click="reset"
      >
        {{ t("common.reset") }}
      </el-button>
    </div>

    <div class="sr-users__scroll">
      <el-table
        v-loading="loading"
        :data="rows"
        stripe
        class="sr-users__table"
        :empty-text="t('users.emptyText')"
      >
        <el-table-column
          prop="username"
          :label="t('users.colUsername')"
          min-width="140"
        />
        <el-table-column
          prop="nickname"
          :label="t('users.colNickname')"
          min-width="160"
        />
        <el-table-column
          prop="email"
          :label="t('users.colEmail')"
          min-width="220"
        >
          <template #default="{ row }">
            {{ row.email ?? "—" }}
          </template>
        </el-table-column>
        <el-table-column
          :label="t('users.colDept')"
          min-width="160"
        >
          <template #default="{ row }">
            {{ deptName(row.deptId) }}
          </template>
        </el-table-column>
        <el-table-column
          :label="t('users.colRoles')"
          min-width="220"
        >
          <template #default="{ row }">
            <span
              v-if="!row.roleIds.length"
              class="sr-users__role-empty"
            >—</span>
            <span
              v-else
              class="sr-users__role-tags"
            >
              <el-tag
                v-for="rid in row.roleIds"
                :key="rid"
                size="small"
                disable-transitions
                class="sr-users__role-tag"
              >
                {{ roleCode(rid) }}
              </el-tag>
            </span>
          </template>
        </el-table-column>
        <el-table-column
          prop="mobile"
          :label="t('users.colMobile')"
          min-width="140"
        >
          <template #default="{ row }">
            {{ row.mobile ?? "—" }}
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
          prop="lastLoginAt"
          :label="t('users.colLastLogin')"
          width="180"
          class-name="sr-tabular"
        >
          <template #default="{ row }">
            {{ fmtDate(row.lastLoginAt) }}
          </template>
        </el-table-column>
        <el-table-column
          :label="t('common.actions')"
          width="120"
          fixed="right"
        >
          <template #default="{ row }">
            <el-button
              link
              type="primary"
              :disabled="!can('system:user:update')"
              @click="openEdit(row)"
            >
              {{ t("common.edit") }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div class="sr-users__pager">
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

    <!-- Create / edit drawer ------------------------------------------- -->
    <el-drawer
      v-model="drawerVisible"
      :title="drawerTitle"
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
          :label="t('users.drawerUsername')"
          prop="username"
        >
          <el-input
            v-model="form.username"
            :disabled="mode === 'edit'"
            :placeholder="t('users.usernamePlaceholder')"
          />
        </el-form-item>
        <el-form-item
          v-if="mode === 'create'"
          :label="t('users.drawerPassword')"
          prop="password"
        >
          <el-input
            v-model="form.password"
            type="password"
            show-password
            autocomplete="new-password"
            :placeholder="t('users.passwordPlaceholder')"
          />
        </el-form-item>
        <el-form-item
          :label="t('users.drawerNickname')"
          prop="nickname"
        >
          <el-input v-model="form.nickname" />
        </el-form-item>
        <el-form-item
          :label="t('users.drawerEmail')"
          prop="email"
        >
          <el-input
            v-model="form.email"
            :placeholder="t('users.emailPlaceholder')"
          />
        </el-form-item>
        <el-form-item
          :label="t('users.drawerMobile')"
          prop="mobile"
        >
          <el-input v-model="form.mobile" />
        </el-form-item>
        <el-form-item :label="t('users.drawerDept')">
          <el-tree-select
            v-model="form.deptId"
            :data="deptTree"
            node-key="id"
            :props="{ label: 'name', children: 'children' }"
            check-strictly
            clearable
            :render-after-expand="false"
            class="sr-users__full"
            :placeholder="t('users.deptPlaceholder')"
          />
        </el-form-item>
        <el-form-item :label="t('common.status')">
          <el-select
            v-model="form.status"
            class="sr-users__full"
          >
            <el-option
              :label="t('common.statusActive')"
              value="active"
            />
            <el-option
              :label="t('common.statusDisabled')"
              value="disabled"
            />
            <el-option
              :label="t('common.statusLocked')"
              value="locked"
            />
          </el-select>
        </el-form-item>
        <el-form-item :label="t('users.fieldRoles')">
          <el-select
            v-model="form.roleIds"
            multiple
            filterable
            class="sr-users__full"
            :placeholder="t('users.rolesPlaceholder')"
          >
            <el-option
              v-for="r in roleOptions"
              :key="r.id"
              :label="r.code + ' · ' + r.name"
              :value="r.id"
            />
          </el-select>
          <p class="sr-users__field-hint">
            {{ t("users.fieldRolesHint") }}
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
          {{ t("common.save") }}
        </el-button>
      </template>
    </el-drawer>
  </div>
</template>

<style lang="scss" scoped>
@use "@/styles/tokens.scss" as *;

.sr-users {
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
    font-size: 13px;
  }
  &__field-hint {
    margin: $space-1 0 0;
    font-size: $font-size-caption;
    color: $color-ink-mute;
  }
  &__full { width: 100%; }

  &__toolbar {
    display: flex;
    gap: $space-3;
    margin-bottom: $space-4;
  }
  &__search { max-width: 340px; }
  &__status-select { width: 160px; }

  &__role-empty { color: $color-ink-faint; }
  &__role-tags {
    display: inline-flex;
    flex-wrap: wrap;
    gap: $space-1;
  }
  &__role-tag {
    font-family: $font-family-mono;
    font-size: $font-size-caption;
  }

  &__scroll {
    overflow-x: auto;
    border: 1px solid $color-hairline;
    border-radius: $radius-lg;
  }

  &__table {
    min-width: 1290px;
  }

  &__pager {
    margin-top: $space-4;
    display: flex;
    justify-content: flex-end;
  }
}
</style>
