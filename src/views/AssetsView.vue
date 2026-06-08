<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { useRevalidateOnReturn } from "@/composables/useRevalidateOnReturn";
import { ElMessage, ElMessageBox } from "element-plus";
import { useAuthStore } from "@/stores/auth";
import {
  listAssets,
  uploadAsset,
  signedDownloadUrl,
  deleteAsset,
  getAssetCapabilities,
  presignUpload,
  completeUpload,
  initMultipart,
  completeMultipart,
  abortMultipart,
  putToPresignedUrl,
  type AssetVo,
  type AssetListQuery,
  type AssetCapabilitiesVo,
  type MultipartCompletePart,
} from "@/api/asset";
import { useI18n } from "vue-i18n";

const auth = useAuthStore();
const can = (p: string) => auth.hasPermission(p);
const { t } = useI18n();

const loading = ref(false);
const uploading = ref(false);
const assets = ref<AssetVo[]>([]);
const total = ref(0);

const query = reactive<AssetListQuery>({
  bizType: "",
  mimeType: "",
  page: 1,
  pageSize: 20,
});

async function loadAssets() {
  loading.value = true;
  try {
    const res = await listAssets({
      bizType: query.bizType?.trim() || undefined,
      mimeType: query.mimeType?.trim() || undefined,
      page: query.page,
      pageSize: query.pageSize,
    });
    assets.value = res.items;
    total.value = res.total;
  } catch (err) {
    ElMessage.error((err as Error).message ?? t("assets.toastLoadFailed"));
  } finally {
    loading.value = false;
  }
}

function resetQuery() {
  query.bizType = "";
  query.mimeType = "";
  query.page = 1;
  loadAssets();
}

function onPageChange(next: number) {
  query.page = next;
  loadAssets();
}

function onPageSizeChange(next: number) {
  query.pageSize = next;
  query.page = 1;
  loadAssets();
}

// -------------------------------------------------------------- upload

// Files at/below this stream through the app server (transit) on EVERY backend —
// no object-store CORS needed, so small uploads work even before the bucket is
// CORS-configured. Larger files on S3/OSS upload straight to the object store.
const TRANSIT_MAX = 8 * 1024 * 1024; // 8 MB
// Multipart chunk size for the large-file direct path.
const PART_SIZE = 8 * 1024 * 1024; // 8 MB

const fileInput = ref<HTMLInputElement | null>(null);
const uploadHint = ref(""); // transient progress label shown on the button

function triggerUpload() {
  fileInput.value?.click();
}

async function onFileChosen(ev: Event) {
  const input = ev.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  uploading.value = true;
  uploadHint.value = "";
  try {
    // Ask the backend what it supports before choosing a path: the Local adapter
    // only does transit upload, while S3 / OSS also do presigned-direct + multipart.
    const caps = await getAssetCapabilities();
    if (file.size > caps.maxFileSize) {
      ElMessage.warning(t("assets.tooLarge", { max: fmtSize(caps.maxFileSize) }));
      return;
    }
    const assetId = await routeUpload(file, caps);
    ElMessage.success(t("assets.uploaded", { id: assetId }));
    query.page = 1;
    await loadAssets();
  } catch (err) {
    ElMessage.error((err as Error).message ?? t("assets.toastUploadFailed"));
  } finally {
    uploading.value = false;
    uploadHint.value = "";
    // reset the native input so re-selecting the same file fires change again
    if (fileInput.value) fileInput.value.value = "";
  }
}

/** Routes a file to the upload path the active backend supports, by size. */
async function routeUpload(file: File, caps: AssetCapabilitiesVo): Promise<string> {
  const canDirect = caps.supportsPresignedUpload || caps.supportsMultipartUpload;
  // Small files — and every file on the transit-only Local backend — stream through
  // the app server. No object-store CORS needed, so these work out of the box.
  if (!canDirect || file.size <= TRANSIT_MAX) {
    const res = await uploadAsset(file, { bizType: "admin.manual" });
    return res.assetId;
  }
  // Large files on S3 / OSS go straight to the object store; this needs
  // the bucket's CORS to allow PUT and expose the ETag header (see ops docs).
  if (caps.supportsMultipartUpload) {
    return uploadMultipart(file);
  }
  return uploadPresignedSingle(file);
}

