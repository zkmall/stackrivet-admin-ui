import { apiClient, type PageResponse } from "./client";

/** Mirrors com.stackrivet.asset.vo.AssetResponse. */
export interface AssetVo {
  id: string;
  ownerId: string;
  storageBackend: string;
  bucket: string;
  objectKey: string;
  originalName: string;
  mimeType: string;
  extension: string | null;
  sizeBytes: number;
  visibility: "private" | "public";
  bizType: string | null;
  refId: string | null;
  status: string;
  createdAt: string | null;
}

/** Mirrors com.stackrivet.asset.vo.AssetUploadResponse. */
export interface AssetUploadVo {
  assetId: string;
  downloadUrl: string;
  expiresInSeconds: number;
}

/** Mirrors com.stackrivet.asset.vo.AssetSignedUrlResponse. */
export interface AssetSignedUrlVo {
  downloadUrl: string;
  expiresInSeconds: number;
}

export interface AssetListQuery {
  bizType?: string;
  refId?: string;
  mimeType?: string;
  page?: number;
  pageSize?: number;
}

export function listAssets(query: AssetListQuery = {}): Promise<PageResponse<AssetVo>> {
  return apiClient.get<unknown, PageResponse<AssetVo>>("/assets", { params: query });
}

export function getAsset(id: string): Promise<AssetVo> {
  return apiClient.get<unknown, AssetVo>(`/assets/${id}`);
}

/**
 * multipart/form-data upload. The browser sets the multipart boundary; we must
 * NOT force a JSON Content-Type here, so the per-call header overrides the
 * client default.
 */
export function uploadAsset(
  file: File,
  opts: { bizType?: string; visibility?: "private" | "public" } = {}
): Promise<AssetUploadVo> {
  const form = new FormData();
  form.append("file", file);
  if (opts.bizType) form.append("bizType", opts.bizType);
  if (opts.visibility) form.append("visibility", opts.visibility);
  return apiClient.post<unknown, AssetUploadVo>("/assets/upload", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
}

export function signedDownloadUrl(id: string): Promise<AssetSignedUrlVo> {
  return apiClient.get<unknown, AssetSignedUrlVo>(`/assets/${id}/download`);
}

export function deleteAsset(id: string): Promise<void> {
  return apiClient.delete<unknown, void>(`/assets/${id}`);
}

// --------------------------------------------------------------- capabilities

/** Mirrors com.stackrivet.asset.vo.AssetCapabilitiesResponse. */
export interface AssetCapabilitiesVo {
  storageBackend: string; // "local" | "s3" | "aliyun_oss"
  maxFileSize: number; // bytes · single cap UploadPolicy enforces for every path
  supportsPresignedUpload: boolean; // large-file single-PUT direct upload (S3/OSS only)
  supportsMultipartUpload: boolean; // chunked direct upload (S3/OSS only)
}

/** Queried before an upload so the UI picks a path the active backend supports. */
export function getAssetCapabilities(): Promise<AssetCapabilitiesVo> {
  return apiClient.get<unknown, AssetCapabilitiesVo>("/assets/capabilities");
}

// ----------------------------------------------- presigned single-PUT (large)

export interface PresignUploadReq {
  filename: string;
  contentType: string;
  sizeBytes: number;
  bizType?: string;
  refId?: string;
  visibility?: "private" | "public";
  bucket?: string;
}

/** Mirrors com.stackrivet.asset.vo.PresignUploadResponse. */
export interface PresignUploadVo {
  assetId: string;
  uploadUrl: string;
  requiredHeaders: Record<string, string>;
  expiresInSeconds: number;
}

/** Step 1 of a direct upload: mint a presigned PUT URL (pending asset). */
export function presignUpload(req: PresignUploadReq): Promise<PresignUploadVo> {
  return apiClient.post<unknown, PresignUploadVo>("/assets/presign-upload", req);
}

/** Step 3 of a direct upload: verify the object landed and flip the asset active. */
export function completeUpload(id: string): Promise<AssetVo> {
  return apiClient.post<unknown, AssetVo>(`/assets/${id}/complete`);
}

// --------------------------------------------------- multipart (chunked, huge)

export interface MultipartInitReq extends PresignUploadReq {
  partCount: number;
}

/** Mirrors com.stackrivet.asset.vo.MultipartInitResponse.PartUrl. */
export interface MultipartPartUrl {
  partNumber: number;
  url: string;
}

/** Mirrors com.stackrivet.asset.vo.MultipartInitResponse. */
export interface MultipartInitVo {
  assetId: string;
  uploadId: string;
  parts: MultipartPartUrl[];
  expiresInSeconds: number;
}

export function initMultipart(req: MultipartInitReq): Promise<MultipartInitVo> {
  return apiClient.post<unknown, MultipartInitVo>("/assets/multipart", req);
}

/** Mirrors com.stackrivet.asset.dto.MultipartCompleteRequest.Part. */
export interface MultipartCompletePart {
  partNumber: number;
  etag: string;
}

export function completeMultipart(
  id: string,
  body: { uploadId: string; parts: MultipartCompletePart[] }
): Promise<AssetVo> {
  return apiClient.post<unknown, AssetVo>(`/assets/${id}/multipart/complete`, body);
}

export function abortMultipart(id: string, uploadId: string): Promise<void> {
  return apiClient.post<unknown, void>(`/assets/${id}/multipart/abort`, { uploadId });
}

// ----------------------------------------------- raw PUT to a presigned URL

/**
 * Uploads bytes directly to a presigned PUT URL minted by the storage backend
 * (S3 / Aliyun OSS). Bypasses {@link apiClient} on purpose: no Authorization
 * header, no `/api/v1` baseURL and no R-envelope — the URL carries its own
 * short-lived signature, so the bytes go straight to the object store and never
 * transit the app server.
 *
 * Returns the object-store ETag, which a multipart upload needs to complete.
 * The bucket's CORS policy must expose the `ETag` response header for the
 * multipart path to work from a browser.
 */
export async function putToPresignedUrl(
  url: string,
  body: Blob,
  headers: Record<string, string> = {}
): Promise<string | null> {
  const res = await fetch(url, { method: "PUT", headers, body });
  if (!res.ok) {
    throw new Error(`Direct upload PUT failed (HTTP ${res.status})`);
  }
  return res.headers.get("ETag");
}
