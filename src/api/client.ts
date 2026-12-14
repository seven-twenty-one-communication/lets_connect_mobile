import axios, {InternalAxiosRequestConfig} from 'axios';
import {Platform} from 'react-native';
import Config from 'react-native-config';
import * as Keychain from 'react-native-keychain';

const DEFAULT_API_BASE_URL =
  Platform.select({
    ios: 'http://localhost:8080/api/v1',
    android: 'http://10.0.2.2:8080/api/v1',
    default: 'http://localhost:8080/api/v1',
  }) ?? 'http://localhost:8080/api/v1';

const API_BASE_URL = Config.REACT_APP_API_BASE_URL ?? DEFAULT_API_BASE_URL;
const ROOT_API_URL = API_BASE_URL.replace(/\/api\/v1\/?$/, '/api');

const ACCESS_TOKEN_SERVICE = 'letsconnect.access-token';
const REFRESH_TOKEN_SERVICE = 'letsconnect.refresh-token';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 12000,
});

export const rootApiClient = axios.create({
  baseURL: ROOT_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 12000,
});

const attachAuthHeader = async (
  config: InternalAxiosRequestConfig,
): Promise<InternalAxiosRequestConfig> => {
  const credentials = await Keychain.getGenericPassword({
    service: ACCESS_TOKEN_SERVICE,
  });
  const token = credentials ? credentials.password : null;
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
};

apiClient.interceptors.request.use(attachAuthHeader);
rootApiClient.interceptors.request.use(attachAuthHeader);

export function extractApiError(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data;
    if (typeof data === 'string' && data.trim().length > 0) {
      return data;
    }
    if (data && typeof data === 'object' && 'message' in data) {
      const msg = (data as {message?: unknown}).message;
      if (typeof msg === 'string' && msg.trim().length > 0) {
        return msg;
      }
    }
  }
  return fallback;
}

export async function saveAccessToken(token: string): Promise<void> {
  await Keychain.setGenericPassword('letsconnect', token, {
    service: ACCESS_TOKEN_SERVICE,
  });
}

export async function getAccessToken(): Promise<string | null> {
  const credentials = await Keychain.getGenericPassword({
    service: ACCESS_TOKEN_SERVICE,
  });
  return credentials ? credentials.password : null;
}

export async function clearAccessToken(): Promise<void> {
  await Keychain.resetGenericPassword({
    service: ACCESS_TOKEN_SERVICE,
  });
  await Keychain.resetGenericPassword({
    service: REFRESH_TOKEN_SERVICE,
  });
}

export async function getRefreshToken(): Promise<string | null> {
  const credentials = await Keychain.getGenericPassword({
    service: REFRESH_TOKEN_SERVICE,
  });
  return credentials ? credentials.password : null;
}

export interface RuntimeConfig {
  sandboxMode: boolean;
  mockOtp: boolean;
  mockPayments: boolean;
  mockVoice: boolean;
  autoAcceptCalls: boolean;
}

export async function getRuntimeConfig(): Promise<RuntimeConfig> {
  const response = await apiClient.get<RuntimeConfig>('/auth/config');
  return response.data;
}

export interface AuthUser {
  id: string;
  nickname: string;
  avatarUrl: string;
  profileState: 'INCOMPLETE' | 'ACTIVE';
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  user: AuthUser;
  isNewUser: boolean;
  coinBalance: number;
}

export interface SendOtpResponse {
  status: string;
  message: string;
  debugOtp?: string;
  sandboxMode?: boolean;
}

export async function refreshSession(): Promise<AuthSession> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) {
    throw new Error('No refresh session');
  }
  const response = await apiClient.post<{
    accessToken: string;
    refreshToken: string;
    expiresAt: string;
  }>('/auth/sessions/refresh', {refreshToken});
  await saveAccessToken(response.data.accessToken);
  await Keychain.setGenericPassword('letsconnect', response.data.refreshToken, {
    service: REFRESH_TOKEN_SERVICE,
  });
  return {
    ...response.data,
    user: {id: '', nickname: '', avatarUrl: '', profileState: 'ACTIVE'},
    isNewUser: false,
    coinBalance: 0,
  };
}

export async function sendOtp(phoneNumber: string): Promise<SendOtpResponse> {
  const response = await apiClient.post<SendOtpResponse>('/auth/send-otp', {
    phoneNumber,
  });
  return response.data;
}

