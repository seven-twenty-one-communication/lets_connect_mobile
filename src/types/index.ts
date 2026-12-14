export type TabKey = 'discover' | 'chats' | 'me';
export type UserRole = 'USER' | 'LISTENER' | 'ADMIN';
export type KycStatus = 'NOT_SUBMITTED' | 'PENDING' | 'VERIFIED' | 'REJECTED';

export interface RuntimeConfig {
  sandboxMode: boolean;
  mockOtp: boolean;
  mockPayments: boolean;
  mockVoice: boolean;
  autoAcceptCalls: boolean;
}

export interface AuthUser {
  id: string;
  nickname: string;
  avatarUrl?: string;
  profileState?: string;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  expiresAt?: string;
  user: AuthUser;
  isNewUser?: boolean;
  coinBalance?: number;
}

export interface SendOtpResponse {
  status: string;
  message: string;
  debugOtp?: string;
  sandboxMode?: boolean;
}

export interface MeProfile {
  userId: string;
  phoneNumber: string;
  nickname: string;
  avatarUrl?: string;
  gender?: string;
  ageGroup?: string;
  preferredLanguages: string[];
  role: UserRole;
  isHostOnline: boolean;
  kycStatus: KycStatus;
  preferredTimeSlots?: string[];
  hostRatePerMinuteCoins?: number;
  hostPayoutPercentage?: number;
}

export interface CategoryItem {
  id: number | string;
  name: string;
  slug: string;
}

export interface WalletSummary {
  userId: string;
  coinBalance: number;
  earnedCoinsBalance: number;
}

export interface CoinPack {
  id: number;
  productId: string;
  coinAmount: number;
  bonusCoins: number;
  priceInInr: number;
  originalPriceInInr?: number | null;
  offerBadge?: string | null;
  title: string;
}

export interface PlayPurchaseResponse {
  status: string;
  message: string;
  newBalance: number;
}

export interface WalletTransaction {
  id: string;
  amount: number;
  balanceAfter: number;
  type: string;
  referenceId?: string;
  description?: string;
  createdAt: string;
}

export interface DiscoverHost {
  userId: string;
  nickname: string;
  avatarUrl?: string;
  languages: string[];
  bio: string;
  pricePerMinuteCoins: number;
  isOnline: boolean;
  isOnCall: boolean;
  ratingAvg: number;
  categories?: CategoryItem[];
}

export interface HostRegistrationPayload {
  userId: string;
  fullName: string;
  gender: string;
  languages: string[];
  preferredTimeSlots: string[];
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
  status: string;
  durationSeconds: number;
  ratePerMinuteCoins: number;
  totalCoinsCharged: number;
  callerBalance: number;
  disconnectReason?: string;
}

export interface GiftItem {
  id: number;
  name: string;
  emoji: string;
  coinPrice: number;
}

export interface SendGiftResponse {
  status: string;
  gift: GiftItem;
  coinsSpent: number;
  senderNewBalance: number;
}

export interface ChatMessageDto {
  id: string;
  senderId: string;
  recipientId: string;
  messageText: string;
  isRead: boolean;
  createdAt: string;
}

export interface ActiveCallSession {
  callSessionId: string;
  channelName: string;
  agoraAppId: string;
  agoraToken: string;
  companion: DiscoverHost;
  ratePerMinuteCoins: number;
  callerBalance: number;
  status: 'RINGING' | 'CONNECTED';
  durationSeconds: number;
}

export interface AudioChannelState {
  isSandbox: boolean;
  isJoined: boolean;
  channelName: string;
  isMuted: boolean;
  isSpeakerOn: boolean;
}

export function initialsFor(name?: string | null): string {
  const cleaned = (name || '').trim();
  if (!cleaned) {
    return 'LC';
  }
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[1][0]).toUpperCase();
}
