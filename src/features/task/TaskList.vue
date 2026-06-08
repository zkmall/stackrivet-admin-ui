<script setup lang="ts">
import { ref } from "vue";
import { type FormInstance } from "element-plus";
import {
  CircleClose,
  Plus,
  Refresh,
  RefreshRight,
  Search,
  VideoPlay,
} from "@element-plus/icons-vue";
import SnailJobSummary from "./SnailJobSummary.vue";
import { useTaskList } from "./useTaskList";

// Named so AdminLayout's <keep-alive :exclude> can opt this view out of caching;
// the 10s poll's mount/unmount lifecycle (in useTaskList) depends on it.
defineOptions({ name: "TaskList" });

// The submit-form template ref is a component concern; useTaskList validates it.
const submitFormRef = ref<FormInstance>();

const {
  t,
  can,
  statuses,
  taskTypePresets,
  loading,
  submitting,
  rows,
  total,
  query,
  submitVisible,
  submitForm,
  submitRules,
  activeRows,
  failedRows,
  successRows,
  loadTasks,
  resetQuery,
  onPageChange,
  onPageSizeChange,
  openSubmit,
  onTaskTypeChange,
  onSubmit,
  onRun,
  onCancel,
  onRetry,
  statusLabel,
  statusType,
  canRun,
  canCancel,
  canRetry,
  hasRowActions,
  percent,
  progressClass,
  fmtDate,
  dash,
} = useTaskList(submitFormRef);
</script>

