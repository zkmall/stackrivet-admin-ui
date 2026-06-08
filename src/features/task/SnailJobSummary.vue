<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import {
  getSnailJobExecutions,
  getSnailJobJobs,
  getSnailJobStats,
  type SnailJobExecutionVo,
  type SnailJobJobVo,
  type SnailJobStatsVo,
} from "@/api/snailjob";

type TagType = "success" | "warning" | "info" | "danger";

const { t } = useI18n();

// available = the optional SnailJob summary endpoint responded. When the module is not enabled
// (or no permission) the calls 404/403 and we render nothing — the section is purely additive.
const available = ref(false);
const loading = ref(true);
const stats = ref<SnailJobStatsVo | null>(null);
const jobs = ref<SnailJobJobVo[]>([]);
const executions = ref<SnailJobExecutionVo[]>([]);

onMounted(load);

async function load() {
  loading.value = true;
  try {
    const s = await getSnailJobStats();
    const [j, e] = await Promise.all([getSnailJobJobs(50), getSnailJobExecutions(50)]);
    stats.value = s;
    jobs.value = j;
    executions.value = e;
    available.value = true;
  } catch {
    available.value = false; // endpoint absent (module off) or forbidden → hide silently
  } finally {
    loading.value = false;
  }
}

function jobStatusLabel(v: number | null): string {
  return v === 1 ? t("snailjob.statusOpen") : t("snailjob.statusClosed");
}

function triggerLabel(type: number | null, interval: string | null): string {
  if (type === 1) return `${t("snailjob.triggerCron")} ${interval ?? ""}`.trim();
  if (type === 2) return `${t("snailjob.triggerInterval")} ${interval ?? ""}s`.trim();
  return interval ?? "—";
}

function execTagType(label: string): TagType {
  switch (label) {
    case "SUCCESS":
      return "success";
    case "FAIL":
      return "danger";
    case "RUNNING":
    case "WAITING":
      return "warning";
    default:
      return "info";
  }
}

function fmtMillis(v: number | null): string {
  if (!v) return "—";
  return new Date(v).toLocaleString();
}
</script>

<template>
  <section
    v-if="available"
    class="sr-snailjob"
  >
    <div class="sr-snailjob__head">
      <h2 class="sr-snailjob__title">
        {{ t("snailjob.title") }}
      </h2>
      <span class="sr-snailjob__hint">{{ t("snailjob.consoleHint") }}</span>
    </div>

    <div
      v-if="stats"
      class="sr-snailjob__stats"
    >
      <div class="sr-snailjob__stat">
        <div class="sr-snailjob__stat-num">
          {{ stats.jobEnabled }}/{{ stats.jobTotal }}
        </div>
        <div class="sr-snailjob__stat-label">
          {{ t("snailjob.statsJobs") }}
        </div>
      </div>
      <div class="sr-snailjob__stat">
        <div class="sr-snailjob__stat-num sr-snailjob__stat-num--ok">
          {{ stats.execSuccess }}
        </div>
        <div class="sr-snailjob__stat-label">
          {{ t("snailjob.statsSuccess") }}
        </div>
      </div>
      <div class="sr-snailjob__stat">
        <div class="sr-snailjob__stat-num sr-snailjob__stat-num--fail">
          {{ stats.execFail }}
        </div>
        <div class="sr-snailjob__stat-label">
          {{ t("snailjob.statsFail") }}
        </div>
      </div>
      <div class="sr-snailjob__stat">
        <div class="sr-snailjob__stat-num">
          {{ stats.execTotal }}
        </div>
        <div class="sr-snailjob__stat-label">
          {{ t("snailjob.statsTotal") }}
        </div>
      </div>
    </div>

    <el-collapse class="sr-snailjob__detail">
      <el-collapse-item
        :title="t('snailjob.jobsTitle')"
        name="jobs"
      >
        <el-table
          :data="jobs"
          size="small"
          :empty-text="t('snailjob.empty')"
        >
          <el-table-column
            prop="jobName"
            :label="t('snailjob.colJob')"
          />
          <el-table-column
            prop="groupName"
            :label="t('snailjob.colGroup')"
          />
          <el-table-column
            prop="executorInfo"
            :label="t('snailjob.colExecutor')"
          />
          <el-table-column :label="t('snailjob.colTrigger')">
            <template #default="{ row }">
              {{ triggerLabel(row.triggerType, row.triggerInterval) }}
            </template>
          </el-table-column>
          <el-table-column :label="t('snailjob.colStatus')">
            <template #default="{ row }">
              <el-tag
                :type="row.jobStatus === 1 ? 'success' : 'info'"
                size="small"
              >
                {{ jobStatusLabel(row.jobStatus) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column :label="t('snailjob.colNextRun')">
            <template #default="{ row }">
              {{ fmtMillis(row.nextTriggerAt) }}
            </template>
          </el-table-column>
        </el-table>
      </el-collapse-item>

      <el-collapse-item
        :title="t('snailjob.execTitle')"
        name="executions"
      >
        <el-table
          :data="executions"
          size="small"
          :empty-text="t('snailjob.empty')"
        >
          <el-table-column
            prop="jobName"
            :label="t('snailjob.colJob')"
          />
          <el-table-column
            prop="groupName"
            :label="t('snailjob.colGroup')"
          />
          <el-table-column :label="t('snailjob.colExecStatus')">
            <template #default="{ row }">
              <el-tag
                :type="execTagType(row.taskBatchStatusLabel)"
                size="small"
              >
                {{ row.taskBatchStatusLabel }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column :label="t('snailjob.colExecAt')">
            <template #default="{ row }">
              {{ fmtMillis(row.executionAt) }}
            </template>
          </el-table-column>
        </el-table>
      </el-collapse-item>
    </el-collapse>
  </section>
</template>

<style lang="scss" scoped>
@use "@/styles/tokens.scss" as *;

.sr-snailjob {
  margin-bottom: $space-5;
  padding: $space-4 $space-5;
  border: 1px solid $color-hairline;
  border-radius: $radius-lg;
  background: $color-surface-1;

  &__head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: $space-2;
    margin-bottom: $space-3;
  }

  &__title {
    font-size: $font-size-body-lg;
    font-weight: 600;
    margin: 0;
  }

  &__hint {
    color: $color-ink-mute;
    font-size: $font-size-caption;
  }

  &__stats {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: $space-3;
    margin-bottom: $space-3;
  }

  &__stat {
    padding: $space-3;
    border: 1px solid $color-hairline;
    border-radius: $radius-md;
    text-align: center;
  }

  &__stat-num {
    font-size: $font-size-heading-md;
    font-weight: 700;

    &--ok {
      color: $color-success;
    }

    &--fail {
      color: $color-danger;
    }
  }

  &__stat-label {
    color: $color-ink-mute;
    font-size: $font-size-caption;
    margin-top: $space-1;
  }
}
</style>
