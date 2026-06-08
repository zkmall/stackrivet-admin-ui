import { computed, onBeforeUnmount, onMounted, reactive, ref, type Ref } from "vue";
import { useI18n } from "vue-i18n";
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from "element-plus";
import { useAuthStore } from "@/stores/auth";
import {
  cancelTask,
  listTasks,
  retryTask,
  runTask,
  submitTask,
  type TaskInstanceVo,
  type TaskStatus,
} from "@/api/task";

type TagType = "success" | "warning" | "info" | "danger";

interface SubmitForm {
  taskType: string;
  title: string;
  bizKey: string;
  idempotencyKey: string;
  payload: string;
  maxRetries: number;
  timeoutSeconds: number;
  runImmediately: boolean;
}

/**
 * All of the task page's data + orchestration: the query/paging state, the
 * submit form, the run/cancel/retry row actions, the 10s active-task poll, and
 * the presentation helpers. Extracted from TaskList.vue so the SFC is just
 * template + wiring; everything the template binds is returned here unchanged.
 *
 * The submit-form template ref is owned by the component (template refs are a
 * component concern) and passed in, so {@code onSubmit} can validate it.
 */
export function useTaskList(submitFormRef: Ref<FormInstance | undefined>) {
  const { t } = useI18n();
  const auth = useAuthStore();
  const can = (permission: string) => auth.hasPermission(permission);

  const statuses: TaskStatus[] = [
    "PENDING",
    "RUNNING",
    "SUCCESS",
    "FAILED",
    "RETRYING",
    "CANCELLED",
    "TIMEOUT",
  ];

  const taskTypePresets = [
    {
      value: "asset-cleanup",
      label: "Asset cleanup",
      payload: '{\n  "retentionDays": 30\n}',
    },
    {
      value: "export-expire",
      label: "Export artifact expiry",
      payload: '{\n  "ttlHours": 24\n}',
    },
    {
      value: "webhook-retry",
      label: "Webhook retry",
      payload: '{\n  "batchSize": 100,\n  "simulateFailure": false\n}',
    },
  ];

  const loading = ref(false);
  const submitting = ref(false);
  const rows = ref<TaskInstanceVo[]>([]);
  const total = ref(0);
  const query = reactive({
    keyword: "",
    taskType: "",
    status: "" as TaskStatus | "",
    bizKey: "",
    page: 1,
    pageSize: 20,
  });

  const submitVisible = ref(false);
  const submitForm = reactive<SubmitForm>(defaultSubmitForm());
  const submitRules: FormRules<SubmitForm> = {
    taskType: [{ required: true, message: t("tasks.validation.taskType"), trigger: "blur" }],
  };

  const activeRows = computed(() =>
    rows.value.filter((row) => ["PENDING", "RUNNING", "RETRYING"].includes(row.status))
  );
  const failedRows = computed(() =>
    rows.value.filter((row) => row.status === "FAILED" || row.status === "TIMEOUT")
  );
  const successRows = computed(() => rows.value.filter((row) => row.status === "SUCCESS"));

  let refreshTimer: number | undefined;
  // Monotonic request id: the 10s poll and user actions both call loadTasks(), so a
  // slow in-flight request could resolve after a newer one and overwrite fresh rows
  // with stale data. Only the most recent request is allowed to apply its result.
  let loadSeq = 0;

  async function loadTasks(showLoading = true) {
    if (showLoading) loading.value = true;
    const seq = ++loadSeq;
    try {
      const res = await listTasks({
        keyword: clean(query.keyword),
        taskType: clean(query.taskType),
        status: query.status || undefined,
        bizKey: clean(query.bizKey),
        page: query.page,
        pageSize: query.pageSize,
      });
      if (seq === loadSeq) {
        rows.value = res.items;
        total.value = res.total;
      }
    } catch (err) {
      if (seq === loadSeq) {
        ElMessage.error((err as Error).message ?? t("tasks.toastLoadFailed"));
      }
    } finally {
      if (showLoading) loading.value = false;
    }
  }

  function resetQuery() {
    query.keyword = "";
    query.taskType = "";
    query.status = "";
    query.bizKey = "";
    query.page = 1;
    loadTasks();
  }

  function onPageChange(next: number) {
    query.page = next;
    loadTasks();
  }

  function onPageSizeChange(next: number) {
    query.pageSize = next;
    query.page = 1;
    loadTasks();
  }

  function openSubmit() {
    Object.assign(submitForm, defaultSubmitForm());
    submitForm.runImmediately = can("task:task:run");
    submitVisible.value = true;
  }

  function onTaskTypeChange(taskType: string) {
    const preset = taskTypePresets.find((item) => item.value === taskType);
    if (!preset) return;
    submitForm.title = preset.label;
    submitForm.payload = preset.payload;
  }

  async function onSubmit() {
    const valid = await submitFormRef.value?.validate().catch(() => false);
    if (!valid) return;

    const payload = normalizePayload(submitForm.payload);
    if (payload === null) {
      ElMessage.warning(t("tasks.validation.payload"));
      return;
    }

    submitting.value = true;
    try {
      const created = await submitTask({
        taskType: submitForm.taskType.trim(),
        title: clean(submitForm.title),
        bizKey: clean(submitForm.bizKey),
        idempotencyKey: clean(submitForm.idempotencyKey),
        payload,
        maxRetries: submitForm.maxRetries,
        timeoutSeconds: submitForm.timeoutSeconds,
      });
      if (submitForm.runImmediately && can("task:task:run")) {
        await runTask(created.id);
        ElMessage.success(t("tasks.toastSubmittedAndRunning"));
      } else {
        ElMessage.success(t("tasks.toastSubmitted"));
      }
      submitVisible.value = false;
      query.page = 1;
      await loadTasks();
    } catch (err) {
      ElMessage.error((err as Error).message ?? t("tasks.toastSubmitFailed"));
    } finally {
      submitting.value = false;
    }
  }

  async function onRun(row: TaskInstanceVo) {
    try {
      await runTask(row.id);
      ElMessage.success(t("tasks.toastRunQueued"));
      await loadTasks(false);
    } catch (err) {
      ElMessage.error((err as Error).message ?? t("tasks.toastRunFailed"));
    }
  }

  async function onCancel(row: TaskInstanceVo) {
    try {
      await ElMessageBox.confirm(
        t("tasks.cancelConfirm", { title: row.title }),
        t("tasks.cancelTitle"),
        { type: "warning", confirmButtonText: t("common.confirm"), cancelButtonText: t("common.cancel") }
      );
    } catch {
      return;
    }
    try {
      await cancelTask(row.id);
      ElMessage.success(t("tasks.toastCancelled"));
      await loadTasks(false);
    } catch (err) {
      ElMessage.error((err as Error).message ?? t("tasks.toastCancelFailed"));
    }
  }

  async function onRetry(row: TaskInstanceVo) {
    try {
      await ElMessageBox.confirm(
        t("tasks.retryConfirm", { title: row.title }),
        t("tasks.retryTitle"),
        { type: "warning", confirmButtonText: t("tasks.retryAndRun"), cancelButtonText: t("common.cancel") }
      );
    } catch {
      return;
    }
    try {
      const retried = await retryTask(row.id, { reason: t("tasks.retryReason"), timeoutSeconds: 600 });
      if (can("task:task:run")) {
        await runTask(retried.id);
      }
      ElMessage.success(t("tasks.toastRetryQueued"));
      await loadTasks(false);
    } catch (err) {
      ElMessage.error((err as Error).message ?? t("tasks.toastRetryFailed"));
    }
  }

  function statusLabel(status: TaskStatus): string {
    return t(`tasks.status.${status}`);
  }

  function statusType(status: TaskStatus): TagType | undefined {
    if (status === "SUCCESS") return "success";
    if (status === "FAILED" || status === "TIMEOUT") return "danger";
    if (status === "RUNNING" || status === "RETRYING") return "warning";
    if (status === "CANCELLED") return "info";
    return undefined;
  }

  function canRun(row: TaskInstanceVo): boolean {
    return can("task:task:run") && (row.status === "PENDING" || row.status === "RETRYING");
  }

  function canCancel(row: TaskInstanceVo): boolean {
    return can("task:task:cancel") && ["PENDING", "RUNNING", "RETRYING"].includes(row.status);
  }

  function canRetry(row: TaskInstanceVo): boolean {
    return can("task:task:retry") && (row.status === "FAILED" || row.status === "TIMEOUT");
  }

  function hasRowActions(row: TaskInstanceVo): boolean {
    return canRun(row) || canCancel(row) || canRetry(row);
  }

  function percent(value: number | null): number {
    if (value === null || value === undefined) return 0;
    return Math.max(0, Math.min(100, value));
  }

  function progressClass(status: TaskStatus): string {
    return `is-${status.toLowerCase()}`;
  }

  function fmtDate(iso: string | null): string {
    if (!iso) return "—";
    return iso.replace("T", " ").slice(0, 19);
  }

  function dash(value: string | number | null | undefined): string {
    return value === null || value === undefined || value === "" ? "—" : String(value);
  }

  function clean(value: string): string | undefined {
    const trimmed = value.trim();
    return trimmed ? trimmed : undefined;
  }

  function normalizePayload(payload: string): string | undefined | null {
    const trimmed = payload.trim();
    if (!trimmed) return undefined;
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
        return null;
      }
      return trimmed;
    } catch {
      return null;
    }
  }

  function defaultSubmitForm(): SubmitForm {
    return {
      taskType: "asset-cleanup",
      title: "Asset cleanup",
      bizKey: "",
      idempotencyKey: "",
      payload: '{\n  "retentionDays": 30\n}',
      maxRetries: 1,
      timeoutSeconds: 600,
      runImmediately: true,
    };
  }

  function startPolling() {
    refreshTimer = window.setInterval(() => {
      if (document.visibilityState === "visible" && activeRows.value.length > 0) {
        loadTasks(false);
      }
    }, 10_000);
  }

  onMounted(() => {
    loadTasks();
    startPolling();
  });

  onBeforeUnmount(() => {
    if (refreshTimer !== undefined) {
      window.clearInterval(refreshTimer);
    }
  });

  return {
    // i18n + permissions
    t,
    can,
    // static option sets
    statuses,
    taskTypePresets,
    // state
    loading,
    submitting,
    rows,
    total,
    query,
    submitVisible,
    submitForm,
    submitRules,
    // derived
    activeRows,
    failedRows,
    successRows,
    // actions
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
    // presentation helpers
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
  };
}
