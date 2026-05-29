export type Role = 'Admin' | 'Manager' | 'Employee' | 'HR';
export type RequestStatus = 'Draft' | 'Submitted' | 'Pending' | 'Approved' | 'Rejected' | 'SentBack';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  description?: string | null;
  avatarUrl?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface WorkflowStep {
  id?: string;
  name: string;
  stepOrder?: number;
  approverRole: Role;
}

export interface Workflow {
  id: string;
  name: string;
  description?: string;
  status: string;
  created_at?: string;
  steps: WorkflowStep[];
}

export interface ApprovalRequest {
  id: string;
  workflowId: string;
  requesterId: string;
  title: string;
  payload: {
    details?: string;
    [key: string]: unknown;
  };
  status: RequestStatus;
  workflowName: string;
  requesterName: string;
  currentStepOrder: number | null;
  currentApproverRole: Role | null;
  createdAt: string;
}

export interface RequestActionHistory {
  id: string;
  requestId: string;
  actorName: string;
  actorRole: Role;
  action: 'Created' | 'Submitted' | 'Approved' | 'Rejected' | 'SentBack';
  fromStatus: RequestStatus | null;
  toStatus: RequestStatus;
  comments: string | null;
  stepOrder: number | null;
  createdAt: string;
}

export interface Notification {
  id: string;
  requestId: string;
  templateKey: string;
  subject: string;
  body: string;
  channel: string;
  readAt: string | null;
  createdAt: string;
}