export async function verifyOtp(
  phoneNumber: string,
  otp: string,
): Promise<AuthSession> {
  const response = await apiClient.post<AuthSession>('/auth/verify-otp', {
    phoneNumber,
    otp,
  });
  await saveAccessToken(response.data.accessToken);
  if (response.data.refreshToken) {
    await Keychain.setGenericPassword('letsconnect', response.data.refreshToken, {
      service: REFRESH_TOKEN_SERVICE,
    });
  }
  return response.data;
}

export async function logoutSession(): Promise<void> {
  try {
    await apiClient.delete('/auth/sessions/current');
  } catch {
    // Always clear local keychain tokens even if network is unavailable
  } finally {
    await clearAccessToken();
  }
}

export interface MeProfile {
  userId: string;
  phoneNumber?: string;
  nickname: string;
  avatarUrl: string;
  gender?: string;
  ageGroup?: string;
  preferredLanguages: string[];
  role: 'USER' | 'LISTENER' | 'ADMIN';
  isHostOnline?: boolean;
  kycStatus?: 'NOT_SUBMITTED' | 'PENDING' | 'VERIFIED' | 'REJECTED' | null;
  preferredTimeSlots?: string | null;
  hostRatePerMinuteCoins?: number | null;
  hostPayoutPercentage?: number | null;
}

export async function getMe(): Promise<MeProfile> {
  const response = await apiClient.get<MeProfile>('/me');
  return response.data;
}

export async function updateMyProfile(payload: {
  nickname?: string;
  preferredLanguages?: string[];
  gender?: string;
  ageGroup?: string;
}): Promise<MeProfile> {
  const response = await apiClient.patch<MeProfile>('/me', payload);
  return response.data;
}

export interface CategoryItem {
  id: number;
  name: string;
  slug: string;
}

export async function getCategories(): Promise<CategoryItem[]> {
  const response = await apiClient.get<CategoryItem[]>('/categories');
  return response.data;
}

export interface WalletSummary {
  userId: string;
  coinBalance: number;
  earnedCoinsBalance: number;
}

export async function getMyWallet(): Promise<WalletSummary> {
  const response = await apiClient.get<WalletSummary>('/me/wallet');
  return response.data;
}

export interface CoinPack {
  id: number;
  productId: string;
  coinAmount: number;
  bonusCoins: number;
  priceInInr: number;
  title: string;
}

export async function getCoinPackages(): Promise<CoinPack[]> {
  const response = await apiClient.get<CoinPack[]>('/me/wallet/packages');
  return response.data;
}

export interface PlayPurchaseResponse {
  status: string;
  message: string;
  newBalance: number;
}

export async function verifyPlayPurchase(payload: {
  userId: string;
  signedData: string;
  signature: string;
  productId: string;
  orderId: string;
}): Promise<PlayPurchaseResponse> {
  const response = await apiClient.post<PlayPurchaseResponse>(
    '/me/wallet/verify-play-purchase',
    payload,
  );
  return response.data;
}

