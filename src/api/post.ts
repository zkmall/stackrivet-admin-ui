import { apiClient, type PageResponse } from "./client";

/** Mirrors com.stackrivet.system.post.vo.PostResponse. */
export interface PostVo {
  id: string;
  code: string;
  name: string;
  sortOrder: number;
  status: string;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface PostListQuery {
  keyword?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface PostCreatePayload {
  code: string;
  name: string;
  sortOrder?: number;
  status?: string;
}

export interface PostUpdatePayload {
  name?: string;
  sortOrder?: number;
  status?: string;
}

export function listPosts(query: PostListQuery = {}): Promise<PageResponse<PostVo>> {
  return apiClient.get<unknown, PageResponse<PostVo>>("/posts", { params: query });
}

export function createPost(payload: PostCreatePayload): Promise<PostVo> {
  return apiClient.post<unknown, PostVo>("/posts", payload);
}

export function updatePost(id: string, payload: PostUpdatePayload): Promise<PostVo> {
  return apiClient.put<unknown, PostVo>(`/posts/${id}`, payload);
}

export function deletePost(id: string): Promise<void> {
  return apiClient.delete<unknown, void>(`/posts/${id}`);
}
