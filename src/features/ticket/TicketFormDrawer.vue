<script setup lang="ts">
import { reactive, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import type { FormInstance, FormRules } from "element-plus";
import {
  getTicket,
  createTicket,
  updateTicket,
  type TicketPayload,
} from "@/api/ticket.api";
import { useDictOptions } from "@/composables/useDict";

// Generated create/update drawer for Demo ticket table for code-generator e2e (single-crud 1.0.0).
// i18n: title + field labels are LOCAL (translate the zh-CN block); the drawer
// title, required-message, placeholders and Cancel / Save fall back to the global
// common.* keys, so the chrome switches language out of the box.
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
    },
  },
});

const props = defineProps<{ visible: boolean; id: string | null }>();
const emit = defineEmits<{ (e: "update:visible", v: boolean): void; (e: "saved"): void }>();

const submitting = ref(false);
const formRef = ref<FormInstance>();
const form = reactive<TicketPayload>({});
// Options for status load from dictionary "ticket_status".
const statusOptions = useDictOptions("ticket_status");

// Real validation, derived from NOT NULL columns — the asterisk is backed by an
// actual rule, so Save is blocked (not just decorated) when a required field is empty.
const rules: FormRules = {
  title: [{ required: true, message: t("common.requiredField", { field: t("f.title") }), trigger: "blur" }],
  priority: [{ required: true, message: t("common.requiredField", { field: t("f.priority") }), trigger: "blur" }],
  urgent: [{ required: true, message: t("common.requiredField", { field: t("f.urgent") }), trigger: "change" }],
  status: [{ required: true, message: t("common.requiredField", { field: t("f.status") }), trigger: "change" }],
};

function reset() {
  form.title = undefined;
  form.description = undefined;
  form.priority = undefined;
  form.amount = undefined;
  form.urgent = undefined;
  form.dueOn = undefined;
  form.status = undefined;
  formRef.value?.clearValidate();
}

watch(
  () => props.visible,
  async (v) => {
    if (!v) return;
    reset();
    if (props.id) {
      const data = await getTicket(props.id);
      form.title = data.title ?? undefined;
      form.description = data.description ?? undefined;
      form.priority = data.priority ?? undefined;
      form.amount = data.amount ?? undefined;
      form.urgent = data.urgent ?? undefined;
      form.dueOn = data.dueOn ?? undefined;
      form.status = data.status ?? undefined;
    }
  },
);

async function submit() {
  if (formRef.value) {
    const valid = await formRef.value.validate().then(() => true).catch(() => false);
    if (!valid) return;
  }
  submitting.value = true;
  try {
    if (props.id) await updateTicket(props.id, { ...form });
    else await createTicket({ ...form });
    emit("saved");
    close();
  } finally {
    submitting.value = false;
  }
}

function close() {
  emit("update:visible", false);
}
</script>

<template>
  <el-drawer
    :model-value="visible"
    :title="id ? t('common.editTitle', { name: t('title') }) : t('common.createTitle', { name: t('title') })"
    size="480px"
    class="sr-ticket-form"
    @update:model-value="close"
  >
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
    >
      <el-form-item
        :label="t('f.title')"
        prop="title"
      >
        <el-input
          v-model="form.title"
          :placeholder="t('common.enterPlaceholder', { field: t('f.title') })"
        />
      </el-form-item>
      <el-form-item
        :label="t('f.description')"
        prop="description"
      >
        <el-input
          v-model="form.description"
          type="textarea"
          :rows="3"
          :placeholder="t('common.enterPlaceholder', { field: t('f.description') })"
        />
      </el-form-item>
      <el-form-item
        :label="t('f.priority')"
        prop="priority"
      >
        <el-input-number
          v-model="form.priority"
          :controls="false"
          class="sr-ticket-form__full"
          :placeholder="t('common.enterPlaceholder', { field: t('f.priority') })"
        />
      </el-form-item>
      <el-form-item
        :label="t('f.amount')"
        prop="amount"
      >
        <el-input
          v-model="form.amount"
          inputmode="decimal"
          :placeholder="t('common.enterPlaceholder', { field: t('f.amount') })"
        />
      </el-form-item>
      <el-form-item
        :label="t('f.urgent')"
        prop="urgent"
      >
        <el-switch v-model="form.urgent" />
      </el-form-item>
      <el-form-item
        :label="t('f.dueOn')"
        prop="dueOn"
      >
        <el-date-picker
          v-model="form.dueOn"
          type="date"
          value-format="YYYY-MM-DD"
          class="sr-ticket-form__full"
          :placeholder="t('common.selectPlaceholder', { field: t('f.dueOn') })"
        />
      </el-form-item>
      <el-form-item
        :label="t('f.status')"
        prop="status"
      >
        <el-select
          v-model="form.status"
          :placeholder="t('common.selectPlaceholder', { field: t('f.status') })"
          class="sr-ticket-form__full"
        >
          <el-option
            v-for="opt in statusOptions"
            :key="opt.value"
            :label="opt.label"
            :value="opt.value"
          />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="close">
        {{ t("common.cancel") }}
      </el-button>
      <el-button
        type="primary"
        :loading="submitting"
        @click="submit"
      >
        {{ t("common.save") }}
      </el-button>
    </template>
  </el-drawer>
</template>

<style lang="scss" scoped>
.sr-ticket-form__full {
  width: 100%;
}
</style>
