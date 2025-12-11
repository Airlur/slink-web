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

// 1. 用户聚合概览 (Dashboard 顶部卡片)
// GET /shortlinks/stats/user/overview
export interface StatsUserOverviewResponse {
  totalLinks: number;
  totalClicks: number;
  clicksToday: number;
  growthRate?: number; // 较昨日增长率 (可选)
}

// 2. 用户聚合趋势 (Dashboard 主图表)
// GET /shortlinks/stats/user/trend
export interface StatsUserTrendResponse {
  trend: TrendDataPoint[];
}

// 通用趋势数据点
export type TrendGranularity = 'day' | 'hour';
export interface TrendDataPoint {
  date?: string; // 兼容后端可能返回 date
  time?: string; // 兼容后端可能返回 time
  count?: number; // 兼容后端可能返回 count
  clicks?: number; // 兼容后端可能返回 clicks
  value?: number; // 兼容后端可能返回 value
}

// 3. 单链趋势
// GET /shortlinks/{code}/stats/trend
export type StatsShortlinkTrendResponse = TrendDataPoint[];

// 4. 来源分析
// GET /shortlinks/{code}/stats/sources
export interface StatsSourceData {
  name: string;
  value: number;
}
export type StatsSourcesResponse = StatsSourceData[];

// 5. 访问日志
// GET /shortlinks/{code}/stats/logs
// 注意：Logs 接口通常带有分页，保留对象结构
export interface AccessLog {
  id?: number;
  ID?: number;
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

// 6. 地理分布 (省份/城市)
// GET /shortlinks/{code}/stats/provinces
// GET /shortlinks/{code}/stats/cities
export interface GeoData {
  name: string;
  value: number;
}
export type StatsGeoResponse = GeoData[];

// 7. 设备/环境分布
// GET /shortlinks/{code}/stats/devices?dimension=os|browser|device_type
export type DeviceDimension = 'os' | 'browser' | 'device_type';
export interface DeviceData {
  name: string;
  value: number;
}
export type StatsDeviceResponse = DeviceData[];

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
