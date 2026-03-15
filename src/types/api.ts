export interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  data: T;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
}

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

export interface User {
  id: number;
  username: string;
  nickname: string;
  avatar: string;
  email: string;
  phone: string;
  role: number;
  status: number;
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

export type ShortlinkExpiresIn = '1h' | '24h' | '7d' | '30d' | '90d' | '1y' | 'never';

export interface ShareInfo {
  title?: string;
  desc?: string;
  image?: string;
}

export interface Shortlink {
  shortUrl: string;
  shortCode: string;
  originalUrl: string;
  expireAt?: string;
  status: number;
  clickCount?: number;
  tags?: string[];
  createdAt?: string;
  created_at?: string;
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
  status?: number;
  expiresIn?: ShortlinkExpiresIn;
}

export interface UpdateShortlinkStatusRequest {
  status: number;
}

export interface ExtendExpirationRequest {
  expiresIn: ShortlinkExpiresIn;
}

export interface GetTagsResponse {
  tags: string[];
}

export interface AddTagRequest {
  tagName: string;
}

export interface RemoveTagRequest {
  tagName: string;
}

export type TrendGranularity = 'day' | 'hour';
export type DeviceDimension = 'os' | 'browser' | 'device_type';

export interface TrendDataPoint {
  date?: string;
  time?: string;
  count?: number;
  clicks?: number;
  value?: number;
}

export interface StatsUserOverviewResponse {
  totalLinks: number;
  totalClicks: number;
  clicksToday: number;
  growthRate?: number;
}

export interface StatsUserTrendResponse {
  trend: TrendDataPoint[];
}

export interface StatsShortlinkOverviewResponse {
  totalClicks: number;
  clicksToday: number;
  topRegion: string;
  topSource: string;
}

export type StatsShortlinkTrendResponse = TrendDataPoint[];

export interface StatsSourceData {
  name: string;
  value: number;
}

export type StatsSourcesResponse = StatsSourceData[];

export interface GeoData {
  name: string;
  value: number;
}

export type StatsGeoResponse = GeoData[];

export interface DeviceData {
  name: string;
  value: number;
}

export type StatsDeviceResponse = DeviceData[];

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
  country?: string;
  Country?: string;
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

export interface StatsTopLink {
  shortCode: string;
  originalUrl: string;
  clickCount: number;
}

export type StatsTopLinksResponse = StatsTopLink[];

export interface DashboardExpiringLink {
  shortCode: string;
  originalUrl: string;
  expireAt?: string;
  remainingDays: number;
  clickCount: number;
}

export interface DashboardRisingLink {
  shortCode: string;
  originalUrl: string;
  currentClicks: number;
  previousClicks: number;
  deltaClicks: number;
  growthRate: number;
}

export interface DashboardZeroClickLink {
  shortCode: string;
  originalUrl: string;
  createdAt: string;
  ageDays: number;
}

export interface DashboardActionsResponse {
  expiringSoon: DashboardExpiringLink[];
  risingLinks: DashboardRisingLink[];
  zeroClickLinks: DashboardZeroClickLink[];
}

export interface MapStatsPoint {
  name: string;
  value: number;
}

export interface MapStatsResponse {
  scope: 'china' | 'world';
  points: MapStatsPoint[];
}

export interface SourceTrendPoint {
  time: string;
  count: number;
}

export interface SourceTrendSeries {
  source: string;
  points: SourceTrendPoint[];
}

export interface SourceTrendResponse {
  sources: string[];
  granularity: TrendGranularity;
  series: SourceTrendSeries[];
}

export interface TagPerformanceItem {
  tag: string;
  clicks: number;
  linkCount: number;
  avgClicksPerLink: number;
}

export type TagPerformanceResponse = TagPerformanceItem[];

export interface ShortlinkCompareResponse {
  rangeClicks: number;
  accountShareRate: number;
  rankInRange: number;
  totalRankedLinks: number;
  averageClicksPerLink: number;
  versusAverageRatio: number;
}

export interface SetShareInfoRequest {
  shareTitle?: string;
  shareDesc?: string;
  shareImage?: string;
}

export interface AdminUser extends User {}

export interface GetAdminUsersResponse {
  data: AdminUser[];
  pagination: Pagination;
}

export type UserStatus = 1 | 2 | 3;

export interface UpdateAdminUserStatusRequest {
  status: UserStatus;
}
