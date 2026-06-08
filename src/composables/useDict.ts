import { ref, type Ref } from "vue";
import { listDictTypes, listDictItems, type DictItemVo } from "@/api/dict";

export interface DictOption {
  label: string;
  value: string;
}

/**
 * Resolve a dictionary's items by its type CODE into `{ label, value }` options.
 *
 * Two hops are needed (code -> type id -> items) because the items endpoint is
 * keyed by the dict type id, not its code. The returned ref fills in once both
 * calls resolve; on any failure it stays empty so a caller (e.g. a generated
 * form's `el-select`) degrades gracefully to an option-less control rather than
 * throwing. Used by code-generator output for dictCode-backed select columns.
 */
export function useDictOptions(code: string | null | undefined): Ref<DictOption[]> {
  const options = ref<DictOption[]>([]);
  if (code) {
    void (async () => {
      try {
        const types = await listDictTypes({ keyword: code, pageSize: 50 });
        const type = types.items.find((t) => t.code === code);
        if (!type) return;
        const items = await listDictItems(type.id, { pageSize: 200 });
        options.value = items.items.map((i: DictItemVo) => ({ label: i.label, value: i.value }));
      } catch {
        options.value = [];
      }
    })();
  }
  return options;
}

/**
 * Returns a formatter that maps a stored dict value to its human label for read
 * views (lists/detail). Falls back to the raw value, then an em-dash for empty.
 */
export function useDictLabel(code: string | null | undefined) {
  const options = useDictOptions(code);
  return (value: unknown): string => {
    const hit = options.value.find((o) => o.value === String(value));
    if (hit) return hit.label;
    return value === null || value === undefined || value === "" ? "—" : String(value);
  };
}
