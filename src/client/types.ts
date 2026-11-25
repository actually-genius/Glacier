export type UserRole = 'user' | 'moderator' | 'owner';

export interface AccountUser {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
  mustChangeCredentials: boolean;
  createdAt: number;
}

export interface BoardSummary {
  id: string;
  title: string;
  width: number;
  height: number;
  liveUsers: number;
  layers: number;
  revision: number;
  isPrivate: boolean;
  pinned: boolean;
  locked: boolean;
  createdAt?: number;
  ownerAccountId?: string | null;
  ownerUsername: string | null;
  coverUpdatedAt: number;
}

export interface LayerMeta {
  id: string;
  name: string;
  opacity: number;
  blend_mode: string;
  visible: boolean;
  locked: boolean;
  opacity_locked: boolean;
  clipping_group: boolean;
  owner_id: string | null;
  owner_name: string | null;
  owner_account_id?: string | null;
  owner_username?: string | null;
}

export interface BoardMeta {
  id: string;
  title: string;
  width: number;
  height: number;
  background: [number, number, number, number];
  revision: number;
  layers: LayerMeta[];
  is_private: boolean;
  pinned: boolean;
  locked?: boolean;
  created_at?: number;
  owner_account_id: string | null;
  owner_username: string | null;
  allowed_usernames: string[];
}

export interface BrushSettings {
  preset_id: string;
  name: string;
  category: string;
  size: number;
  min_size: number;
  size_pressure: boolean;
  size_tilt: boolean;
  size_jitter: number;
  flow: number;
  flow_pressure: boolean;
  opacity: number;
  opacity_pressure: boolean;
  spacing: number;
  hardness: number;
  stabilize: number;
  roundness: number;
  angle: number;
  angle_jitter: number;
  angle_to_direction: boolean;
  normal_spread: number;
  tangent_spread: number;
  hue_jitter: number;
  saturation_jitter: number;
  brightness_jitter: number;
  fg_bg_jitter: number;
  paint: number;
  stretch: number;
  pixelation: boolean;
  tip_shape: string;
  [key: string]: unknown;
}

export interface RemoteUser {
  user_id: string;
  account_id: string | null;
  username: string | null;
  name: string;
  color: string;
  level: number;
  xp: number;
  lines_drawn?: number;
  cursor_x: number;
  cursor_y: number;
  active_tool: string;
  active_layer_id: string | null;
}

export interface ChatEntry {
  user_id: string;
  user_name: string;
  color: string;
  text: string;
  timestamp_ms: number;
}
