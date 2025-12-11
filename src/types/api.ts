// src/types/api.ts

// --- 通用类型 ---
export interface ApiResponse<T = any> {
  code: number;
  message: string;
  data: T;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
}

// --- 验证码模块 ---
export type CaptchaScene = 'register' | 'login' | 'reset_pwd';
export type CaptchaType = 'sms' | 'email';

export interface SendCaptchaRequest {
  account: string;
  scene: CaptchaScene;
  type?: CaptchaType;
}

export interface SendCaptchaResponse {
  expire_second: number;
  next_send_second: number;
}

export interface VerifyCaptchaRequest {
  account: string;
  captcha: string;
  scene: CaptchaScene;
}

// --- 用户模块 ---
// 重要提示: 确保在此处正确导出 User 接口
export interface User {
  id: number;
  username: string;
  nickname: string;
  avatar: string;
  email: string;
  phone: string;
  role: number; // 例如：1 代表普通用户，2 代表管理员
  status: number; // 例如：1 代表激活
  createdAt?: string;
  updatedAt?: string;
}

export interface RegisterRequest {
  username: string;
  password: string;
  account: string;
  captcha: string;
  type?: CaptchaType;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface RefreshTokenResponse {
  accessToken: string;
  refreshToken: string;
}

export interface UpdateUserRequest {
  nickname?: string;
  avatar?: string;
  email?: string;
  phone?: string;
}

export interface ChangePasswordRequest {
  oldPassword: string;
  newPassword: string;
}

export interface CheckUserExistsResponse {
  exists: boolean;
}

export interface ForgotPasswordRequest {
  account: string;
  type?: CaptchaType;
}

export interface VerifyForgotPasswordRequest {
  account: string;
  captcha: string;
  type?: CaptchaType;
}

export interface VerifyForgotPasswordResponse {
  resetToken: string;
}

export interface ResetPasswordRequest {
  resetToken: string;
  password: string;
}

// --- 短链接模块 ---
export type ShortlinkExpiresIn = '1h' | '24h' | '7d' | '30d' | '90d' | '1y' | 'never';

export interface Shortlink {
  shortUrl: string;
  shortCode: string;
  originalUrl: string;
  expireAt?: string; // ISO 日期字符串
  status: number; // 0 代表失效，1 代表有效
  clickCount?: number;
  tags?: string[];
  createdAt?: string; // 保留驼峰，兼容前端逻辑
  created_at?: string; // 新增下划线，匹配后端返回
  updatedAt?: string;
  updated_at?: string;
  share?: ShareInfo;
}

export interface CreateShortlinkRequest {
  originalUrl: string;
  shortCode?: string;
  expiresIn?: ShortlinkExpiresIn;
}

export interface GetMyShortlinksResponse {
  data: Shortlink[];
  pagination: Pagination;
}

export interface UpdateShortlinkRequest {
  originalUrl?: string;
  status?: number; // 0:失效, 1:有效
  expiresIn?: ShortlinkExpiresIn;
}

export interface UpdateShortlinkStatusRequest {
  status: number; // 0:禁用, 1:启用
}

export interface ExtendExpirationRequest {
  expiresIn: ShortlinkExpiresIn;
}

// --- 标签模块 ---
export interface GetTagsResponse {
  tags: string[];
}

export interface AddTagRequest {
  tagName: string;
}

export interface RemoveTagRequest {
  tagName: string;
}

// --- 统计模块 ---
export interface StatsOverview {
  totalClicks: number;
  todayClicks: number;
  topRegions: string[]; // 示例，实际结构可能更详细
  // ... 其他概览统计
}

export type TrendGranularity = 'day' | 'hour';
export interface TrendDataPoint {
  time: string; // ISO 日期字符串或特定格式
  count: number;
}
export interface StatsTrendResponse {
  trend: TrendDataPoint[];
}

export interface StatsSourceData {
  source: string;
  count: number;
}
export interface StatsSourcesResponse {
  sources: StatsSourceData[];
}

export interface AccessLog {
  id?: number;
  ID?: number;
  shortCode?: string;
  ShortCode?: string;
  ip?: string;
  IP?: string;
  userAgent?: string;
  UserAgent?: string;
  deviceType?: string;
  DeviceType?: string;
  osVersion?: string;
  OsVersion?: string;
  browser?: string;
  Browser?: string;
  province?: string;
  Province?: string;
  city?: string;
  City?: string;
  channel?: string;
  Channel?: string;
  accessedAt?: string;
  AccessedAt?: string;
}
export interface StatsLogsResponse {
  data: AccessLog[];
  pagination: Pagination;
}

export interface GeoDistributionData {
  name: string; // 省份或城市名称
  count: number;
}

export interface StatsGeoDistributionResponse {
  data: GeoDistributionData[];
}

export type DeviceDimension = 'os' | 'browser' | 'device_type';
export interface DeviceDistributionData {
  type: string; // 操作系统、浏览器或设备类型名称
  count: number;
}
export interface StatsDeviceDistributionResponse {
  data: DeviceDistributionData[];
}

// --- 分享模块 ---
export interface ShareInfo {
  title?: string;
  desc?: string;
  image?: string;
}

export interface SetShareInfoRequest {
  shareTitle?: string;
  shareDesc?: string;
  shareImage?: string;
}

// --- 管理员模块 ---
export interface AdminUser extends User {
  // 管理员特定的用户字段（如果有）
}

export interface GetAdminUsersResponse {
  data: AdminUser[];
  pagination: Pagination;
}

export type UserStatus = 1 | 2 | 3; // 1:正常, 2:禁用, 3:锁定
export interface UpdateAdminUserStatusRequest {
  status: UserStatus;
}
