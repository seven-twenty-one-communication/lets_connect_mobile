import axios, {AxiosError, AxiosInstance} from 'axios';
import {
  DEFAULT_API_BASE_URL,
  deriveRootApiUrl,
  ENABLE_SANDBOX_FALLBACK,
  IS_PROD,
} from '../config/env';
import {
  AuthSession,
  CallStatusSnapshot,
  CallToken,
  CategoryItem,
  ChatMessageDto,
  CoinPack,
  DiscoverHost,
  GiftItem,
  HostRegistrationPayload,
  MeProfile,
  PlayPurchaseResponse,
  RuntimeConfig,
  SendGiftResponse,
  SendOtpResponse,
  WalletSummary,
  WalletTransaction,
} from '../types';

let currentBaseUrl = DEFAULT_API_BASE_URL;
let currentAccessToken: string | null = null;

function buildClient(baseURL: string): AxiosInstance {
  const client = axios.create({
    baseURL,
    timeout: 10000,
    headers: {'Content-Type': 'application/json'},
  });
  client.interceptors.request.use(config => {
    if (currentAccessToken) {
      config.headers.Authorization = `Bearer ${currentAccessToken}`;
    }
    return config;
  });
  return client;
}

let apiClient = buildClient(currentBaseUrl);
let rootApiClient = buildClient(deriveRootApiUrl(currentBaseUrl));

export function setApiBaseUrl(url: string): void {
  if (IS_PROD) {
    return;
  }
  const normalized = url.trim().replace(/\/+$/, '');
  currentBaseUrl = normalized;
  apiClient = buildClient(normalized);
  rootApiClient = buildClient(deriveRootApiUrl(normalized));
}

export function getApiBaseUrl(): string {
  return currentBaseUrl;
}

export function setAccessToken(token: string | null): void {
  currentAccessToken = token;
}

