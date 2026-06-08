import { apiClient, type PageResponse } from "./client";

/** Mirrors com.stackrivet.generator.vo.DatabaseTableVo. */
export interface DatabaseTableVo {
  tableName: string;
  tableComment: string | null;
}

/** Mirrors com.stackrivet.generator.vo.GenColumnVo. */
export interface GenColumnVo {
  id: string;
  columnName: string;
  columnType: string;
  javaType: string;
  tsType: string;
  fieldName: string;
  fieldLabel: string | null;
  primaryKey: boolean;
  nullable: boolean;
  listVisible: boolean;
  formVisible: boolean;
  queryEnabled: boolean;
  queryType: string;
  controlType: string | null;
  dictCode: string | null;
  validationRules: string | null;
  sortOrder: number;
}

/** Mirrors com.stackrivet.generator.vo.GenTableVo. */
export interface GenTableVo {
  id: string;
  tableName: string;
  tableComment: string | null;
  className: string;
  moduleName: string;
  featureName: string;
  packageName: string;
  templateType: string;
  author: string | null;
  status: string;
  createdAt: string | null;
  updatedAt: string | null;
  columns: GenColumnVo[];
}

/** Mirrors com.stackrivet.generator.vo.GenPreviewVo. */
export interface GenPreviewVo {
  path: string;
  fileType: string;
  status: "CREATE" | "OVERWRITE" | "SKIP";
}

/** Mirrors com.stackrivet.generator.vo.GenApplyResultVo. */
export interface GenApplyResultVo {
  applied: number;
  skipped: number;
  files: GenPreviewVo[];
}

/** Mirrors com.stackrivet.generator.vo.GenHistoryVo. */
export interface GenHistoryVo {
  id: string;
  genTableId: string;
  action: string;
  operatorId: string | null;
  fileCount: number;
  createdAt: string | null;
}

export interface GenColumnConfigPayload {
  columnName: string;
  fieldLabel?: string | null;
  listVisible?: boolean;
  formVisible?: boolean;
  queryEnabled?: boolean;
  queryType?: string;
  controlType?: string | null;
  dictCode?: string | null;
  validationRules?: string | null;
  sortOrder?: number;
}

export interface GenTableImportPayload {
  tableName: string;
  stripPrefix?: string;
  moduleName?: string;
  packageName?: string;
  author?: string;
  overwrite?: boolean;
}

export interface GenTableUpdatePayload {
  className?: string;
  moduleName?: string;
  featureName?: string;
  packageName?: string;
  author?: string;
  status?: string;
  columns?: GenColumnConfigPayload[];
}

export function listDatabaseTables(
  query: { page?: number; pageSize?: number; keyword?: string } = {}
): Promise<PageResponse<DatabaseTableVo>> {
  return apiClient.get<unknown, PageResponse<DatabaseTableVo>>("/generator/database-tables", {
    params: query,
  });
}

export function importTable(payload: GenTableImportPayload): Promise<GenTableVo> {
  return apiClient.post<unknown, GenTableVo>("/generator/tables/import", payload);
}

export function listGenTables(
  query: { keyword?: string; status?: string; page?: number; pageSize?: number } = {}
): Promise<PageResponse<GenTableVo>> {
  return apiClient.get<unknown, PageResponse<GenTableVo>>("/generator/tables", { params: query });
}

export function getGenTable(id: string): Promise<GenTableVo> {
  return apiClient.get<unknown, GenTableVo>("/generator/tables/" + id);
}

export function updateGenTable(id: string, payload: GenTableUpdatePayload): Promise<GenTableVo> {
  return apiClient.put<unknown, GenTableVo>("/generator/tables/" + id, payload);
}

export function previewGen(id: string): Promise<GenPreviewVo[]> {
  return apiClient.post<unknown, GenPreviewVo[]>("/generator/tables/" + id + "/preview");
}

export function applyGen(id: string, overwrite = false): Promise<GenApplyResultVo> {
  return apiClient.post<unknown, GenApplyResultVo>("/generator/tables/" + id + "/apply", null, {
    params: { overwrite },
  });
}

export function genHistory(
  id: string,
  query: { page?: number; pageSize?: number } = {}
): Promise<PageResponse<GenHistoryVo>> {
  return apiClient.get<unknown, PageResponse<GenHistoryVo>>(
    "/generator/tables/" + id + "/history",
    {
      params: query,
    }
  );
}

export function listTemplates(): Promise<string[]> {
  return apiClient.get<unknown, string[]>("/generator/templates");
}
