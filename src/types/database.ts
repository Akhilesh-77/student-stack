import type { ExchangeType, ItemCondition } from "@/lib/utils";

export type AppRole = "student" | "moderator" | "admin";

export type AvailabilityStatus =
  | "available"
  | "paused"
  | "unavailable"
  | "reserved"
  | "completed"
  | "removed";

export type RequestStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "cancelled"
  | "completed";

export type NotificationType =
  | "request_received"
  | "request_accepted"
  | "request_rejected"
  | "request_cancelled"
  | "exchange_completed"
  | "new_message"
  | "listing_saved"
  | "return_reminder"
  | "system";

export type ReportReason =
  | "prohibited_item"
  | "misleading_info"
  | "spam_or_scam"
  | "harassment"
  | "unsafe_exchange"
  | "impersonation"
  | "other";

export type ReportStatus = "open" | "under_review" | "resolved" | "dismissed";

export interface Profile {
  id: string;
  full_name: string;
  college_email: string;
  avatar_url: string | null;
  department: string | null;
  academic_year: number | null;
  semester: number | null;
  contact_preference: "in_app" | "email_and_in_app";
  bio: string | null;
  is_onboarded: boolean;
  is_suspended: boolean;
  suspension_reason: string | null;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface PublicProfile {
  id: string;
  full_name: string;
  avatar_url: string | null;
  department: string | null;
  academic_year: number | null;
  semester: number | null;
  bio: string | null;
  is_demo: boolean;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon_name: string;
  accent_color: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ListingImage {
  id: string;
  listing_id: string;
  storage_path: string;
  public_url: string;
  sort_order: number;
  created_at: string;
}

export interface Listing {
  id: string;
  owner_id: string;
  category_id: string;
  subcategory: string | null;
  title: string;
  description: string;
  exchange_type: ExchangeType;
  price: number | null;
  rental_price: number | null;
  rental_duration: string | null;
  condition: ItemCondition;
  quantity: number;
  availability_status: AvailabilityStatus;
  department: string | null;
  semester: number | null;
  preferred_location: string;
  additional_instructions: string | null;
  exchange_wishlist: string | null;
  views_count: number;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  category?: Category | null;
  owner?: PublicProfile | null;
  images?: ListingImage[];
}

export interface ExchangeRequest {
  id: string;
  listing_id: string;
  requester_id: string;
  owner_id: string;
  request_type: ExchangeType;
  message: string;
  proposed_price: number | null;
  proposed_duration: string | null;
  expected_return_date: string | null;
  return_confirmed_by_requester: boolean;
  return_confirmed_by_owner: boolean;
  returned_at: string | null;
  requester_confirmed_completion: boolean;
  owner_confirmed_completion: boolean;
  status: RequestStatus;
  rejection_reason: string | null;
  accepted_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  listing?: Pick<
    Listing,
    "id" | "title" | "exchange_type" | "price" | "rental_price" | "rental_duration" | "availability_status" | "preferred_location" | "images"
  > | null;
  requester?: PublicProfile | null;
  owner?: PublicProfile | null;
}

export interface Conversation {
  id: string;
  listing_id: string | null;
  request_id: string | null;
  last_message_at: string;
  created_at: string;
  updated_at: string;
  listing?: Pick<Listing, "id" | "title" | "exchange_type" | "price" | "availability_status"> | null;
  other_participant?: PublicProfile | null;
  last_message?: Message | null;
  unread_count?: number;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

export interface Review {
  id: string;
  request_id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  reviewer?: PublicProfile | null;
  reviewee?: PublicProfile | null;
}

export interface AppNotification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string;
  link_url: string | null;
  metadata: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
}

export interface Report {
  id: string;
  reporter_id: string;
  reported_listing_id: string | null;
  reported_user_id: string | null;
  reason: ReportReason;
  details: string;
  status: ReportStatus;
  admin_notes: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
  reporter?: PublicProfile | null;
  reported_listing?: Pick<Listing, "id" | "title" | "availability_status"> | null;
  reported_user?: PublicProfile | null;
}

export interface PlatformImpactMetrics {
  completed_exchanges: number;
  items_reused: number;
  items_donated: number;
  items_rented_or_borrowed: number;
  electronic_items_recirculated: number;
  active_listings: number;
  verified_students: number;
}
