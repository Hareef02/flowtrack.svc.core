export type Role = 'Admin' | 'Manager' | 'Employee' | 'HR';
export type RequestStatus = 'Draft' | 'Submitted' | 'Pending' | 'Approved' | 'Rejected' | 'SentBack';
export type RequestAction = 'Created' | 'Submitted' | 'Approved' | 'Rejected' | 'SentBack';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  description?: string | null;
  avatarUrl?: string | null;
}

export interface WorkflowStepInput {
  name: string;
  approverRole: Role;
}

export interface RequestActionHistory {
  id: string;
  requestId: string;
  actorName: string;
  actorRole: Role;
  action: RequestAction;
  fromStatus: RequestStatus | null;
  toStatus: RequestStatus;
  comments: string | null;
  stepOrder: number | null;
  createdAt: string;
}
