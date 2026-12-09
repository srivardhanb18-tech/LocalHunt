// User Types
export interface User {
  user_id: string;
  email: string;
  password_hash: string;
  user_type: 'customer' | 'vendor';
  name: string;
  phone?: string;
  avatar?: string;
  vendor_id?: string;
  created_at: number;
  updated_at: number;
  last_login?: number;
  status: 'active' | 'suspended' | 'deleted';
  email_verified: boolean;
  fcm_token?: string;
}

// Conversation Types
export interface Conversation {
  conversation_id: string;
  user_id: string;
  vendor_id: string;
  user_name: string;
  user_avatar?: string;
  vendor_name: string;
  vendor_avatar?: string;
  vendor_business: string;
  last_message: string;
  last_message_timestamp: number;
  last_message_sender: 'user' | 'vendor';
  unread_count_user: number;
  unread_count_vendor: number;
  created_at: number;
  updated_at: number;
  status: 'active' | 'archived' | 'blocked';
}

// Message Types
export interface Message {
  message_id: string;
  conversation_id: string;
  timestamp: number;
  sender_id: string;
  sender_type: 'user' | 'vendor';
  content: string;
  message_type: 'text' | 'image' | 'file';
  attachments?: string[];
  read_by_user: boolean;
  read_by_vendor: boolean;
  read_at?: number;
  status: 'sent' | 'delivered' | 'read';
  edited: boolean;
  edited_at?: number;
  deleted: boolean;
}

// Session Types
export interface Session {
  session_id: string;
  user_id: string;
  refresh_token: string;
  device_info?: string;
  ip_address?: string;
  created_at: number;
  expires_at: number;
  last_activity: number;
}

// Review Types
export interface Review {
  review_id: string;
  vendor_id: string;
  user_id: string;
  user_name: string;
  user_avatar?: string;
  rating: number;
  comment: string;
  photos?: string[];
  created_at: number;
  updated_at: number;
  helpful_count: number;
  not_helpful_count: number;
  verified_purchase: boolean;
  status: 'active' | 'flagged' | 'deleted';
  response_from_owner?: {
    response_text: string;
    responded_at: number;
  };
}

// Vendor Types
export interface Vendor {
  vendor_id: string;
  name: string;
  category: string;
  subcategory?: string;
  address: string;
  area: string;
  latitude: number;
  longitude: number;
  phone: string;
  website?: string;
  price_range?: string;
  rating: number;
  review_count: number;
  verified_business: boolean;
  status: 'active' | 'pending' | 'suspended';
  created_at: number;
  updated_at: number;
  images?: string[];
  business_hours?: Record<string, { open: string; close: string }>;
  amenities?: string[];
  description?: string;
}

// Helper function to generate conversation ID
export function generateConversationId(userId: string, vendorId: string): string {
  return `user#${userId}#vendor#${vendorId}`;
}

// Helper function to parse conversation ID
export function parseConversationId(conversationId: string): { userId: string; vendorId: string } {
  const parts = conversationId.split('#');
  return {
    userId: parts[1],
    vendorId: parts[3]
  };
}
