<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { useRevalidateOnReturn } from "@/composables/useRevalidateOnReturn";
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from "element-plus";
import { useAuthStore } from "@/stores/auth";
import {
  listPosts,
  createPost,
  updatePost,
  deletePost,
  type PostVo,
  type PostListQuery,
} from "@/api/post";
import { useI18n } from "vue-i18n";

const auth = useAuthStore();
const can = (p: string) => auth.hasPermission(p);
const { t } = useI18n();

const loading = ref(false);
const rows = ref<PostVo[]>([]);
const total = ref(0);

const query = reactive<PostListQuery>({
  keyword: "",
  status: "",
  page: 1,
  pageSize: 20,
});

async function load() {
  loading.value = true;
  try {
    const res = await listPosts({
      keyword: query.keyword?.trim() || undefined,
      status: query.status || undefined,
      page: query.page,
      pageSize: query.pageSize,
    });
    rows.value = res.items;
    total.value = res.total;
  } catch (err) {
    ElMessage.error((err as Error).message ?? t("posts.toastLoadFailed"));
  } finally {
    loading.value = false;
  }
}

function resetQuery() {
  query.keyword = "";
  query.status = "";
  query.page = 1;
  load();
}

function onPageChange(next: number) { query.page = next; load(); }
function onPageSizeChange(next: number) { query.pageSize = next; query.page = 1; load(); }

function fmtDate(value: string | null): string {
  if (!value) return "—";
  return value.replace("T", " ").slice(0, 19);
}

function statusTagType(s: string): "success" | "info" {
  return s === "active" ? "success" : "info";
}

// -------------------------------------------------------------- dialog

const dialogVisible = ref(false);
const dialogMode = ref<"create" | "edit">("create");
const formRef = ref<FormInstance>();
const form = reactive({
  id: "",
  code: "",
  name: "",
  sortOrder: 0,
  status: "active",
});
const rules: FormRules = {
  code: [
    { required: true, message: t("posts.valCodeRequired"), trigger: "blur" },
    {
      pattern: /^[A-Za-z0-9_:.-]+$/,
      message: t("posts.valCodePattern"),
      trigger: "blur",
    },
    { max: 64, message: t("posts.valCodeMax"), trigger: "blur" },
  ],
  name: [
    { required: true, message: t("posts.valNameRequired"), trigger: "blur" },
    { max: 128, message: t("posts.valNameMax"), trigger: "blur" },
  ],
};

function openCreate() {
  dialogMode.value = "create";
  form.id = "";
  form.code = "";
  form.name = "";
  form.sortOrder = 0;
  form.status = "active";
  dialogVisible.value = true;
}

function openEdit(row: PostVo) {
  dialogMode.value = "edit";
  form.id = row.id;
  form.code = row.code;
  form.name = row.name;
  form.sortOrder = row.sortOrder;
  form.status = row.status;
  dialogVisible.value = true;
}

async function submit() {
  if (!formRef.value) return;
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;
  try {
    if (dialogMode.value === "create") {
      await createPost({
        code: form.code,
        name: form.name,
        sortOrder: form.sortOrder,
        status: form.status,
      });
      ElMessage.success(t("posts.toastCreated"));
    } else {
      await updatePost(form.id, {
        name: form.name,
        sortOrder: form.sortOrder,
        status: form.status,
      });
      ElMessage.success(t("posts.toastUpdated"));
    }
    dialogVisible.value = false;
    load();
  } catch (err) {
    ElMessage.error((err as Error).message ?? t("posts.toastSaveFailed"));
  }
}

async function confirmDelete(row: PostVo) {
  try {
    await ElMessageBox.confirm(
      t("posts.deleteConfirm", { name: row.name, code: row.code }),
      t("posts.deleteTitle"),
      { type: "warning", confirmButtonText: t("common.delete"), cancelButtonText: t("common.cancel") }
    );
  } catch {
    return;
  }
  try {
    await deletePost(row.id);
    ElMessage.success(t("posts.toastDeleted"));
    load();
  } catch (err) {
    ElMessage.error((err as Error).message ?? t("posts.toastDeleteFailed"));
  }
}

onMounted(load);
useRevalidateOnReturn(load);
</script>

<template>
  <div class="sr-posts">
    <header class="sr-posts__header">
      <div>
        <h1 class="sr-posts__title">
          {{ t("posts.title") }}
        </h1>
        <p class="sr-posts__hint">
          {{ t("posts.hint", { shown: rows.length, total }) }}
        </p>
      </div>
      <el-button
        v-if="can('system:post:create')"
        type="primary"
        @click="openCreate"
      >
        {{ t("posts.newPost") }}
      </el-button>
    </header>

    <div class="sr-posts__toolbar">
      <el-input
        v-model="query.keyword"
        :placeholder="t('posts.searchPlaceholder')"
        clearable
        :disabled="loading"
        class="sr-posts__search"
        @keyup.enter="load"
      />
      <el-select
        v-model="query.status"
        :placeholder="t('common.statusAny')"
        clearable
        :disabled="loading"
        class="sr-posts__status-select"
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

    <div class="sr-posts__scroll">
      <el-table
        v-loading="loading"
        :data="rows"
        show-overflow-tooltip
        stripe
        class="sr-posts__table"
        :empty-text="t('posts.empty')"
      >
        <el-table-column
          prop="code"
          :label="t('posts.colCode')"
          min-width="160"
          class-name="sr-mono"
        />
        <el-table-column
          prop="name"
          :label="t('posts.colName')"
          min-width="200"
        />
        <el-table-column
          prop="sortOrder"
          :label="t('posts.colSort')"
          width="100"
          class-name="sr-tabular"
        />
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
              {{ row.status === 'active' ? t('common.statusActive') : t('common.statusDisabled') }}
            </el-tag>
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
          width="180"
          fixed="right"
        >
          <template #default="{ row }">
            <el-button
              link
              type="primary"
              :disabled="!can('system:post:update')"
              @click="openEdit(row)"
            >
              {{ t("common.edit") }}
            </el-button>
            <el-button
              link
              type="danger"
              :disabled="!can('system:post:delete')"
              @click="confirmDelete(row)"
            >
              {{ t("common.delete") }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div class="sr-posts__pager">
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

    <el-dialog
      v-model="dialogVisible"
      :title="dialogMode === 'create' ? t('posts.dialogCreate') : t('posts.dialogEdit')"
      width="480px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-position="top"
      >
        <el-form-item
          :label="t('posts.fieldCode')"
          prop="code"
        >
          <el-input
            v-model="form.code"
            :disabled="dialogMode === 'edit'"
            :placeholder="t('posts.codePlaceholder')"
          />
        </el-form-item>
        <el-form-item
          :label="t('posts.fieldName')"
          prop="name"
        >
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item :label="t('posts.fieldSortOrder')">
          <el-input-number
            v-model="form.sortOrder"
            :min="0"
            :step="10"
          />
        </el-form-item>
        <el-form-item :label="t('common.status')">
          <el-select
            v-model="form.status"
            class="sr-posts__full"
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

.sr-posts {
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
    flex-wrap: wrap;
  }
  &__search { max-width: 340px; min-width: 240px; flex: 1; }
  &__status-select { width: 160px; }
  &__full { width: 100%; }

  &__scroll {
    overflow-x: auto;
    border: 1px solid $color-hairline;
    border-radius: $radius-lg;
  }

  &__table {
    min-width: 930px;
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
