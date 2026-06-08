import { apiClient, type PageResponse } from "@/api/client";

/** Mirrors com.stackrivet.ticket.vo.TicketResponse. Generated (single-crud 1.0.0). */
export interface TicketVo {
  id: string | null;
  tenantId: string | null;
  title: string | null;
  description: string | null;
  priority: number | null;
  amount: string | null;
  urgent: boolean | null;
  dueOn: string | null;
  status: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  createdBy: string | null;
  updatedBy: string | null;
  deleted: boolean | null;
  deletedAt: string | null;
}

export interface TicketQuery {
  page?: number;
  pageSize?: number;
}

export interface TicketPayload {
  title?: string;
  description?: string;
  priority?: number;
  amount?: string;
  urgent?: boolean;
  dueOn?: string;
  status?: string;
}

const BASE = "/tickets";

export function listTicket(query: TicketQuery = {}): Promise<PageResponse<TicketVo>> {
  return apiClient.get<unknown, PageResponse<TicketVo>>(BASE, { params: query });
}

export function getTicket(id: string): Promise<TicketVo> {
  return apiClient.get<unknown, TicketVo>(BASE + "/" + id);
}

export function createTicket(payload: TicketPayload): Promise<TicketVo> {
  return apiClient.post<unknown, TicketVo>(BASE, payload);
}

export function updateTicket(id: string, payload: TicketPayload): Promise<TicketVo> {
  return apiClient.put<unknown, TicketVo>(BASE + "/" + id, payload);
}

export function deleteTicket(id: string): Promise<void> {
  return apiClient.delete<unknown, void>(BASE + "/" + id);
}
