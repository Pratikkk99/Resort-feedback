export enum Role {
  ADMIN = 'ADMIN',
  MANAGER = 'MANAGER',
  GUEST = 'GUEST'
}

export enum ServiceCategory {
  CHECK_IN = 'Check-In',
  ROOM = 'Room & Comfort',
  DINING = 'Food & Dining',
  AMENITIES = 'Pool & Amenities',
  STAFF = 'Staff & Service',
  CHECK_OUT = 'Check-Out'
}

export enum GestureType {
  THUMBS_UP = 'THUMBS_UP',
  THUMBS_DOWN = 'THUMBS_DOWN',
  WAVE = 'WAVE',
  NONE = 'NONE'
}

export enum FeedbackStatus {
  NEW = 'NEW',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED'
}

export enum QueryStatus {
  PENDING = 'PENDING',
  REPLIED = 'REPLIED',
  AUTO_REPLIED = 'AUTO_REPLIED'
}

export interface FeedbackItem {
  category: ServiceCategory;
  rating: number; // 1-5
  comment: string;
  emoji?: string; // The emoji used for rating
}

export interface GuestFeedbackSubmission {
  guestName?: string;
  roomNumber?: string;
  items: FeedbackItem[];
  gesture: GestureType;
  photoUrl?: string;
}

export interface FeedbackRecord extends GuestFeedbackSubmission {
  id: string;
  createdAt: string;
  overallSentiment: number; // -1 to 1
  status: FeedbackStatus;
  keywords: string[];
  isFlagged: boolean;
}

export interface GuestQuery {
  id: string;
  guestName: string;
  roomNumber: string;
  queryText: string;
  status: QueryStatus;
  replyText?: string;
  createdAt: string;
  isAiGenerated: boolean;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  expiryDate: string;
  isRedeemed: boolean;
}

export interface AnalysisResult {
  sentimentScore: number;
  keywords: string[];
  suggestedReply: string;
  flagPriority: boolean;
}

export interface TimelineStage {
  id: ServiceCategory;
  label: string;
  icon: any; // Component type
}

export interface Prize {
  id: string;
  label: string;
  color: string;
  probability: number;
}