<script setup lang="ts">
import { ref } from "vue";
import { type FormInstance } from "element-plus";
import { useDicts } from "./useDicts";

// Template refs are a component concern; useDicts validates them on submit.
const typeFormRef = ref<FormInstance>();
const itemFormRef = ref<FormInstance>();

const {
  can,
  t,
  loading,
  types,
  total,
  query,
  loadTypes,
  resetQuery,
  onPageChange,
  onPageSizeChange,
  statusTagType,
  fmtDate,
  typeDialogVisible,
  typeDialogMode,
  typeForm,
  typeRules,
  openCreateType,
  openEditType,
  submitTypeForm,
  confirmDeleteType,
  itemDrawerVisible,
  activeType,
  items,
  itemsLoading,
  itemsTotal,
  openItems,
  itemFormVisible,
  itemFormMode,
  itemForm,
  itemRules,
  openCreateItem,
  openEditItem,
  submitItemForm,
  confirmDeleteItem,
  itemColorPreview,
} = useDicts(typeFormRef, itemFormRef);
</script>

<template>
  <div class="sr-dicts">
    <header class="sr-dicts__header">
      <div>
        <h1 class="sr-dicts__title">
          {{ t("dicts.title") }}
        </h1>
        <p class="sr-dicts__hint">
          {{ t("dicts.hint", { shown: types.length, total }) }}
        </p>
      </div>
      <el-button
        v-if="can('system:dict:create')"
        type="primary"
        @click="openCreateType"
      >
        {{ t("dicts.newType") }}
      </el-button>
    </header>

    <div class="sr-dicts__toolbar">
      <el-input
        v-model="query.keyword"
        :placeholder="t('dicts.searchPlaceholder')"
        clearable
        :disabled="loading"
        class="sr-dicts__search"
        @keyup.enter="loadTypes"
      />
      <el-select
        v-model="query.status"
        :placeholder="t('common.statusAny')"
        clearable
        :disabled="loading"
        class="sr-dicts__status-select"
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
        @click="loadTypes"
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

    <div class="sr-dicts__scroll">
      <el-table
        v-loading="loading"
        :data="types"
        show-overflow-tooltip
        stripe
        class="sr-dicts__table"
        :empty-text="t('dicts.empty')"
      >
        <el-table-column
          prop="code"
          :label="t('dicts.colCode')"
          min-width="160"
        />
        <el-table-column
          prop="name"
          :label="t('dicts.colName')"
          min-width="180"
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
          prop="remark"
          :label="t('dicts.colRemark')"
          min-width="200"
        >
          <template #default="{ row }">
            {{ row.remark ?? "—" }}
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
          width="260"
          fixed="right"
        >
          <template #default="{ row }">
            <el-button
              link
              type="primary"
              :disabled="!can('system:dict:list')"
              @click="openItems(row)"
            >
              {{ t("dicts.itemsBtn") }}
            </el-button>
            <el-button
              link
              type="primary"
              :disabled="!can('system:dict:update')"
              @click="openEditType(row)"
            >
              {{ t("common.edit") }}
            </el-button>
            <el-button
              link
              type="danger"
              :disabled="!can('system:dict:delete')"
              @click="confirmDeleteType(row)"
            >
              {{ t("common.delete") }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div class="sr-dicts__pager">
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

    <!-- Type create / edit dialog ------------------------------------------ -->
    <el-dialog
      v-model="typeDialogVisible"
      :title="typeDialogMode === 'create' ? t('dicts.typeDialogCreate') : t('dicts.typeDialogEdit')"
      width="520px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="typeFormRef"
        :model="typeForm"
        :rules="typeRules"
        label-position="top"
      >
        <el-form-item
          :label="t('dicts.fieldCode')"
          prop="code"
        >
          <el-input
            v-model="typeForm.code"
            :disabled="typeDialogMode === 'edit'"
            :placeholder="t('dicts.codePlaceholder')"
          />
        </el-form-item>
        <el-form-item
          :label="t('dicts.fieldName')"
          prop="name"
        >
          <el-input
            v-model="typeForm.name"
            :placeholder="t('dicts.namePlaceholder')"
          />
        </el-form-item>
        <el-form-item
          :label="t('common.status')"
          prop="status"
        >
          <el-select
            v-model="typeForm.status"
            class="sr-dicts__full"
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
        <el-form-item :label="t('dicts.fieldRemark')">
          <el-input
            v-model="typeForm.remark"
            type="textarea"
            :rows="2"
            maxlength="255"
            show-word-limit
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="typeDialogVisible = false">
          {{ t("common.cancel") }}
        </el-button>
        <el-button
          type="primary"
          @click="submitTypeForm"
        >
          {{ typeDialogMode === 'create' ? t('common.create') : t('common.save') }}
        </el-button>
      </template>
    </el-dialog>

    <!-- Items drawer ------------------------------------------------------- -->
    <el-drawer
      v-model="itemDrawerVisible"
      direction="rtl"
      size="640px"
      :destroy-on-close="true"
    >
      <template #header>
        <div class="sr-dicts__drawer-header">
          <span class="sr-dicts__drawer-title">
            {{ activeType?.name }}
          </span>
          <span class="sr-dicts__drawer-sub">
            <code>{{ activeType?.code }}</code> · {{ t("dicts.itemCount", { n: itemsTotal }) }}
          </span>
        </div>
      </template>

      <div class="sr-dicts__drawer-toolbar">
        <el-button
          v-if="can('system:dict:create')"
          type="primary"
          @click="openCreateItem"
        >
          {{ t("dicts.newItem") }}
        </el-button>
      </div>

      <el-table
        v-loading="itemsLoading"
        :data="items"
        stripe
        :empty-text="t('dicts.itemsEmpty')"
      >
        <el-table-column
          prop="sortOrder"
          :label="t('dicts.colSort')"
          width="80"
          class-name="sr-tabular"
        />
        <el-table-column
          prop="label"
          :label="t('dicts.colLabel')"
          min-width="140"
        />
        <el-table-column
          prop="value"
          :label="t('dicts.colValue')"
          min-width="140"
        />
        <el-table-column
          prop="color"
          :label="t('dicts.colColor')"
          width="120"
        >
          <template #default="{ row }">
            <code class="sr-dicts__color">{{ itemColorPreview(row.color) }}</code>
          </template>
        </el-table-column>
        <el-table-column
          prop="status"
          :label="t('common.status')"
          width="100"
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
          :label="t('common.actions')"
          width="160"
        >
          <template #default="{ row }">
            <el-button
              link
              type="primary"
              :disabled="!can('system:dict:update')"
              @click="openEditItem(row)"
            >
              {{ t("common.edit") }}
            </el-button>
            <el-button
              link
              type="danger"
              :disabled="!can('system:dict:delete')"
              @click="confirmDeleteItem(row)"
            >
              {{ t("common.delete") }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-drawer>

    <!-- Item create / edit dialog ------------------------------------------ -->
    <el-dialog
      v-model="itemFormVisible"
      :title="itemFormMode === 'create' ? t('dicts.itemDialogCreate') : t('dicts.itemDialogEdit')"
      width="480px"
      :close-on-click-modal="false"
      append-to-body
    >
      <el-form
        ref="itemFormRef"
        :model="itemForm"
        :rules="itemRules"
        label-position="top"
      >
        <el-form-item
          :label="t('dicts.fieldLabel')"
          prop="label"
        >
          <el-input v-model="itemForm.label" />
        </el-form-item>
        <el-form-item
          :label="t('dicts.fieldValue')"
          prop="value"
        >
          <el-input
            v-model="itemForm.value"
            :disabled="itemFormMode === 'edit'"
            :placeholder="t('dicts.valuePlaceholder')"
          />
        </el-form-item>
        <el-form-item
          :label="t('dicts.fieldColor')"
          prop="color"
        >
          <el-input
            v-model="itemForm.color"
            :placeholder="t('dicts.colorPlaceholder')"
          />
        </el-form-item>
        <el-form-item :label="t('dicts.fieldSortOrder')">
          <el-input-number
            v-model="itemForm.sortOrder"
            :min="0"
            :step="10"
          />
        </el-form-item>
        <el-form-item :label="t('common.status')">
          <el-select
            v-model="itemForm.status"
            class="sr-dicts__full"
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
        <el-button @click="itemFormVisible = false">
          {{ t("common.cancel") }}
        </el-button>
        <el-button
          type="primary"
          @click="submitItemForm"
        >
          {{ itemFormMode === 'create' ? t('common.create') : t('common.save') }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style lang="scss" scoped>
@use "@/styles/tokens.scss" as *;

.sr-dicts {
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

  &__scroll {
    overflow-x: auto;
    border: 1px solid $color-hairline;
    border-radius: $radius-lg;
  }

  &__table {
    min-width: 1090px;
  }

  &__pager {
    margin-top: $space-4;
    display: flex;
    justify-content: flex-end;
  }

  &__drawer-header {
    display: flex;
    flex-direction: column;
    gap: $space-1;
  }
  &__drawer-title {
    font-size: $font-size-heading-md;
    font-weight: $font-weight-semibold;
    color: $color-ink-strong;
  }
  &__drawer-sub {
    font-size: $font-size-body-sm;
    color: $color-ink-mute;
  }
  &__drawer-toolbar {
    display: flex;
    justify-content: flex-end;
    margin-bottom: $space-3;
  }

  &__color {
    font-family: $font-family-mono;
    font-size: $font-size-caption;
    color: $color-ink-mute;
  }
}
</style>
