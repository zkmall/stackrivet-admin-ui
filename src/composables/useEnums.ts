import { useI18n } from "vue-i18n";

/**
 * Localized labels for backend enum *values* (the value sent to the server stays
 * the raw code — only the displayed label is translated). Used for both select /
 * radio options and the table tags that mirror them, so a filter and its column
 * never disagree.
 *
 * `enumLabel(group, value)` resolves `enums.<group>.<value>`; if the key is
 * missing (an unknown/legacy value) it falls back to the raw value rather than
 * leaking a `enums.foo.bar` key into the UI.
 */
export function useEnums() {
  const { t, te } = useI18n();

  const enumLabel = (group: string, value: string | null | undefined): string => {
    if (value === null || value === undefined || value === "") return "—";
    const key = `enums.${group}.${value}`;
    return te(key) ? t(key) : String(value);
  };

  // active / disabled / locked reuse the existing common.status* keys so there is
  // a single source for those three across filters, drawers and table tags.
  const statusLabel = (s: string | null | undefined): string => {
    if (s === "active") return t("common.statusActive");
    if (s === "disabled") return t("common.statusDisabled");
    if (s === "locked") return t("common.statusLocked");
    return s == null || s === "" ? "—" : String(s);
  };

  return { enumLabel, statusLabel };
}