<template>
  <div class="sr-tasks">
    <header class="sr-tasks__header">
      <div>
        <h1 class="sr-tasks__title">
          {{ t("tasks.title") }}
        </h1>
        <p class="sr-tasks__hint">
          {{ t("tasks.hint", { shown: rows.length, total }) }}
        </p>
      </div>
      <div class="sr-tasks__header-actions">
        <el-button
          :icon="Refresh"
          :disabled="loading"
          @click="loadTasks()"
        >
          {{ t("tasks.refresh") }}
        </el-button>
        <el-button
          v-if="can('task:task:create')"
          type="primary"
          :icon="Plus"
          @click="openSubmit"
        >
          {{ t("tasks.newTask") }}
        </el-button>
      </div>
    </header>

    <!-- SnailJob scheduled-task summary (ADR-0006 M3). Renders only when the optional SnailJob
         module + summary endpoint are enabled on the backend; otherwise hidden. -->
    <SnailJobSummary />

    <section
      class="sr-tasks__metrics"
      :aria-label="t('tasks.summaryAria')"
    >
      <div class="sr-tasks__metric">
        <span class="sr-tasks__metric-label">{{ t("tasks.metricTotal") }}</span>
        <strong class="sr-tasks__metric-value">{{ total }}</strong>
      </div>
      <div class="sr-tasks__metric">
        <span class="sr-tasks__metric-label">{{ t("tasks.metricActive") }}</span>
        <strong class="sr-tasks__metric-value">{{ activeRows.length }}</strong>
      </div>
      <div class="sr-tasks__metric">
        <span class="sr-tasks__metric-label">{{ t("tasks.metricSuccess") }}</span>
        <strong class="sr-tasks__metric-value">{{ successRows.length }}</strong>
      </div>
      <div class="sr-tasks__metric">
        <span class="sr-tasks__metric-label">{{ t("tasks.metricFailed") }}</span>
        <strong class="sr-tasks__metric-value">{{ failedRows.length }}</strong>
      </div>
    </section>

    <div class="sr-tasks__toolbar">
      <el-input
        v-model="query.keyword"
        :placeholder="t('tasks.keywordPlaceholder')"
        clearable
        :disabled="loading"
        @keyup.enter="loadTasks()"
      />
      <el-select
        v-model="query.taskType"
        :placeholder="t('tasks.taskTypeAny')"
        clearable
        filterable
        :disabled="loading"
      >
        <el-option
          v-for="preset in taskTypePresets"
          :key="preset.value"
          :label="preset.label"
          :value="preset.value"
        />
      </el-select>
      <el-select
        v-model="query.status"
        :placeholder="t('common.statusAny')"
        clearable
        :disabled="loading"
      >
        <el-option
          v-for="status in statuses"
          :key="status"
          :label="statusLabel(status)"
          :value="status"
        />
      </el-select>
      <el-input
        v-model="query.bizKey"
        :placeholder="t('tasks.bizKeyPlaceholder')"
        clearable
        :disabled="loading"
        @keyup.enter="loadTasks()"
      />
      <div class="sr-tasks__toolbar-actions">
        <el-button
          :icon="Search"
          :disabled="loading"
          @click="loadTasks()"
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
    </div>

    <div class="sr-tasks__scroll">
      <el-table
        v-loading="loading"
        :data="rows"
        stripe
        class="sr-tasks__table"
        :empty-text="t('tasks.empty')"
      >
        <el-table-column type="expand">
          <template #default="{ row }">
            <div class="sr-tasks__details">
              <div>
                <span>{{ t("tasks.fieldPayload") }}</span>
                <pre>{{ row.payload || "{}" }}</pre>
              </div>
              <div>
                <span>{{ t("tasks.fieldResult") }}</span>
                <p>{{ dash(row.resultSummary) }}</p>
                <p>{{ t("tasks.fieldResultAsset") }}: {{ dash(row.resultAssetId) }}</p>
              </div>
              <div>
                <span>{{ t("tasks.fieldExecution") }}</span>
                <p>{{ t("tasks.fieldStartedAt") }}: {{ fmtDate(row.startedAt) }}</p>
                <p>{{ t("tasks.fieldFinishedAt") }}: {{ fmtDate(row.finishedAt) }}</p>
                <p>{{ t("tasks.fieldTimeoutAt") }}: {{ fmtDate(row.timeoutAt) }}</p>
              </div>
              <div>
                <span>{{ t("tasks.fieldKeys") }}</span>
                <p>{{ t("tasks.fieldId") }}: <code>{{ row.id }}</code></p>
                <p>{{ t("tasks.fieldIdempotency") }}: {{ dash(row.idempotencyKey) }}</p>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column
          prop="title"
          :label="t('tasks.colTask')"
          min-width="220"
          show-overflow-tooltip
        >
          <template #default="{ row }">
            <div class="sr-tasks__task-title">
              {{ row.title }}
            </div>
            <div class="sr-tasks__task-id">
              {{ row.id }}
            </div>
          </template>
        </el-table-column>
        <el-table-column
          prop="taskType"
          :label="t('tasks.colType')"
          min-width="150"
          show-overflow-tooltip
        >
          <template #default="{ row }">
            <code class="sr-tasks__mono">{{ row.taskType }}</code>
          </template>
        </el-table-column>
        <el-table-column
          prop="status"
          :label="t('common.status')"
          width="130"
        >
          <template #default="{ row }">
            <el-tag
              :type="statusType(row.status)"
              size="small"
              disable-transitions
            >
              {{ statusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          :label="t('tasks.colProgress')"
          width="150"
        >
          <template #default="{ row }">
            <div
              class="sr-tasks__progress"
              :class="progressClass(row.status)"
              :aria-label="`${statusLabel(row.status)} ${percent(row.progress)}%`"
            >
              <span class="sr-tasks__progress-track">
                <span
                  class="sr-tasks__progress-fill"
                  :style="{ width: `${percent(row.progress)}%` }"
                />
              </span>
              <span class="sr-tasks__progress-text">{{ percent(row.progress) }}%</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column
          :label="t('tasks.colRetry')"
          width="100"
          align="right"
        >
          <template #default="{ row }">
            <span class="sr-tasks__num">{{ row.retryCount ?? 0 }} / {{ row.maxRetries ?? 0 }}</span>
          </template>
        </el-table-column>
        <el-table-column
          prop="bizKey"
          :label="t('tasks.colBizKey')"
          min-width="160"
          show-overflow-tooltip
        >
          <template #default="{ row }">
            {{ dash(row.bizKey) }}
          </template>
        </el-table-column>
        <el-table-column
          :label="t('tasks.colResult')"
          min-width="240"
          show-overflow-tooltip
        >
          <template #default="{ row }">
            <span
              v-if="row.errorMessage"
              class="sr-tasks__error"
            >{{ dash(row.errorCode) }} · {{ row.errorMessage }}</span>
            <span v-else>{{ dash(row.resultSummary) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          :label="t('common.updatedAt')"
          width="170"
        >
          <template #default="{ row }">
            <span class="sr-tasks__num">{{ fmtDate(row.updatedAt) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          :label="t('common.actions')"
          width="280"
          fixed="right"
        >
          <template #default="{ row }">
            <div class="sr-tasks__row-actions">
              <el-button
                v-if="canRun(row)"
                size="small"
                type="primary"
                plain
                :icon="VideoPlay"
                @click="onRun(row)"
              >
                {{ t("tasks.run") }}
              </el-button>
              <el-button
                v-if="canCancel(row)"
                size="small"
                :icon="CircleClose"
                @click="onCancel(row)"
              >
                {{ t("tasks.cancel") }}
              </el-button>
              <el-button
                v-if="canRetry(row)"
                size="small"
                type="warning"
                plain
                :icon="RefreshRight"
                @click="onRetry(row)"
              >
                {{ t("tasks.retry") }}
              </el-button>
              <span
                v-if="!hasRowActions(row)"
                class="sr-tasks__muted"
              >—</span>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div
      v-loading="loading"
      class="sr-tasks__mobile-list"
    >
      <article
        v-for="row in rows"
        :key="row.id"
        class="sr-tasks__mobile-card"
      >
        <div class="sr-tasks__mobile-head">
          <div class="sr-tasks__mobile-title-block">
            <strong class="sr-tasks__task-title">{{ row.title }}</strong>
            <code class="sr-tasks__task-id">{{ row.id }}</code>
          </div>
          <el-tag
            :type="statusType(row.status)"
            size="small"
            disable-transitions
          >
            {{ statusLabel(row.status) }}
          </el-tag>
        </div>

        <div class="sr-tasks__mobile-grid">
          <div>
            <span>{{ t("tasks.colType") }}</span>
            <code class="sr-tasks__mono">{{ row.taskType }}</code>
          </div>
          <div>
            <span>{{ t("tasks.colRetry") }}</span>
            <strong class="sr-tasks__num">{{ row.retryCount ?? 0 }} / {{ row.maxRetries ?? 0 }}</strong>
          </div>
          <div>
            <span>{{ t("tasks.colBizKey") }}</span>
            <strong>{{ dash(row.bizKey) }}</strong>
          </div>
          <div>
            <span>{{ t("common.updatedAt") }}</span>
            <strong class="sr-tasks__num">{{ fmtDate(row.updatedAt) }}</strong>
          </div>
        </div>

        <div
          class="sr-tasks__progress sr-tasks__mobile-progress"
          :class="progressClass(row.status)"
          :aria-label="`${statusLabel(row.status)} ${percent(row.progress)}%`"
        >
          <span class="sr-tasks__progress-track">
            <span
              class="sr-tasks__progress-fill"
              :style="{ width: `${percent(row.progress)}%` }"
            />
          </span>
          <span class="sr-tasks__progress-text">{{ percent(row.progress) }}%</span>
        </div>

        <div class="sr-tasks__mobile-result">
          <span>{{ t("tasks.colResult") }}</span>
          <p
            v-if="row.errorMessage"
            class="sr-tasks__error"
          >
            {{ dash(row.errorCode) }} · {{ row.errorMessage }}
          </p>
          <p v-else>
            {{ dash(row.resultSummary) }}
          </p>
        </div>

        <div class="sr-tasks__mobile-actions">
          <el-button
            v-if="canRun(row)"
            size="small"
            type="primary"
            plain
            :icon="VideoPlay"
            @click="onRun(row)"
          >
            {{ t("tasks.run") }}
          </el-button>
          <el-button
            v-if="canCancel(row)"
            size="small"
            :icon="CircleClose"
            @click="onCancel(row)"
          >
            {{ t("tasks.cancel") }}
          </el-button>
          <el-button
            v-if="canRetry(row)"
            size="small"
            type="warning"
            plain
            :icon="RefreshRight"
            @click="onRetry(row)"
          >
            {{ t("tasks.retry") }}
          </el-button>
          <span
            v-if="!hasRowActions(row)"
            class="sr-tasks__muted"
          >
            —
          </span>
        </div>
      </article>
      <el-empty
        v-if="!loading && rows.length === 0"
        :description="t('tasks.empty')"
      />
    </div>

    <el-pagination
      class="sr-tasks__pager"
      :current-page="query.page"
      :page-size="query.pageSize"
      :page-sizes="[10, 20, 50, 100]"
      :total="total"
      layout="total, sizes, prev, pager, next, jumper"
      @current-change="onPageChange"
      @size-change="onPageSizeChange"
    />

    <el-dialog
      v-model="submitVisible"
      :title="t('tasks.submitTitle')"
      width="min(760px, calc(100vw - 32px))"
    >
      <el-form
        ref="submitFormRef"
        :model="submitForm"
        :rules="submitRules"
        label-position="top"
      >
        <div class="sr-tasks__form-grid">
          <el-form-item
            :label="t('tasks.fieldTaskType')"
            prop="taskType"
          >
            <el-select
              v-model="submitForm.taskType"
              filterable
              allow-create
              default-first-option
              @change="onTaskTypeChange"
            >
              <el-option
                v-for="preset in taskTypePresets"
                :key="preset.value"
                :label="preset.label"
                :value="preset.value"
              />
            </el-select>
            <div class="sr-tasks__form-help">
              {{ t("tasks.fieldTaskTypeHint") }}
            </div>
          </el-form-item>
          <el-form-item :label="t('tasks.fieldTitle')">
            <el-input
              v-model="submitForm.title"
              :placeholder="submitForm.taskType || t('tasks.fieldTitlePlaceholder')"
            />
          </el-form-item>
          <el-form-item :label="t('tasks.fieldMaxRetries')">
            <el-input-number
              v-model="submitForm.maxRetries"
              :min="0"
              :max="10"
              controls-position="right"
            />
          </el-form-item>
          <el-form-item :label="t('tasks.fieldTimeoutSeconds')">
            <el-input-number
              v-model="submitForm.timeoutSeconds"
              :min="30"
              :max="86400"
              controls-position="right"
            />
          </el-form-item>
        </div>
        <el-form-item :label="t('tasks.fieldPayload')">
          <el-input
            v-model="submitForm.payload"
            type="textarea"
            :rows="8"
            class="sr-tasks__payload-input"
          />
          <div class="sr-tasks__form-help">
            {{ t("tasks.fieldPayloadHint") }}
          </div>
        </el-form-item>
        <el-collapse class="sr-tasks__advanced">
          <el-collapse-item
            :title="t('tasks.advancedOptions')"
            name="advanced"
          >
            <el-form-item :label="t('tasks.fieldBizKey')">
              <el-input
                v-model="submitForm.bizKey"
                :placeholder="t('tasks.fieldOptional')"
              />
              <div class="sr-tasks__form-help">
                {{ t("tasks.fieldBizKeyHint") }}
              </div>
            </el-form-item>
            <el-form-item :label="t('tasks.fieldIdempotency')">
              <el-input
                v-model="submitForm.idempotencyKey"
                :placeholder="t('tasks.fieldOptional')"
              />
              <div class="sr-tasks__form-help">
                {{ t("tasks.fieldIdempotencyHint") }}
              </div>
            </el-form-item>
          </el-collapse-item>
        </el-collapse>
        <el-form-item>
          <div class="sr-tasks__run-option">
            <el-switch
              v-model="submitForm.runImmediately"
              :disabled="!can('task:task:run')"
              :active-text="t('tasks.runImmediately')"
            />
            <span
              v-if="!can('task:task:run')"
              class="sr-tasks__form-help"
            >
              {{ t("tasks.runImmediatelyDisabled") }}
            </span>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="submitVisible = false">
          {{ t("common.cancel") }}
        </el-button>
        <el-button
          type="primary"
          :loading="submitting"
          @click="onSubmit"
        >
          {{ t("tasks.submit") }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style lang="scss" scoped>
@use "@/styles/tokens.scss" as *;

.sr-tasks {
  padding: $space-5 $space-6;
  color: $color-ink;

  &__header {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: $space-4;
    margin-bottom: $space-5;
  }

  &__title {
    margin: 0;
    color: $color-ink-strong;
    font-size: $font-size-heading-lg;
    font-weight: $font-weight-semibold;
    letter-spacing: 0;
  }

  &__hint {
    margin: $space-2 0 0;
    color: $color-ink-mute;
    font-size: $font-size-body-sm;
  }

  &__header-actions,
  &__toolbar-actions,
  &__row-actions {
    display: flex;
    align-items: center;
    gap: $space-2;
  }

  &__metrics {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: $space-3;
    margin-bottom: $space-4;
  }

  &__metric {
    min-height: $space-8;
    padding: $space-3 $space-4;
    border: 1px solid $color-hairline;
    border-radius: $radius-lg;
    background: $color-surface-1;
  }

  &__metric-label {
    display: block;
    color: $color-ink-mute;
    font-size: $font-size-caption;
    font-weight: $font-weight-medium;
  }

  &__metric-value {
    display: block;
    margin-top: $space-1;
    color: $color-ink-strong;
    font-size: $font-size-heading-md;
    font-weight: $font-weight-semibold;
    font-variant-numeric: tabular-nums;
  }

  &__toolbar {
    display: grid;
    grid-template-columns: minmax(14rem, 1.3fr) minmax(11rem, 1fr) minmax(10rem, 0.8fr) minmax(12rem, 1fr) auto;
    gap: $space-3;
    align-items: center;
    margin-bottom: $space-4;
    padding: $space-3;
    border: 1px solid $color-hairline;
    border-radius: $radius-lg;
    background: $color-surface-2;
  }

  &__scroll {
    overflow-x: auto;
  }

  &__mobile-list {
    display: none;
  }

  &__table {
    min-width: 86rem;
  }

  &__task-title {
    color: $color-ink-strong;
    font-weight: $font-weight-semibold;
  }

  &__task-id,
  &__mono,
  &__num,
  &__details code,
  &__details pre {
    font-family: $font-family-mono;
    font-variant-numeric: tabular-nums;
  }

  &__task-id {
    margin-top: $space-1;
    color: $color-ink-faint;
    font-size: $font-size-caption;
  }

  &__mono {
    color: $color-ink;
    font-size: $font-size-caption;
  }

  &__num {
    color: $color-ink;
  }

  &__muted {
    color: $color-ink-faint;
  }

  &__error {
    color: $color-danger-ink;
  }

  &__progress {
    display: inline-flex;
    align-items: center;
    gap: $space-2;
    width: 100%;
    min-width: 0;
  }

  &__progress-track {
    position: relative;
    display: inline-flex;
    overflow: hidden;
    width: 5rem;
    height: 6px;
    border-radius: $radius-full;
    background: $color-hairline-faint;
  }

  &__progress-fill {
    position: absolute;
    inset: 0 auto 0 0;
    border-radius: inherit;
    background: $color-brand-primary;
  }

  &__progress-text {
    min-width: 2.25rem;
    color: $color-ink-mute;
    font-family: $font-family-mono;
    font-size: $font-size-caption;
    font-variant-numeric: tabular-nums;
    text-align: right;
  }

  &__progress.is-pending &__progress-fill {
    background: $color-ink-disabled;
  }

  &__progress.is-success &__progress-fill {
    background: $color-success;
  }

  &__progress.is-failed &__progress-fill,
  &__progress.is-timeout &__progress-fill {
    background: $color-danger;
  }

  &__progress.is-cancelled &__progress-fill {
    background: $color-ink-faint;
  }

  &__details {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: $space-4;
    padding: $space-3 $space-4;
    background: $color-canvas-soft;
  }

  &__details span {
    display: block;
    margin-bottom: $space-2;
    color: $color-ink-mute;
    font-size: $font-size-caption;
    font-weight: $font-weight-semibold;
  }

  &__details p,
  &__details pre {
    margin: 0 0 $space-2;
    color: $color-ink;
    font-size: $font-size-body-sm;
    line-height: 1.6;
  }

  &__details pre {
    overflow: auto;
    max-height: 12rem;
    padding: $space-2;
    border: 1px solid $color-hairline;
    border-radius: $radius-md;
    background: $color-canvas;
    white-space: pre-wrap;
  }

  &__pager {
    justify-content: flex-end;
    margin-top: $space-4;
  }

  &__form-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: $space-3 $space-4;
  }

  &__payload-input :deep(textarea) {
    font-family: $font-family-mono;
    font-size: $font-size-body-sm;
    line-height: 1.6;
  }

  &__run-option {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: $space-2;
  }

  &__form-help {
    color: $color-ink-mute;
    font-size: $font-size-caption;
    line-height: 1.5;
    margin-top: $space-1;
  }

  &__advanced {
    margin-bottom: $space-4;
    border: none;
  }

  &__mobile-card {
    padding: $space-4;
    border: 1px solid $color-hairline;
    border-radius: $radius-lg;
    background: $color-surface-1;
  }

  &__mobile-card + &__mobile-card {
    margin-top: $space-3;
  }

  &__mobile-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: $space-3;
  }

  &__mobile-title-block {
    min-width: 0;
  }

  &__mobile-title-block &__task-title,
  &__mobile-title-block &__task-id {
    display: block;
  }

  &__mobile-title-block &__task-id {
    overflow-wrap: anywhere;
  }

  &__mobile-head :deep(.el-tag) {
    flex: 0 0 auto;
  }

  &__mobile-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: $space-3;
    margin-top: $space-4;
  }

  &__mobile-grid span,
  &__mobile-result span {
    display: block;
    margin-bottom: $space-1;
    color: $color-ink-mute;
    font-size: $font-size-caption;
    font-weight: $font-weight-medium;
  }

  &__mobile-grid strong,
  &__mobile-result p {
    min-width: 0;
    margin: 0;
    color: $color-ink;
    font-size: $font-size-body-sm;
    overflow-wrap: anywhere;
  }

  &__mobile-progress {
    margin-top: $space-4;
  }

  &__mobile-progress &__progress-track {
    flex: 1;
    width: auto;
  }

  &__mobile-result {
    margin-top: $space-4;
    padding-top: $space-3;
    border-top: 1px solid $color-hairline;
  }

  &__mobile-actions {
    display: flex;
    flex-wrap: wrap;
    gap: $space-2;
    margin-top: $space-4;
  }
}

@media (max-width: 960px) {
  .sr-tasks {
    padding: $space-4;

    &__header {
      align-items: stretch;
      flex-direction: column;
    }

    &__header-actions,
    &__toolbar-actions {
      justify-content: flex-start;
      flex-wrap: wrap;
    }

    &__metrics,
    &__details,
    &__form-grid {
      grid-template-columns: 1fr;
    }

    &__toolbar {
      grid-template-columns: 1fr;
    }
  }
}

@media (max-width: 720px) {
  .sr-tasks {
    &__scroll {
      display: none;
    }

    &__mobile-list {
      display: block;
      min-height: 8rem;
    }

    &__metrics {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    &__pager {
      justify-content: flex-start;
      overflow-x: auto;
      padding-bottom: $space-1;
    }
  }
}

@media (max-width: 480px) {
  .sr-tasks {
    padding: $space-3;

    &__metrics,
    &__mobile-grid {
      grid-template-columns: 1fr;
    }
  }
}
</style>
