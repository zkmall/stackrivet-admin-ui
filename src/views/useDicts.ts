import { onMounted, reactive, ref, type Ref } from "vue";
import { useRevalidateOnReturn } from "@/composables/useRevalidateOnReturn";
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from "element-plus";
import { useAuthStore } from "@/stores/auth";
import {
  listDictTypes,
  createDictType,
  updateDictType,
  deleteDictType,
  listDictItems,
  createDictItem,
  updateDictItem,
  deleteDictItem,
  type DictTypeVo,
  type DictItemVo,
  type DictTypeListQuery,
  type DictItemListQuery,
} from "@/api/dict";
import { useI18n } from "vue-i18n";

/**
 * All of the dictionaries page's data + orchestration: the type list/paging,
 * the type create/edit dialog, the items drawer, and the item create/edit form.
 * Extracted from DictsView.vue so the SFC is just template + wiring. The two
 * form template refs are owned by the component and passed in (template refs are
 * a component concern); everything the template binds is returned here unchanged.
 */
export function useDicts(
  typeFormRef: Ref<FormInstance | undefined>,
  itemFormRef: Ref<FormInstance | undefined>
) {
  const auth = useAuthStore();
  const can = (p: string) => auth.hasPermission(p);
  const { t } = useI18n();

  // -------------------------------------------------------------- types panel

  const loading = ref(false);
  const types = ref<DictTypeVo[]>([]);
  const total = ref(0);

  const query = reactive<DictTypeListQuery>({
    keyword: "",
    status: "",
    page: 1,
    pageSize: 20,
  });

  async function loadTypes() {
    loading.value = true;
    try {
      const res = await listDictTypes({
        keyword: query.keyword?.trim() || undefined,
        status: query.status || undefined,
        page: query.page,
        pageSize: query.pageSize,
      });
      types.value = res.items;
      total.value = res.total;
    } catch (err) {
      ElMessage.error((err as Error).message ?? t("dicts.toastTypeLoadFailed"));
    } finally {
      loading.value = false;
    }
  }

  function resetQuery() {
    query.keyword = "";
    query.status = "";
    query.page = 1;
    loadTypes();
  }

  function onPageChange(next: number) {
    query.page = next;
    loadTypes();
  }

  function onPageSizeChange(next: number) {
    query.pageSize = next;
    query.page = 1;
    loadTypes();
  }

  function statusTagType(s: string): "success" | "info" | "danger" {
    if (s === "active") return "success";
    if (s === "disabled") return "info";
    return "danger";
  }

  function fmtDate(value: string | null): string {
    if (!value) return "—";
    return value.replace("T", " ").slice(0, 19);
  }

  // -------------------------------------------------------------- type dialog

  const typeDialogVisible = ref(false);
  const typeDialogMode = ref<"create" | "edit">("create");
  const typeForm = reactive({
    id: "",
    code: "",
    name: "",
    status: "active",
    remark: "",
  });
  const typeRules: FormRules = {
    code: [
      { required: true, message: t("dicts.valCodeRequired"), trigger: "blur" },
      { pattern: /^[A-Za-z0-9_:-]+$/, message: t("dicts.valCodePattern"), trigger: "blur" },
      { max: 64, message: t("dicts.valCodeMax"), trigger: "blur" },
    ],
    name: [
      { required: true, message: t("dicts.valNameRequired"), trigger: "blur" },
      { max: 128, message: t("dicts.valNameMax"), trigger: "blur" },
    ],
    status: [{ required: true, message: t("dicts.valStatusRequired"), trigger: "change" }],
  };

  function openCreateType() {
    typeDialogMode.value = "create";
    typeForm.id = "";
    typeForm.code = "";
    typeForm.name = "";
    typeForm.status = "active";
    typeForm.remark = "";
    typeDialogVisible.value = true;
  }

  function openEditType(row: DictTypeVo) {
    typeDialogMode.value = "edit";
    typeForm.id = row.id;
    typeForm.code = row.code;
    typeForm.name = row.name;
    typeForm.status = row.status;
    typeForm.remark = row.remark ?? "";
    typeDialogVisible.value = true;
  }

  async function submitTypeForm() {
    if (!typeFormRef.value) return;
    const valid = await typeFormRef.value.validate().catch(() => false);
    if (!valid) return;

    try {
      if (typeDialogMode.value === "create") {
        await createDictType({
          code: typeForm.code,
          name: typeForm.name,
          status: typeForm.status,
          remark: typeForm.remark || null,
        });
        ElMessage.success(t("dicts.toastTypeCreated"));
      } else {
        await updateDictType(typeForm.id, {
          name: typeForm.name,
          status: typeForm.status,
          remark: typeForm.remark || null,
        });
        ElMessage.success(t("dicts.toastTypeUpdated"));
      }
      typeDialogVisible.value = false;
      loadTypes();
    } catch (err) {
      ElMessage.error((err as Error).message ?? t("dicts.toastSaveFailed"));
    }
  }

  async function confirmDeleteType(row: DictTypeVo) {
    try {
      await ElMessageBox.confirm(
        t("dicts.typeDeleteConfirm", { code: row.code }),
        t("dicts.deleteTitle"),
        { type: "warning", confirmButtonText: t("common.delete"), cancelButtonText: t("common.cancel") }
      );
    } catch {
      return; // user cancelled
    }
    try {
      await deleteDictType(row.id);
      ElMessage.success(t("dicts.toastTypeDeleted"));
      loadTypes();
    } catch (err) {
      // Surface server-side guard (409 has-items) inline.
      ElMessage.error((err as Error).message ?? t("dicts.toastDeleteFailed"));
    }
  }

  // -------------------------------------------------------------- items drawer

  const itemDrawerVisible = ref(false);
  const activeType = ref<DictTypeVo | null>(null);
  const items = ref<DictItemVo[]>([]);
  const itemsLoading = ref(false);
  const itemsTotal = ref(0);
  const itemsQuery = reactive<DictItemListQuery>({ page: 1, pageSize: 50 });

  async function openItems(row: DictTypeVo) {
    activeType.value = row;
    itemsQuery.page = 1;
    itemDrawerVisible.value = true;
    await loadItems();
  }

  async function loadItems() {
    if (!activeType.value) return;
    itemsLoading.value = true;
    try {
      const res = await listDictItems(activeType.value.id, {
        page: itemsQuery.page,
        pageSize: itemsQuery.pageSize,
      });
      items.value = res.items;
      itemsTotal.value = res.total;
    } catch (err) {
      ElMessage.error((err as Error).message ?? t("dicts.toastItemsLoadFailed"));
    } finally {
      itemsLoading.value = false;
    }
  }

  // -------------------------------------------------------------- item form

  const itemFormVisible = ref(false);
  const itemFormMode = ref<"create" | "edit">("create");
  const itemForm = reactive({
    id: "",
    label: "",
    value: "",
    color: "",
    sortOrder: 0,
    status: "active",
  });
  const itemRules: FormRules = {
    label: [
      { required: true, message: t("dicts.valLabelRequired"), trigger: "blur" },
      { max: 128, message: t("dicts.valLabelMax"), trigger: "blur" },
    ],
    value: [
      { required: true, message: t("dicts.valValueRequired"), trigger: "blur" },
      { max: 128, message: t("dicts.valValueMax"), trigger: "blur" },
    ],
    color: [
      {
        pattern: /^(#[0-9A-Fa-f]{3,8}|primary|success|warning|danger|info)?$/,
        message: t("dicts.valColorPattern"),
        trigger: "blur",
      },
    ],
  };

  function openCreateItem() {
    itemFormMode.value = "create";
    itemForm.id = "";
    itemForm.label = "";
    itemForm.value = "";
    itemForm.color = "";
    itemForm.sortOrder = 0;
    itemForm.status = "active";
    itemFormVisible.value = true;
  }

  function openEditItem(row: DictItemVo) {
    itemFormMode.value = "edit";
    itemForm.id = row.id;
    itemForm.label = row.label;
    itemForm.value = row.value;
    itemForm.color = row.color ?? "";
    itemForm.sortOrder = row.sortOrder;
    itemForm.status = row.status;
    itemFormVisible.value = true;
  }

  async function submitItemForm() {
    if (!itemFormRef.value || !activeType.value) return;
    const valid = await itemFormRef.value.validate().catch(() => false);
    if (!valid) return;
    try {
      if (itemFormMode.value === "create") {
        await createDictItem(activeType.value.id, {
          label: itemForm.label,
          value: itemForm.value,
          color: itemForm.color || null,
          sortOrder: itemForm.sortOrder,
          status: itemForm.status,
        });
        ElMessage.success(t("dicts.toastItemCreated"));
      } else {
        await updateDictItem(itemForm.id, {
          label: itemForm.label,
          color: itemForm.color || null,
          sortOrder: itemForm.sortOrder,
          status: itemForm.status,
        });
        ElMessage.success(t("dicts.toastItemUpdated"));
      }
      itemFormVisible.value = false;
      loadItems();
    } catch (err) {
      ElMessage.error((err as Error).message ?? t("dicts.toastSaveFailed"));
    }
  }

  async function confirmDeleteItem(row: DictItemVo) {
    try {
      await ElMessageBox.confirm(t("dicts.itemDeleteConfirm", { label: row.label, value: row.value }), t("dicts.deleteTitle"), {
        type: "warning",
        confirmButtonText: t("common.delete"),
        cancelButtonText: t("common.cancel"),
      });
    } catch {
      return;
    }
    try {
      await deleteDictItem(row.id);
      ElMessage.success(t("dicts.toastItemDeleted"));
      loadItems();
    } catch (err) {
      ElMessage.error((err as Error).message ?? t("dicts.toastDeleteFailed"));
    }
  }

  function itemColorPreview(color: string | null): string {
    if (!color) return "—";
    return color;
  }

  onMounted(loadTypes);
  useRevalidateOnReturn(loadTypes);

  return {
    // i18n + permissions
    can,
    t,
    // types panel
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
    // type dialog
    typeDialogVisible,
    typeDialogMode,
    typeForm,
    typeRules,
    openCreateType,
    openEditType,
    submitTypeForm,
    confirmDeleteType,
    // items drawer
    itemDrawerVisible,
    activeType,
    items,
    itemsLoading,
    itemsTotal,
    openItems,
    // item form
    itemFormVisible,
    itemFormMode,
    itemForm,
    itemRules,
    openCreateItem,
    openEditItem,
    submitItemForm,
    confirmDeleteItem,
    itemColorPreview,
  };
}