export async function purchaseCoinPackSandbox(
  userId: string,
  productId: string,
): Promise<PlayPurchaseResponse> {
  const orderId = `SANDBOX_ORD_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  return verifyPlayPurchase({
    userId,
    productId,
    orderId,
    signedData: `MOCK_PURCHASE:${orderId}`,
    signature: 'MOCK',
  });
}

export interface WalletTransaction {
  id: string;
  amount: number;
  balanceAfter: number;
  type: string;
  referenceId: string;
  description: string;
  createdAt: string;
}

export async function getMyTransactions(): Promise<WalletTransaction[]> {
  const response = await apiClient.get<WalletTransaction[]>(
    '/me/wallet/transactions',
  );
  return response.data;
}

export interface DiscoverHost {
  userId: string;
  nickname: string;
  avatarUrl: string;
  languages: string[];
  bio: string;
  pricePerMinuteCoins: number;
  isOnline: boolean;
  isOnCall: boolean;
  ratingAvg: number;
  categories: Array<{id: number; name: string; slug: string}>;
}

export async function discoverHosts(
  topic: string = 'all',
  language?: string,
): Promise<DiscoverHost[]> {
  const response = await apiClient.get<DiscoverHost[]>('/discover', {
    params: {
      topic,
      language: language && language !== 'All' ? language : undefined,
    },
  });
  return response.data;
}

export async function applyAsHost(payload: {
  userId: string;
  fullName: string;
  gender: string;
  languages: string[];
  preferredTimeSlots: string;
}): Promise<{status: string; listenerId: string; message?: string}> {
  const response = await apiClient.post<{
    status: string;
    listenerId: string;
    message?: string;
  }>('/listeners/apply', payload);
  return response.data;
}

export async function sandboxVerifyHost(): Promise<{
  status: string;
  userId: string;
}> {
  const response = await apiClient.post<{status: string; userId: string}>(
    '/dev/listener/verify',
  );
  return response.data;
}

export async function toggleHostOnline(
  userId: string,
): Promise<{isOnline: boolean}> {
  const response = await apiClient.post<{isOnline: boolean}>(
    `/listeners/${userId}/toggle-online`,
  );
  return response.data;
}

export interface CallToken {
  callSessionId: string;
  channelName: string;
  agoraAppId: string;
  agoraToken: string;
  ratePerMinuteCoins: number;
  callerBalance?: number;
}

export interface CallStatusSnapshot {
  callSessionId: string;
  channelName: string;
  status: string;
  durationSeconds: number;
  ratePerMinuteCoins: number;
  totalCoinsCharged: number;
  callerBalance: number;
  disconnectReason: string | null;
}

export async function initiateCall(
  callerId: string,
  listenerId: string,
  categoryId?: number,
): Promise<CallToken> {
  const response = await apiClient.post<CallToken>('/calls', {
    callerId,
    listenerId,
    categoryId,
  });
  return response.data;
}

export async function sandboxConnectCall(callId: string): Promise<CallToken> {
  const response = await apiClient.post<CallToken>(
    `/calls/${callId}/sandbox-connect`,
  );
  return response.data;
}

export async function getCallStatus(callId: string): Promise<CallStatusSnapshot> {
  const response = await apiClient.get<CallStatusSnapshot>(`/calls/${callId}`);
  return response.data;
}

export async function acceptCall(callId: string): Promise<CallToken> {
  const response = await apiClient.post<CallToken>(`/calls/${callId}/accept`);
  return response.data;
}

export async function rejectCall(callId: string): Promise<void> {
  await apiClient.post(`/calls/${callId}/reject`);
}

export async function endCall(
  callId: string,
  reason: 'CALLER_HANGUP' | 'LISTENER_HANGUP' | 'NETWORK_TIMEOUT' = 'CALLER_HANGUP',
): Promise<void> {
  await apiClient.post(`/calls/${callId}/end`, null, {params: {reason}});
}

export interface GiftItem {
  id: number;
  name: string;
  emoji: string;
  coinPrice: number;
}

export async function getGifts(): Promise<GiftItem[]> {
  const response = await apiClient.get<GiftItem[]>('/gifts');
  return response.data;
}

export async function sendGift(payload: {
  senderId: string;
  recipientId: string;
  giftId: number;
  callSessionId: string;
}): Promise<{status: string; gift: string; coinsSpent: number; senderNewBalance: number}> {
  const response = await apiClient.post<{
    status: string;
    gift: string;
    coinsSpent: number;
    senderNewBalance: number;
  }>('/gifts/send', payload);
  return response.data;
}

export interface ChatMessageDto {
  id: string;
  senderId: string;
  recipientId: string;
  messageText: string;
  isRead: boolean;
  createdAt: string;
}

export async function getChatMessages(
  userA: string,
  userB: string,
): Promise<ChatMessageDto[]> {
  const response = await rootApiClient.get<ChatMessageDto[]>('/chat/messages', {
    params: {userA, userB},
  });
  return response.data;
}

export async function sendChatMessage(
  senderId: string,
  recipientId: string,
  messageText: string,
): Promise<ChatMessageDto> {
  const response = await rootApiClient.post<ChatMessageDto>('/chat/send', {
    senderId,
    recipientId,
    messageText,
  });
  return response.data;
}

export async function blockUser(
  userId: string,
  blockedUserId: string,
): Promise<void> {
  await apiClient.post(`/safety/${userId}/blocks`, {blockedUserId});
}

export async function reportUser(
  userId: string,
  reportedUserId: string,
  reason: string,
  details?: string,
): Promise<void> {
  await apiClient.post(`/safety/${userId}/reports`, {
    reportedUserId,
    reason,
    details,
  });
}