/** Large-file path: mint a presigned PUT, upload straight to storage, complete. */
async function uploadPresignedSingle(file: File): Promise<string> {
  uploadHint.value = t("assets.uploadingDirect");
  const res = await presignUpload({
    filename: file.name,
    contentType: file.type || "application/octet-stream",
    sizeBytes: file.size,
    bizType: "admin.manual",
  });
  await putToPresignedUrl(res.uploadUrl, file, res.requiredHeaders);
  const asset = await completeUpload(res.assetId);
  return asset.id;
}

/** Huge-file path: slice into parts, PUT each to its presigned URL, complete. */
async function uploadMultipart(file: File): Promise<string> {
  const partCount = Math.ceil(file.size / PART_SIZE);
  const init = await initMultipart({
    filename: file.name,
    contentType: file.type || "application/octet-stream",
    sizeBytes: file.size,
    partCount,
    bizType: "admin.manual",
  });
  try {
    const parts: MultipartCompletePart[] = [];
    for (const part of init.parts) {
      const start = (part.partNumber - 1) * PART_SIZE;
      const chunk = file.slice(start, Math.min(start + PART_SIZE, file.size));
      const etag = await putToPresignedUrl(part.url, chunk);
      if (!etag) throw new Error(t("assets.missingEtag"));
      parts.push({ partNumber: part.partNumber, etag });
      uploadHint.value = t("assets.uploadingPart", { done: parts.length, total: init.parts.length });
    }
    const asset = await completeMultipart(init.assetId, { uploadId: init.uploadId, parts });
    return asset.id;
  } catch (e) {
    // Best-effort: discard the pending upload so it doesn't linger as a dangling asset.
    try {
      await abortMultipart(init.assetId, init.uploadId);
    } catch {
      /* abort is best-effort */
    }
    throw e;
  }
}

// -------------------------------------------------------------- download

async function onDownload(row: AssetVo) {
  try {
    const res = await signedDownloadUrl(row.id);
    // The Local adapter returns a stackrivet-local:// scheme that the browser
    // can't open directly; rewrite it to the in-app /local-stream loopback.
    const url = toBrowserUrl(res.downloadUrl);
    window.open(url, "_blank", "noopener");
  } catch (err) {
    ElMessage.error((err as Error).message ?? t("assets.toastDownloadFailed"));
  }
}

/**
 * stackrivet-local://<bucket>/<objectKey>?expiresAt=<n>
 *   → /api/v1/assets/local-stream/<bucket>/<objectKey>?expiresAt=<n>
 * S3 / Aliyun adapters return real https URLs which pass through unchanged.
 */
function toBrowserUrl(signed: string): string {
  const scheme = "stackrivet-local://";
  if (!signed.startsWith(scheme)) return signed;
  return "/api/v1/assets/local-stream/" + signed.slice(scheme.length);
}

// -------------------------------------------------------------- delete

async function onDelete(row: AssetVo) {
  try {
    await ElMessageBox.confirm(
      t("assets.deleteConfirm", { name: row.originalName }),
      t("assets.deleteTitle"),
      { type: "warning", confirmButtonText: t("common.delete"), cancelButtonText: t("common.cancel") }
    );
  } catch {
    return; // cancelled
  }
  try {
    await deleteAsset(row.id);
    ElMessage.success(t("assets.toastDeleted"));
    await loadAssets();
  } catch (err) {
    ElMessage.error((err as Error).message ?? t("assets.toastDeleteFailed"));
  }
}

// -------------------------------------------------------------- helpers

function fmtDate(iso: string | null): string {
  if (!iso) return "—";
  return iso.replace("T", " ").slice(0, 19);
}

function fmtSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function visibilityTagType(v: string): "success" | "info" {
  return v === "public" ? "success" : "info";
}

onMounted(loadAssets);
useRevalidateOnReturn(loadAssets);
</script>

