<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";
import { ElMessage, ElMessageBox } from "element-plus";
import { useAuthStore } from "@/stores/auth";
import {
  listTicket,
  deleteTicket,
  type TicketVo,
} from "@/api/ticket.api";
import TicketFormDrawer from "./TicketFormDrawer.vue";
import { useDictLabel } from "@/composables/useDict";

// Generated list view for Demo ticket table for code-generator e2e (single-crud 1.0.0).
// i18n: the module title + field labels live in this component's LOCAL message
// scope — translate the zh-CN block below. Chrome (New / Edit / Delete / Actions /
// Yes / No) is NOT redefined here; t() falls back to the global common.* keys
// (fallbackRoot), so the chrome switches language out of the box.
const { t } = useI18n({
  useScope: "local",
  messages: {
    "en-US": {
      title: "Demo ticket table for code-generator e2e",
      f: {
        title: "Ticket title",
        description: "Details",
        priority: "Priority 0-3",
        amount: "Billable amount",
        urgent: "Urgent flag",
        dueOn: "Due date",
        status: "open | closed",
      },
      deleteConfirm: 'Delete ticket "{title}"?',
      toastDeleted: "Ticket deleted",
    },
    "zh-CN": {
      // Generated from column metadata — same as en until a translator edits it.
      title: "代码生成器 e2e 演示工单表",
      f: {
        title: "工单标题",
        description: "详情",
        priority: "优先级 0-3",
        amount: "计费金额",
        urgent: "紧急标记",
        dueOn: "截止日期",
        status: "open | closed",
      },
      deleteConfirm: '删除工单"{title}"？',
      toastDeleted: "工单已删除",
    },
  },
});

const auth = useAuthStore();
const can = (p: string) => auth.hasPermission(p);

// Render null / undefined / empty cells as an em-dash instead of a blank gap,
// so the column reads as "no value" rather than looking like a render bug.
const dash = (v: unknown): string =>
  v === null || v === undefined || v === "" ? "—" : String(v);
// Map status codes to labels from dictionary "ticket_status".
const statusLabel = useDictLabel("ticket_status");

const loading = ref(false);
const rows = ref<TicketVo[]>([]);
const total = ref(0);
const query = reactive<{ page: number; pageSize: number }>({ page: 1, pageSize: 20 });
const drawerVisible = ref(false);
const editingId = ref<string | null>(null);

async function load() {
  loading.value = true;
  try {
    const res = await listTicket({ ...query });
    rows.value = res.items;
    total.value = res.total;
  } finally {
    loading.value = false;
  }
}

function onCreate() {
  editingId.value = null;
  drawerVisible.value = true;
}

function onEdit(row: TicketVo) {
  editingId.value = row.id as string;
  drawerVisible.value = true;
}

async function onDelete(row: TicketVo) {
  try {
    await ElMessageBox.confirm(
      t("deleteConfirm", { title: row.title }),
      t("common.delete"),
      { type: "warning", confirmButtonText: t("common.confirm"), cancelButtonText: t("common.cancel") }
    );
  } catch {
    return; // user cancelled
  }
  try {
    await deleteTicket(row.id as string);
    ElMessage.success(t("toastDeleted"));
    await load();
  } catch (err) {
    ElMessage.error((err as Error).message);
  }
}

function onSaved() {
  drawerVisible.value = false;
  load();
}

function onPage(p: number) {
  query.page = p;
  load();
}

onMounted(load);
</script>

<template>
  <div class="sr-ticket">
    <header class="sr-ticket__header">
      <h1 class="sr-ticket__title">
        {{ t("title") }}
      </h1>
      <el-button
        v-if="can('ticket:ticket:create')"
        type="primary"
        @click="onCreate"
      >
        {{ t("common.createTitle", { name: t("title") }) }}
      </el-button>
    </header>

    <div class="sr-ticket__scroll">
      <el-table
        v-loading="loading"
        :data="rows"
        show-overflow-tooltip
        border
        stripe
        class="sr-ticket__table"
      >
        <el-table-column
          prop="title"
          :label="t('f.title')"
          min-width="140"
          show-overflow-tooltip
        >
          <template #default="{ row }">
            {{ dash(row.title) }}
          </template>
        </el-table-column>
        <el-table-column
          prop="description"
          :label="t('f.description')"
          min-width="140"
          show-overflow-tooltip
        >
          <template #default="{ row }">
            {{ dash(row.description) }}
          </template>
        </el-table-column>
        <el-table-column
          prop="priority"
          :label="t('f.priority')"
          align="right"
          class-name="sr-tabular"
          min-width="120"
        >
          <template #default="{ row }">
            {{ dash(row.priority) }}
          </template>
        </el-table-column>
        <el-table-column
          prop="amount"
          :label="t('f.amount')"
          align="right"
          class-name="sr-tabular"
          min-width="120"
        >
          <template #default="{ row }">
            {{ dash(row.amount) }}
          </template>
        </el-table-column>
        <el-table-column
          prop="urgent"
          :label="t('f.urgent')"
          width="110"
        >
          <template #default="{ row }">
            <el-tag
              :type="row.urgent ? 'success' : 'info'"
              disable-transitions
            >
              {{ row.urgent ? t("common.yes") : t("common.no") }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          prop="dueOn"
          :label="t('f.dueOn')"
          min-width="140"
          show-overflow-tooltip
        >
          <template #default="{ row }">
            {{ dash(row.dueOn) }}
          </template>
        </el-table-column>
        <el-table-column
          prop="status"
          :label="t('f.status')"
          min-width="120"
        >
          <template #default="{ row }">
            <el-tag disable-transitions>
              {{ statusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          :label="t('common.actions')"
          width="160"
          fixed="right"
        >
          <template #default="{ row }">
            <el-button
              v-if="can('ticket:ticket:update')"
              text
              size="small"
              @click="onEdit(row)"
            >
              {{ t("common.edit") }}
            </el-button>
            <el-button
              v-if="can('ticket:ticket:delete')"
              text
              size="small"
              type="danger"
              @click="onDelete(row)"
            >
              {{ t("common.delete") }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-pagination
      class="sr-ticket__pager"
      :current-page="query.page"
      :page-size="query.pageSize"
      :total="total"
      layout="prev, pager, next, total"
      @current-change="onPage"
    />

    <TicketFormDrawer
      :id="editingId"
      v-model:visible="drawerVisible"
      @saved="onSaved"
    />
  </div>
</template>

<style lang="scss" scoped>
@use "@/styles/tokens.scss" as *;

.sr-ticket {
  padding: $space-5 $space-6;

  &__header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    margin-bottom: $space-5;
  }

  &__title {
    font-size: 22px;
    font-weight: 600;
    letter-spacing: -0.02em;
    color: $color-ink-strong;
    margin: 0;
  }

  &__scroll {
    overflow-x: auto;
  }

  &__table {
    min-width: 1210px;
  }

  &__pager {
    margin-top: $space-4;
    justify-content: flex-end;
  }
}
</style>
