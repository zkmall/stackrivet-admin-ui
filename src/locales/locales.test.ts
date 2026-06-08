import { describe, expect, it } from "vitest";
import enUS from "./en-US";
import zhCN from "./zh-CN";

type LocaleTree = Record<string, unknown>;

function flattenKeys(tree: LocaleTree, prefix = ""): string[] {
  return Object.entries(tree).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      return flattenKeys(value as LocaleTree, path);
    }
    return [path];
  });
}

describe("locale message catalogs", () => {
  it("keeps zh-CN and en-US keys aligned", () => {
    const enKeys = flattenKeys(enUS).sort();
    const zhKeys = flattenKeys(zhCN).sort();

    expect(zhKeys).toEqual(enKeys);
  });
});
