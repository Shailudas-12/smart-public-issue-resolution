import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'CITIZEN' | 'ADMIN';

export type ComplaintStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'REJECTED';

export const COMPLAINT_CATEGORIES = [
  'Damaged Roads and Potholes',
  'Broken Streetlights',
  'Drainage Problems',
  'Damaged Public Infrastructure',
  'Fallen Trees',
  'Public Property Maintenance',
  'Other',
] as const;

export type ComplaintCategory = (typeof COMPLAINT_CATEGORIES)[number];

export interface CitizenProfile {
  uid: string;
  fullName: string;
  email: string;
  mobileNumber?: string;
  role: UserRole;
  createdAt?: Timestamp | null;
}

export interface AdminProfile {
  uid: string;
  fullName: string;
  name?: string;
  email: string;
  role: 'ADMIN';
  createdAt?: Timestamp | null;
}

export interface ComplaintRecord {
  id: string;
  complaintId: string;
  userId: string;
  citizenName: string;
  citizenEmail: string;
  title: string;
  category: string;
  description: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  photoURL: string;
  imageUrl?: string;
  status: ComplaintStatus;
  adminRemarks: string;
  resolutionNote: string;
  rejectionReason: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
  completedAt?: Timestamp | null;
}

export interface StatsSummary {
  totalComplaints: number;
  completedComplaints: number;
  pendingComplaints: number;
  updatedAt?: Timestamp | null;
}
