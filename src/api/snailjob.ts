import { apiClient } from "./client";

/** Mirrors com.stackrivet.scheduler.snailjob.summary.SnailJobJobVo. */
export interface SnailJobJobVo {
  id: number;
  jobName: string;
  groupName: string;
  executorInfo: string | null;
  jobStatus: number | null; // 0=closed, 1=open
  triggerType: number | null; // 1=CRON, 2=fixed interval
  triggerInterval: string | null;
  nextTriggerAt: number | null; // epoch millis
}

/** Mirrors com.stackrivet.scheduler.snailjob.summary.SnailJobExecutionVo. */
export interface SnailJobExecutionVo {
  id: number;
  jobId: number;
  jobName: string | null;
  groupName: string;
  taskBatchStatus: number | null;
  taskBatchStatusLabel: string; // WAITING/RUNNING/SUCCESS/FAIL/STOP/CANCEL/UNKNOWN
  executionAt: number | null;
}

/** Mirrors com.stackrivet.scheduler.snailjob.summary.SnailJobStatsVo. */
export interface SnailJobStatsVo {
  jobTotal: number;
  jobEnabled: number;
  execTotal: number;
  execSuccess: number;
  execFail: number;
}

export function getSnailJobStats(): Promise<SnailJobStatsVo> {
  return apiClient.get<unknown, SnailJobStatsVo>("/scheduler/snailjob/stats");
}

export function getSnailJobJobs(limit = 50): Promise<SnailJobJobVo[]> {
  return apiClient.get<unknown, SnailJobJobVo[]>("/scheduler/snailjob/jobs", {
    params: { limit },
  });
}

export function getSnailJobExecutions(limit = 50): Promise<SnailJobExecutionVo[]> {
  return apiClient.get<unknown, SnailJobExecutionVo[]>("/scheduler/snailjob/executions", {
    params: { limit },
  });
}
