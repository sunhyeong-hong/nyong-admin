export interface Profile {
  id: string;
  nickname: string;
  use_exclusion: boolean;
  exclusion_start: string;
  exclusion_end: string;
  is_admin: boolean;
  created_at: string;
  push_token?: string | null;
  last_upload_date?: string;
  last_receive_date?: string;
  extra_count_today?: number;
  extra_count_date?: string;
  nyong_points?: number;
}

export interface Nyong {
  id: number;
  owner_id: string;
  name: string;
  birthday?: string;
  gender?: 'male' | 'female' | 'unknown';
  personality?: string;
  front_photo_url: string;
  photo_urls: string[];
  features: NyongFeatures;
  total_hits: number;
  monthly_hits: number;
  upload_count: number;
  created_at: string;
  updated_at: string;
}

export interface NyongFeatures {
  fur_color: string;
  fur_pattern: string;
  eye_color: string;
  ear_shape: string;
  distinctive_marks: string;
  body_type: string;
}

export interface Upload {
  id: number;
  user_id: string;
  image_url: string;
  hits: number;
  uploaded_at: string;
  tag?: string | null;
  nyong_id?: number;
  nyong?: Nyong;
}

export interface Delivery {
  id: number;
  upload_id: number;
  sender_id: string;
  receiver_id: string | null;
  status: 'pending' | 'delivered' | 'received' | 'expired';
  delivered_at: string | null;
  received_at: string | null;
  hits: number;
  created_at: string;
  upload?: Upload;
}

// Admin-specific types
export interface DashboardStats {
  total_users: number;
  today_new_users: number;
  today_uploads: number;
  today_deliveries: number;
  today_delivered: number;
  today_received: number;
  total_nyongs: number;
  today_new_nyongs: number;
  total_uploads: number;
  total_deliveries: number;
  total_delivered: number;
}

export interface DailyStats {
  date: string;
  new_users: number;
  uploads: number;
  deliveries: number;
  received: number;
  total_hits: number;
}