<template>
  <div class="sr-assets">
    <header class="sr-assets__header">
      <div>
        <h1 class="sr-assets__title">
          {{ t("assets.title") }}
        </h1>
        <p class="sr-assets__hint">
          {{ t("assets.hint", { shown: assets.length, total }) }}
        </p>
      </div>
      <el-button
        v-if="can('asset:asset:create')"
        type="primary"
        :loading="uploading"
        @click="triggerUpload"
      >
        {{ uploading && uploadHint ? uploadHint : t("assets.uploadFile") }}
      </el-button>
      <input
        ref="fileInput"
        type="file"
        class="sr-assets__file-input"
        @change="onFileChosen"
      >
    </header>

    <div class="sr-assets__toolbar">
      <el-input
        v-model="query.bizType"
        :placeholder="t('assets.bizTypePlaceholder')"
        clearable
        :disabled="loading"
        class="sr-assets__search"
        @keyup.enter="loadAssets"
      />
      <el-input
        v-model="query.mimeType"
        :placeholder="t('assets.mimeTypePlaceholder')"
        clearable
        :disabled="loading"
        class="sr-assets__search"
        @keyup.enter="loadAssets"
      />
      <el-button
        :disabled="loading"
        @click="loadAssets"
      >
        {{ t("common.search") }}
      </el-button>
      <el-button
        :disabled="loading"
        @click="resetQuery"
      >
        {{ t("common.reset") }}
      </el-button>
    </div>

    <div class="sr-assets__scroll">
      <el-table
        v-loading="loading"
        :data="assets"
        stripe
        class="sr-assets__table"
        :empty-text="t('assets.empty')"
      >
        <el-table-column
          prop="originalName"
          :label="t('assets.colName')"
          min-width="200"
          show-overflow-tooltip
        />
        <el-table-column
          prop="mimeType"
          :label="t('assets.colType')"
          width="200"
          show-overflow-tooltip
        />
        <el-table-column
          :label="t('assets.colSize')"
          width="110"
        >
          <template #default="{ row }">
            <span class="sr-assets__num">{{ fmtSize(row.sizeBytes) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          :label="t('assets.colVisibility')"
          width="120"
        >
          <template #default="{ row }">
            <el-tag
              :type="visibilityTagType(row.visibility)"
              size="small"
              disable-transitions
            >
              {{ row.visibility === 'public' ? t('assets.visibilityPublic') : t('assets.visibilityPrivate') }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          prop="bizType"
          :label="t('assets.colBizType')"
          width="150"
        >
          <template #default="{ row }">
            {{ row.bizType ?? "—" }}
          </template>
        </el-table-column>
        <el-table-column
          :label="t('common.createdAt')"
          width="180"
        >
          <template #default="{ row }">
            <span class="sr-assets__num">{{ fmtDate(row.createdAt) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          :label="t('common.actions')"
          width="180"
          fixed="right"
        >
          <template #default="{ row }">
            <el-button
              link
              type="primary"
              @click="onDownload(row)"
            >
              {{ t("assets.download") }}
            </el-button>
            <el-button
              v-if="can('asset:asset:delete')"
              link
              type="danger"
              @click="onDelete(row)"
            >
              {{ t("common.delete") }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div class="sr-assets__pager">
      <el-pagination
        :current-page="query.page"
        :page-size="query.pageSize"
        :total="total"
        :page-sizes="[10, 20, 50, 100]"
        layout="total, sizes, prev, pager, next"
        background
        @current-change="onPageChange"
        @size-change="onPageSizeChange"
      />
    </div>
  </div>
</template>

<style lang="scss" scoped>
@use "@/styles/tokens.scss" as *;

.sr-assets {
  padding: $space-5 $space-6;

  &__header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    margin-bottom: $space-5;
  }
  &__title {
    font-size: $font-size-heading-lg;
    font-weight: $font-weight-semibold;
    letter-spacing: -0.02em;
    color: $color-ink-strong;
    margin: 0;
  }
  &__hint {
    color: $color-ink-mute;
    margin: $space-1 0 0;
    font-size: $font-size-body-sm;
  }
  &__file-input {
    display: none;
  }
  &__toolbar {
    display: flex;
    gap: $space-3;
    margin-bottom: $space-4;
  }
  &__search { max-width: 280px; }
  &__num {
    font-variant-numeric: tabular-nums;
  }
  &__scroll {
    overflow-x: auto;
    border: 1px solid $color-hairline;
    border-radius: $radius-lg;
  }
  &__table {
    min-width: 1140px;
  }
  &__pager {
    margin-top: $space-4;
    display: flex;
    justify-content: flex-end;
  }
}
</style>
