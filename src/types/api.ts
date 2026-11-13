/**
 * Backend DTO mirrors. Keep in sync with the Spring Boot responses.
 */

export type Role = 'CITIZEN' | 'OFFICER' | 'ADMIN';

export type ApplicationStatus =
  | 'DRAFT'
  | 'PAYMENT_PENDING'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'REJECTED'
  | 'REOPENED'
  | 'ESCALATED'
  | 'CLOSED';

export type GrievancePriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type Sentiment = 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';

export interface UserResponse {
  id: string;
  email: string;
  firstname: string;
  lastname: string;
  phone: string | null;
  city: string | null;
  state: string | null;
  role: Role;
  enabled: boolean;
  createdAt: string; // ISO-8601
}

export interface DepartmentResponse {
  id: string;
  name: string;
  description: string | null;
  code: string | null;
  active: boolean;
}

export interface GrievanceSummary {
  id: string;
  trackingNumber: string;
  title: string;
  status: ApplicationStatus;
  priority: GrievancePriority;
  departmentName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GrievanceResponse {
  id: string;
  trackingNumber: string;
  title: string;
  description: string;
  status: ApplicationStatus;
  priority: GrievancePriority;
  citizenId: string;
  citizenName: string | null;
  departmentId: string | null;
  departmentName: string | null;
  assignedOfficerId: string | null;
  assignedOfficerName: string | null;
  aiSuggestedDepartment: string | null;
  aiSuggestedPriority: GrievancePriority | null;
  aiSentiment: Sentiment | null;
  aiSummary: string | null;
  aiConfidence: number | null;
  aiAnalyzedAt: string | null;
  attachments: AttachmentResponse[];
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
}

export interface AttachmentResponse {
  id: string;
  filename: string;
  fileType: string | null;
  fileUrl: string;
  size: number | null;
  createdAt: string;
}

export interface StatusHistoryEntry {
  id: string;
  grievanceId: string;
  fromStatus: ApplicationStatus | null;
  toStatus: ApplicationStatus;
  changedById: string;
  changedByName: string | null;
  note: string | null;
  changedAt: string;
}

export interface RemarkResponse {
  id: string;
  grievanceId: string;
  authorId: string;
  authorName: string | null;
  authorRole: Role;
  message: string;
  internal: boolean;
  createdAt: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface AnalyticsByDepartment {
  departmentId: string;
  departmentName: string;
  total: number;
  open: number;
  resolved: number;
  avgResolutionHours: number | null;
}

export interface AnalyticsOverview {
  totalGrievances: number;
  openGrievances: number;
  resolvedGrievances: number;
  rejectedGrievances: number;
  avgResolutionHours: number | null;
  byStatus: Record<ApplicationStatus, number>;
  byPriority: Record<GrievancePriority, number>;
  byDepartment: AnalyticsByDepartment[];
}

// --- Request payloads ---

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: UserResponse;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstname: string;
  lastname: string;
  phone?: string;
  city?: string;
  state?: string;
}

export interface VerifyOtpRequest {
  email: string;
  otp: string;
}

export interface ResetPasswordRequest {
  email: string;
  otp: string;
  newPassword: string;
}

export interface GrievanceSubmitRequest {
  title: string;
  description: string;
  departmentId?: string;
  priority?: GrievancePriority;
}

export interface GrievanceStatusUpdateRequest {
  status: ApplicationStatus;
  note?: string;
  assignedOfficerId?: string;
}

export interface GrievanceRemarkRequest {
  message: string;
  internal?: boolean;
}

// --- Live notification payloads ---

export interface LiveNotification {
  id: string;
  type: 'STATUS_CHANGE' | 'ASSIGNMENT' | 'REMARK' | 'ESCALATION' | 'SYSTEM';
  title: string;
  body: string;
  grievanceId?: string;
  createdAt: string;
  read: boolean;
}