export function extractApiError(error: unknown, fallback = 'Request failed'): string {
  if (axios.isAxiosError(error)) {
    const data: unknown = error.response?.data;
    if (data && typeof data === 'object' && 'message' in data) {
      const msg = (data as {message?: unknown}).message;
      if (typeof msg === 'string' && msg.trim()) {
        return msg.trim();
      }
    }
    if (typeof data === 'string' && data.trim()) {
      return data.trim();
    }
    if (error.message) {
      return error.message;
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

function isNetworkOrTimeoutError(error: unknown): boolean {
  if (!axios.isAxiosError(error)) {
    return false;
  }
  return !error.response || error.code === 'ECONNABORTED' || error.code === 'ERR_NETWORK';
}

// DEV/QA-only local sandbox fallback (strictly disabled in PROD)
const SandboxState = {
  userId: '00000000-0000-0000-0000-000000000101',
  phoneNumber: '+919999999999',
  nickname: 'MidnightGuest',
  languages: ['Hindi', 'English'],
  role: 'USER' as MeProfile['role'],
  kycStatus: 'NOT_SUBMITTED' as MeProfile['kycStatus'],
  isHostOnline: false,
  preferredTimeSlots: ['Evening', 'Late Night'],
  coinBalance: 250,
  earnedCoinsBalance: 140,
  transactions: [
    {
      id: 'tx-1',
      amount: 250,
      balanceAfter: 250,
      type: 'PLAY_PURCHASE',
      description: 'Welcome Starter Pack',
      createdAt: new Date().toISOString(),
    },
  ] as WalletTransaction[],
  hosts: [
    {
      userId: 'host-ananya',
      nickname: 'Ananya',
      languages: ['Hindi', 'English'],
      bio: 'Calm late-night listener for career stress, relationships, and everyday life.',
      pricePerMinuteCoins: 20,
      isOnline: true,
      isOnCall: false,
      ratingAvg: 4.9,
      categories: [{id: 1, name: 'Friendship', slug: 'friendship'}],
    },
    {
      userId: 'host-kabir',
      nickname: 'Kabir',
      languages: ['Hindi', 'English', 'Marathi'],
      bio: 'Friendly voice for music, cricket, startup stories, and honest conversation.',
      pricePerMinuteCoins: 15,
      isOnline: true,
      isOnCall: false,
      ratingAvg: 4.8,
      categories: [{id: 2, name: 'Motivation', slug: 'motivation'}],
    },
    {
      userId: 'host-meera',
      nickname: 'Meera',
      languages: ['English', 'Tamil'],
      bio: 'Warm, non-judgmental space whenever you want to talk your heart out.',
      pricePerMinuteCoins: 25,
      isOnline: true,
      isOnCall: true,
      ratingAvg: 4.9,
      categories: [{id: 3, name: 'Heartbreak', slug: 'heartbreak'}],
    },
    {
      userId: 'host-rohan',
      nickname: 'Rohan',
      languages: ['Hindi', 'Bengali'],
      bio: 'Easygoing conversations on books, travel, and life transitions.',
      pricePerMinuteCoins: 12,
      isOnline: false,
      isOnCall: false,
      ratingAvg: 4.7,
      categories: [{id: 1, name: 'Friendship', slug: 'friendship'}],
    },
  ] as DiscoverHost[],
  chats: {} as Record<string, ChatMessageDto[]>,
};

async function withSandboxFallback<T>(
  remoteCall: () => Promise<T>,
  sandboxCall: () => T,
): Promise<T> {
  try {
    return await remoteCall();
  } catch (error) {
    if (ENABLE_SANDBOX_FALLBACK && !IS_PROD && isNetworkOrTimeoutError(error)) {
      return sandboxCall();
    }
    throw error;
  }
}

export const LetsConnectApi = {
  async getRuntimeConfig(overrideBaseUrl?: string): Promise<RuntimeConfig> {
    const client = overrideBaseUrl ? buildClient(overrideBaseUrl) : apiClient;
    return withSandboxFallback(
      async () => (await client.get<RuntimeConfig>('/auth/config')).data,
      () => ({
        sandboxMode: true,
        mockOtp: true,
        mockPayments: true,
        mockVoice: true,
        autoAcceptCalls: true,
      }),
    );
  },

  async sendOtp(phoneNumber: string): Promise<SendOtpResponse> {
    return withSandboxFallback(
      async () => (await apiClient.post<SendOtpResponse>('/auth/send-otp', {phoneNumber})).data,
      () => {
        SandboxState.phoneNumber = phoneNumber;
        return {
          status: 'SENT',
          message: 'Sandbox OTP sent',
          debugOtp: '123456',
          sandboxMode: true,
        };
      },
    );
  },

  async verifyOtp(phoneNumber: string, otp: string): Promise<AuthSession> {
    return withSandboxFallback(
      async () => (await apiClient.post<AuthSession>('/auth/verify-otp', {phoneNumber, otp})).data,
      () => {
        SandboxState.phoneNumber = phoneNumber;
        return {
          accessToken: 'sandbox-access-token',
          refreshToken: 'sandbox-refresh-token',
          user: {
            id: SandboxState.userId,
            nickname: SandboxState.nickname,
            profileState: 'READY',
          },
          isNewUser: false,
          coinBalance: SandboxState.coinBalance,
        };
      },
    );
  },

  async refreshSession(refreshToken: string): Promise<AuthSession> {
    return (await apiClient.post<AuthSession>('/auth/sessions/refresh', {refreshToken})).data;
  },

  async logoutCurrentSession(): Promise<void> {
    try {
      await apiClient.delete('/auth/sessions/current');
    } catch {
      // Ignore logout network failures
    }
  },

  async getMe(): Promise<MeProfile> {
    return withSandboxFallback(
      async () => (await apiClient.get<MeProfile>('/me')).data,
      () => ({
        userId: SandboxState.userId,
        phoneNumber: SandboxState.phoneNumber,
        nickname: SandboxState.nickname,
        preferredLanguages: SandboxState.languages,
        role: SandboxState.role,
        isHostOnline: SandboxState.isHostOnline,
        kycStatus: SandboxState.kycStatus,
        preferredTimeSlots: SandboxState.preferredTimeSlots,
        hostRatePerMinuteCoins: 20,
        hostPayoutPercentage: 60,
      }),
    );
  },

  async updateMe(payload: {
    nickname?: string;
    preferredLanguages?: string[];
    gender?: string;
    ageGroup?: string;
  }): Promise<MeProfile> {
    return withSandboxFallback(
      async () => (await apiClient.patch<MeProfile>('/me', payload)).data,
      () => {
        if (payload.nickname) {
          SandboxState.nickname = payload.nickname;
        }
        if (payload.preferredLanguages) {
          SandboxState.languages = payload.preferredLanguages;
        }
        return {
          userId: SandboxState.userId,
          phoneNumber: SandboxState.phoneNumber,
          nickname: SandboxState.nickname,
          preferredLanguages: SandboxState.languages,
          role: SandboxState.role,
          isHostOnline: SandboxState.isHostOnline,
          kycStatus: SandboxState.kycStatus,
          preferredTimeSlots: SandboxState.preferredTimeSlots,
          hostRatePerMinuteCoins: 20,
          hostPayoutPercentage: 60,
        };
      },
    );
  },

  async getCategories(): Promise<CategoryItem[]> {
    return withSandboxFallback(
      async () => (await apiClient.get<CategoryItem[]>('/categories')).data,
      () => [
        {id: 1, name: 'Friendship', slug: 'friendship'},
        {id: 2, name: 'Motivation', slug: 'motivation'},
        {id: 3, name: 'Heartbreak', slug: 'heartbreak'},
        {id: 4, name: 'Late Night', slug: 'late-night'},
      ],
    );
  },

  async discoverHosts(topic?: string, language?: string): Promise<DiscoverHost[]> {
    const params: Record<string, string> = {};
    if (topic && topic !== 'all') {
      params.topic = topic;
    }
    if (language && language !== 'All') {
      params.language = language;
    }
    return withSandboxFallback(
      async () => (await apiClient.get<DiscoverHost[]>('/discover', {params})).data,
      () =>
        SandboxState.hosts.filter(h => {
          const topicOk =
            !params.topic || h.categories?.some(c => c.slug === params.topic);
          const langOk = !params.language || h.languages.includes(params.language);
          return Boolean(topicOk && langOk);
        }),
    );
  },

  async getMyWallet(): Promise<WalletSummary> {
    return withSandboxFallback(
      async () => (await apiClient.get<WalletSummary>('/me/wallet')).data,
      () => ({
        userId: SandboxState.userId,
        coinBalance: SandboxState.coinBalance,
        earnedCoinsBalance: SandboxState.earnedCoinsBalance,
      }),
    );
  },

  async getCoinPackages(): Promise<CoinPack[]> {
    return withSandboxFallback(
      async () => {
        const raw = (await apiClient.get<Array<Record<string, unknown>>>('/me/wallet/packages')).data;
        return raw.map(p => ({
          id: Number(p.id),
          productId: String(p.productId ?? p.playProductId ?? ''),
          coinAmount: Number(p.coinAmount ?? 0),
          bonusCoins: Number(p.bonusCoins ?? 0),
          priceInInr: Number(p.priceInInr ?? 0),
          originalPriceInInr: p.originalPriceInInr != null ? Number(p.originalPriceInInr) : null,
          offerBadge: p.offerBadge != null ? String(p.offerBadge) : null,
          title: String(p.title ?? p.displayTitle ?? 'Coin Pack'),
        }));
      },
      () => [
        {
          id: 1,
          productId: 'coins_100',
          coinAmount: 100,
          bonusCoins: 10,
          priceInInr: 99,
          originalPriceInInr: 110,
          offerBadge: '10% EXTRA',
          title: 'Starter Pack',
        },
        {
          id: 2,
          productId: 'coins_500',
          coinAmount: 500,
          bonusCoins: 100,
          priceInInr: 449,
          originalPriceInInr: 600,
          offerBadge: '20% EXTRA',
          title: 'Popular Pack',
        },
        {
          id: 3,
          productId: 'coins_1000',
          coinAmount: 1000,
          bonusCoins: 250,
          priceInInr: 899,
          originalPriceInInr: 1250,
          offerBadge: 'BEST VALUE',
          title: 'Value Pack',
        },
      ],
    );
  },

  async verifyPlayPurchase(payload: {
    userId: string;
    signedData: string;
    signature: string;
    productId: string;
    orderId: string;
  }): Promise<PlayPurchaseResponse> {
    return withSandboxFallback(
      async () =>
        (await apiClient.post<PlayPurchaseResponse>('/me/wallet/verify-play-purchase', payload))
          .data,
      () => {
        const added = payload.productId.includes('1000')
          ? 1250
          : payload.productId.includes('500')
          ? 600
          : 110;
        SandboxState.coinBalance += added;
        SandboxState.transactions.unshift({
          id: 'tx-' + Date.now(),
          amount: added,
          balanceAfter: SandboxState.coinBalance,
          type: 'PLAY_PURCHASE',
          description: `Purchased ${payload.productId}`,
          createdAt: new Date().toISOString(),
        });
        return {
          status: 'SUCCESS',
          message: 'Sandbox coins credited',
          newBalance: SandboxState.coinBalance,
        };
      },
    );
  },

  async getMyTransactions(): Promise<WalletTransaction[]> {
    return withSandboxFallback(
      async () => {
        const raw = (
          await apiClient.get<Array<Record<string, unknown>>>('/me/wallet/transactions')
        ).data;
        return raw.map(t => ({
          id: String(t.id),
          amount: Number(t.amount ?? 0),
          balanceAfter: Number(t.balanceAfter ?? 0),
          type: String(t.type ?? t.transactionType ?? ''),
          referenceId: t.referenceId ? String(t.referenceId) : undefined,
          description: t.description ? String(t.description) : undefined,
          createdAt: String(t.createdAt ?? new Date().toISOString()),
        }));
      },
      () => SandboxState.transactions,
    );
  },

  async applyHost(payload: HostRegistrationPayload): Promise<{status: string; listenerId?: string}> {
    return withSandboxFallback(
      async () =>
        (await apiClient.post<{status: string; listenerId?: string}>('/listeners/apply', payload))
          .data,
      () => {
        SandboxState.kycStatus = 'PENDING';
        SandboxState.languages = payload.languages;
        SandboxState.preferredTimeSlots = payload.preferredTimeSlots;
        return {status: 'PENDING', listenerId: SandboxState.userId};
      },
    );
  },

  async devVerifyHost(): Promise<{status: string; userId: string}> {
    if (IS_PROD) {
      throw new Error('Not available in production');
    }
    return withSandboxFallback(
      async () => (await apiClient.post<{status: string; userId: string}>('/dev/listener/verify')).data,
      () => {
        SandboxState.kycStatus = 'VERIFIED';
        SandboxState.role = 'LISTENER';
        return {status: 'VERIFIED', userId: SandboxState.userId};
      },
    );
  },

  async toggleHostOnline(userId: string): Promise<{isOnline: boolean}> {
    return withSandboxFallback(
      async () => (await apiClient.post<{isOnline: boolean}>(`/listeners/${userId}/toggle-online`)).data,
      () => {
        SandboxState.isHostOnline = !SandboxState.isHostOnline;
        return {isOnline: SandboxState.isHostOnline};
      },
    );
  },

  async initiateCall(
    callerId: string,
    listenerId: string,
    categoryId?: number | string,
  ): Promise<CallToken> {
    return withSandboxFallback(
      async () =>
        (await apiClient.post<CallToken>('/calls', {callerId, listenerId, categoryId})).data,
      () => ({
        callSessionId: 'sandbox-call-' + Date.now(),
        channelName: 'sandbox_ch_' + Date.now(),
        agoraAppId: 'dev-sandbox-app',
        agoraToken: 'mock-token',
        ratePerMinuteCoins: 20,
        callerBalance: SandboxState.coinBalance,
      }),
    );
  },

  async sandboxConnectCall(callId: string): Promise<CallToken> {
    if (IS_PROD) {
      throw new Error('Not available in production');
    }
    return withSandboxFallback(
      async () => (await apiClient.post<CallToken>(`/calls/${callId}/sandbox-connect`)).data,
      () => ({
        callSessionId: callId,
        channelName: 'sandbox_ch',
        agoraAppId: 'dev-sandbox-app',
        agoraToken: 'mock-token',
        ratePerMinuteCoins: 20,
        callerBalance: SandboxState.coinBalance,
      }),
    );
  },

  async getCallStatus(callId: string): Promise<CallStatusSnapshot> {
    return withSandboxFallback(
      async () => (await apiClient.get<CallStatusSnapshot>(`/calls/${callId}`)).data,
      () => ({
        status: 'CONNECTED',
        durationSeconds: 10,
        ratePerMinuteCoins: 20,
        totalCoinsCharged: 20,
        callerBalance: SandboxState.coinBalance,
      }),
    );
  },

  async acceptCall(callId: string): Promise<void> {
    await apiClient.post(`/calls/${callId}/accept`);
  },

  async rejectCall(callId: string): Promise<void> {
    await apiClient.post(`/calls/${callId}/reject`);
  },

  async endCall(
    callId: string,
    reason: 'CALLER_HANGUP' | 'LISTENER_HANGUP' | 'NETWORK_TIMEOUT' = 'CALLER_HANGUP',
  ): Promise<void> {
    await withSandboxFallback(
      async () => {
        await apiClient.post(`/calls/${callId}/end`, null, {params: {reason}});
      },
      () => undefined,
    );
  },

  async getGifts(): Promise<GiftItem[]> {
    return withSandboxFallback(
      async () => (await apiClient.get<GiftItem[]>('/gifts')).data,
      () => [
        {id: 1, name: 'Coffee', emoji: '☕', coinPrice: 10},
        {id: 2, name: 'Heart', emoji: '💖', coinPrice: 25},
        {id: 3, name: 'Star', emoji: '🌟', coinPrice: 50},
        {id: 4, name: 'Crown', emoji: '👑', coinPrice: 100},
      ],
    );
  },

  async sendGift(
    senderId: string,
    recipientId: string,
    giftId: number,
    callSessionId: string,
  ): Promise<SendGiftResponse> {
    return withSandboxFallback(
      async () =>
        (
          await apiClient.post<SendGiftResponse>('/gifts/send', {
            senderId,
            recipientId,
            giftId,
            callSessionId,
          })
        ).data,
      () => {
        const gift = {id: giftId, name: 'Gift', emoji: '🎁', coinPrice: 10};
        SandboxState.coinBalance = Math.max(0, SandboxState.coinBalance - 10);
        return {
          status: 'SENT',
          gift,
          coinsSpent: 10,
          senderNewBalance: SandboxState.coinBalance,
        };
      },
    );
  },

  async getChatMessages(userA: string, userB: string): Promise<ChatMessageDto[]> {
    return withSandboxFallback(
      async () =>
        (await rootApiClient.get<ChatMessageDto[]>('/chat/messages', {params: {userA, userB}}))
          .data,
      () => SandboxState.chats[userB] || [],
    );
  },

  async sendChatMessage(
    senderId: string,
    recipientId: string,
    messageText: string,
  ): Promise<ChatMessageDto> {
    return withSandboxFallback(
      async () =>
        (
          await rootApiClient.post<ChatMessageDto>('/chat/send', {
            senderId,
            recipientId,
            messageText,
          })
        ).data,
      () => {
        const msg: ChatMessageDto = {
          id: 'msg-' + Date.now(),
          senderId,
          recipientId,
          messageText,
          isRead: false,
          createdAt: new Date().toISOString(),
        };
        SandboxState.chats[recipientId] = [...(SandboxState.chats[recipientId] || []), msg];
        return msg;
      },
    );
  },

  async reportUser(
    userId: string,
    reportedUserId: string,
    reason = 'INAPPROPRIATE_BEHAVIOR',
    details?: string,
  ): Promise<void> {
    await withSandboxFallback(
      async () => {
        await apiClient.post(`/safety/${userId}/reports`, {reportedUserId, reason, details});
      },
      () => undefined,
    );
  },

  async blockUser(userId: string, blockedUserId: string): Promise<void> {
    await withSandboxFallback(
      async () => {
        await apiClient.post(`/safety/${userId}/blocks`, {blockedUserId});
      },
      () => {
        SandboxState.hosts = SandboxState.hosts.filter(h => h.userId !== blockedUserId);
      },
    );
  },
};
