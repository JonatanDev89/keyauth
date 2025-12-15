// KeyAuth API Types - Compatible with C# client

export interface Application {
  id: string;
  name: string;
  owner_id: string;
  secret: string;
  version: string;
  download_link?: string;
  customer_panel_link?: string;
  hash_check: boolean;
  created_at: string;
}

export interface User {
  id: string;
  app_id: string;
  username: string;
  password_hash: string;
  email?: string;
  hwid?: string;
  ip?: string;
  banned: boolean;
  ban_reason?: string;
  created_at: string;
  last_login?: string;
}

export interface License {
  id: string;
  app_id: string;
  key: string;
  level: number;
  duration: number; // seconds
  note?: string;
  used_by?: string;
  used_at?: string;
  expires_at?: string;
  created_at: string;
}

export interface Session {
  id: string;
  session_id: string;
  app_id: string;
  user_id?: string;
  ip: string;
  validated: boolean;
  enc_key: string;
  created_at: string;
  expires_at: string;
}

export interface Subscription {
  id: string;
  user_id: string;
  app_id: string;
  name: string;
  level: number;
  expires_at: string;
  created_at: string;
}

export interface UserVariable {
  id: string;
  user_id: string;
  app_id: string;
  name: string;
  data: string;
}

export interface GlobalVariable {
  id: string;
  app_id: string;
  var_id: string;
  data: string;
}

export interface ChatMessage {
  id: string;
  app_id: string;
  channel: string;
  author: string;
  message: string;
  timestamp: string;
}

export interface Blacklist {
  id: string;
  app_id: string;
  type: 'ip' | 'hwid';
  data: string;
  created_at: string;
}

export interface Log {
  id: string;
  app_id: string;
  username?: string;
  pc_user: string;
  ip: string;
  message: string;
  created_at: string;
}

export interface Webhook {
  id: string;
  app_id: string;
  web_id: string;
  url: string;
  created_at: string;
}

export interface AppFile {
  id: string;
  app_id: string;
  file_id: string;
  name: string;
  contents: string; // hex encoded
  created_at: string;
}

// API Response Types
export interface ApiResponse {
  success: boolean;
  message?: string;
  newSession?: boolean;
  sessionid?: string;
  contents?: string;
  response?: string;
  download?: string;
  info?: UserInfo;
  appinfo?: AppInfo;
  messages?: ChatMsg[];
  users?: { credential: string }[];
}

export interface UserInfo {
  username: string;
  ip: string;
  hwid: string;
  createdate: string;
  lastlogin: string;
  subscriptions: SubscriptionInfo[];
}

export interface SubscriptionInfo {
  subscription: string;
  expiry: string;
  timeleft: string;
}

export interface AppInfo {
  numUsers: string;
  numOnlineUsers: string;
  numKeys: string;
  version: string;
  customerPanelLink: string;
  downloadLink: string;
}

export interface ChatMsg {
  message: string;
  author: string;
  timestamp: string;
}
