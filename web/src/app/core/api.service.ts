import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { ApprovalRequest, Notification, RequestActionHistory, RequestStatus, Role, User, Workflow, WorkflowHistory, WorkflowStep } from './models';

const API_URL = environment.apiUrl;

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(private readonly http: HttpClient) {}

  workflows() {
    return this.http.get<Workflow[]>(`${API_URL}/workflows`);
  }

  createWorkflow(input: { name: string; description?: string; steps: WorkflowStep[] }) {
    return this.http.post<Workflow>(`${API_URL}/workflows`, input);
  }

  updateWorkflowStatus(id: string, status: Workflow['status'], reason?: string) {
    return this.http.patch<Workflow>(`${API_URL}/workflows/${id}/status`, { status, reason });
  }

  workflowHistory(id: string) {
    return this.http.get<WorkflowHistory[]>(`${API_URL}/workflows/${id}/history`);
  }

  createUser(input: { name: string; email: string; password: string; role: Role }) {
    return this.http.post<User>(`${API_URL}/auth/users`, input);
  }

  users() {
    return this.http.get<User[]>(`${API_URL}/auth/users`);
  }

  updateUser(id: string, input: { name: string; email: string; role: Role }) {
    return this.http.put<User>(`${API_URL}/auth/users/${id}`, input);
  }

  updateMe(input: { name: string; email: string; description?: string; avatarUrl?: string | null }) {
    return this.http.put<User>(`${API_URL}/auth/me`, input);
  }

  requestPasswordReset(email: string) {
    return this.http.post<{ message: string; resetUrl: string | null }>(`${API_URL}/auth/password-reset/request`, { email });
  }

  resetPassword(input: { token: string; password: string }) {
    return this.http.post<{ message: string }>(`${API_URL}/auth/password-reset/confirm`, input);
  }

  deleteUser(id: string) {
    return this.http.delete<void>(`${API_URL}/auth/users/${id}`);
  }

  requests(filters: { status?: RequestStatus | 'All'; workflowId?: string }) {
    let params = new HttpParams();
    if (filters.status && filters.status !== 'All') {
      params = params.set('status', filters.status);
    }
    if (filters.workflowId) {
      params = params.set('workflowId', filters.workflowId);
    }
    return this.http.get<ApprovalRequest[]>(`${API_URL}/requests`, { params });
  }

  createRequest(input: { workflowId: string; title: string; payload: object; submit: boolean }) {
    return this.http.post<ApprovalRequest>(`${API_URL}/requests`, input);
  }

  updateRequest(id: string, input: { title: string; payload: object }) {
    return this.http.put<ApprovalRequest>(`${API_URL}/requests/${id}`, input);
  }

  submitRequest(id: string) {
    return this.http.post<ApprovalRequest>(`${API_URL}/requests/${id}/submit`, {});
  }

  approve(id: string, comments: string) {
    return this.http.post<ApprovalRequest>(`${API_URL}/requests/${id}/approve`, { comments });
  }

  reject(id: string, comments: string) {
    return this.http.post<ApprovalRequest>(`${API_URL}/requests/${id}/reject`, { comments });
  }

  sendBack(id: string, comments: string) {
    return this.http.post<ApprovalRequest>(`${API_URL}/requests/${id}/send-back`, { comments });
  }

  requestHistory(id: string) {
    return this.http.get<RequestActionHistory[]>(`${API_URL}/requests/${id}/history`);
  }

  deleteRequest(id: string) {
    return this.http.delete<void>(`${API_URL}/requests/${id}`);
  }

  notifications() {
    return this.http.get<Notification[]>(`${API_URL}/notifications`);
  }

  markNotificationRead(id: string) {
    return this.http.patch<void>(`${API_URL}/notifications/${id}/read`, {});
  }
}
