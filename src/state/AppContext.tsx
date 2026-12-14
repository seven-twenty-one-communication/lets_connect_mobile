import React, {createContext, useCallback, useContext, useEffect, useState} from 'react';
import {
  extractApiError,
  getApiBaseUrl,
  LetsConnectApi,
  setAccessToken,
  setApiBaseUrl,
} from '../api/client';
import {IS_PROD} from '../config/env';
import {AgoraAudioService} from '../services/agoraService';
import {SessionStorage} from '../services/sessionStorage';
import {
  ActiveCallSession,
  AudioChannelState,
  AuthSession,
  CategoryItem,
  ChatMessageDto,
  CoinPack,
  DiscoverHost,
  GiftItem,
  HostRegistrationPayload,
  MeProfile,
  RuntimeConfig,
  SendOtpResponse,
  TabKey,
  WalletSummary,
  WalletTransaction,
} from '../types';

interface AppContextValue {
  bootstrapped: boolean;
  isLoading: boolean;
  session: AuthSession | null;
  runtimeConfig: RuntimeConfig;
  me: MeProfile | null;
  categories: CategoryItem[];
  hosts: DiscoverHost[];
  wallet: WalletSummary;
  coinPacks: CoinPack[];
  transactions: WalletTransaction[];
  gifts: GiftItem[];
  activeTab: TabKey;
  setActiveTab: (tab: TabKey) => void;
  showHostPortal: boolean;
  setShowHostPortal: (show: boolean) => void;
  activeChatHost: DiscoverHost | null;
  chatMessages: ChatMessageDto[];
  openChat: (host: DiscoverHost | null) => Promise<void>;
  sendChatMessage: (text: string) => Promise<void>;
  activeCall: ActiveCallSession | null;
  audioState: AudioChannelState;
  alertMessage: string | null;
  clearAlert: () => void;
  showAlert: (msg: string) => void;
  selectedTopic: string;
  selectedLanguage: string;
  applyFilters: (topic: string, language: string) => Promise<void>;
  refreshWorkspace: () => Promise<void>;
  sendOtp: (phoneNumber: string) => Promise<SendOtpResponse>;
  verifyOtp: (phoneNumber: string, otp: string) => Promise<void>;
  startCall: (host: DiscoverHost) => Promise<void>;
  endActiveCall: (reason?: 'CALLER_HANGUP' | 'LISTENER_HANGUP' | 'NETWORK_TIMEOUT') => Promise<void>;
  toggleMute: () => void;
  toggleSpeaker: () => void;
  sendGiftInCall: (gift: GiftItem) => Promise<string | null>;
  reportAndBlockActiveCall: () => Promise<void>;
  applyHost: (payload: Omit<HostRegistrationPayload, 'userId'>) => Promise<void>;
  devApproveHost: () => Promise<void>;
  toggleHostOnline: () => Promise<void>;
  updateProfile: (nickname: string, preferredLanguages: string[]) => Promise<void>;
  buyCoinPack: (pack: CoinPack, methodLabel?: string) => Promise<void>;
  signOut: () => Promise<void>;
  apiBaseUrl: string;
  testAndSaveServerUrl: (url: string) => Promise<boolean>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [bootstrapped, setBootstrapped] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [runtimeConfig, setRuntimeConfig] = useState<RuntimeConfig>({
    sandboxMode: !IS_PROD,
    mockOtp: !IS_PROD,
    mockPayments: !IS_PROD,
    mockVoice: !IS_PROD,
    autoAcceptCalls: !IS_PROD,
  });
  const [me, setMe] = useState<MeProfile | null>(null);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [hosts, setHosts] = useState<DiscoverHost[]>([]);
  const [wallet, setWallet] = useState<WalletSummary>({
    userId: '',
    coinBalance: 0,
    earnedCoinsBalance: 0,
  });
  const [coinPacks, setCoinPacks] = useState<CoinPack[]>([]);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [gifts, setGifts] = useState<GiftItem[]>([]);
  const [activeTab, setActiveTab] = useState<TabKey>('discover');
  const [showHostPortal, setShowHostPortal] = useState(false);
  const [activeChatHost, setActiveChatHost] = useState<DiscoverHost | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessageDto[]>([]);
  const [activeCall, setActiveCall] = useState<ActiveCallSession | null>(null);
  const [audioState, setAudioState] = useState<AudioChannelState>(AgoraAudioService.getState());
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [selectedTopic, setSelectedTopic] = useState('all');
  const [selectedLanguage, setSelectedLanguage] = useState('All');
  const [apiBaseUrl, setApiBaseUrlState] = useState(getApiBaseUrl());

  const showAlert = useCallback((msg: string) => setAlertMessage(msg), []);
  const clearAlert = useCallback(() => setAlertMessage(null), []);

  const hydrateWorkspace = useCallback(
    async (topic = selectedTopic, language = selectedLanguage) => {
      const [meRes, catRes, hostRes, walletRes, packRes, txRes, giftRes] =
        await Promise.all([
          LetsConnectApi.getMe(),
          LetsConnectApi.getCategories(),
          LetsConnectApi.discoverHosts(topic, language),
          LetsConnectApi.getMyWallet(),
          LetsConnectApi.getCoinPackages(),
          LetsConnectApi.getMyTransactions(),
          LetsConnectApi.getGifts(),
        ]);
      setMe(meRes);
      setCategories(catRes);
      setHosts(hostRes);
      setWallet(walletRes);
      setCoinPacks(packRes);
      setTransactions(txRes);
      setGifts(giftRes);
    },
    [selectedLanguage, selectedTopic],
  );

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const savedUrl = await SessionStorage.getApiBaseUrl();
        if (savedUrl && !IS_PROD) {
          setApiBaseUrl(savedUrl);
          setApiBaseUrlState(savedUrl);
        }
        try {
          const cfg = await LetsConnectApi.getRuntimeConfig();
          if (mounted) {
            setRuntimeConfig(cfg);
          }
        } catch {
          // Ignore config load failure at boot
        }

        const stored = await SessionStorage.getTokens();
        if (stored) {
          setAccessToken(stored.accessToken);
          try {
            await hydrateWorkspace('all', 'All');
            const profile = await LetsConnectApi.getMe();
            if (mounted) {
              setSession({
                accessToken: stored.accessToken,
                refreshToken: stored.refreshToken,
                user: {id: profile.userId, nickname: profile.nickname},
              });
            }
          } catch {
            try {
              const refreshed = await LetsConnectApi.refreshSession(stored.refreshToken);
              setAccessToken(refreshed.accessToken);
              await SessionStorage.saveTokens(refreshed.accessToken, refreshed.refreshToken);
              await hydrateWorkspace('all', 'All');
              if (mounted) {
                setSession(refreshed);
              }
            } catch {
              setAccessToken(null);
              await SessionStorage.clearTokens();
            }
          }
        }
      } finally {
        if (mounted) {
          setBootstrapped(true);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [hydrateWorkspace]);

  const sendOtp = useCallback(async (phoneNumber: string) => {
    const res = await LetsConnectApi.sendOtp(phoneNumber);
    return res;
  }, []);

  const verifyOtp = useCallback(
    async (phoneNumber: string, otp: string) => {
      setIsLoading(true);
      try {
        const auth = await LetsConnectApi.verifyOtp(phoneNumber, otp);
        setAccessToken(auth.accessToken);
        await SessionStorage.saveTokens(auth.accessToken, auth.refreshToken);
        await SessionStorage.savePhoneNumber(phoneNumber);
        setSession(auth);
        await hydrateWorkspace('all', 'All');
      } finally {
        setIsLoading(false);
      }
    },
    [hydrateWorkspace],
  );

  const applyFilters = useCallback(async (topic: string, language: string) => {
    setSelectedTopic(topic);
    setSelectedLanguage(language);
    const list = await LetsConnectApi.discoverHosts(topic, language);
    setHosts(list);
  }, []);

  const refreshWorkspace = useCallback(async () => {
    await hydrateWorkspace(selectedTopic, selectedLanguage);
  }, [hydrateWorkspace, selectedLanguage, selectedTopic]);

  const openChat = useCallback(
    async (host: DiscoverHost | null) => {
      setActiveChatHost(host);
      if (!host || !me) {
        setChatMessages([]);
        return;
      }
      try {
        const msgs = await LetsConnectApi.getChatMessages(me.userId, host.userId);
        setChatMessages(msgs);
      } catch (e) {
        showAlert(extractApiError(e, 'Unable to load messages'));
      }
    },
    [me, showAlert],
  );

  const sendChatMessage = useCallback(
    async (text: string) => {
      if (!me || !activeChatHost || !text.trim()) {
        return;
      }
      const msg = await LetsConnectApi.sendChatMessage(
        me.userId,
        activeChatHost.userId,
        text.trim(),
      );
      setChatMessages(prev => [...prev, msg]);
    },
    [activeChatHost, me],
  );

  const endActiveCall = useCallback(
    async (reason: 'CALLER_HANGUP' | 'LISTENER_HANGUP' | 'NETWORK_TIMEOUT' = 'CALLER_HANGUP') => {
      const current = activeCall;
      setActiveCall(null);
      await AgoraAudioService.leaveChannel();
      setAudioState(AgoraAudioService.getState());
      if (current) {
        try {
          await LetsConnectApi.endCall(current.callSessionId, reason);
        } catch {
          // Ignore end-call error
        }
        try {
          await refreshWorkspace();
        } catch {
          // Ignore refresh error
        }
      }
    },
    [activeCall, refreshWorkspace],
  );

  const startCall = useCallback(
    async (host: DiscoverHost) => {
      if (!me) {
        return;
      }
      if (!host.isOnline || host.isOnCall) {
        showAlert(`${host.nickname} is currently unavailable for a call.`);
        return;
      }
      if (wallet.coinBalance < host.pricePerMinuteCoins) {
        showAlert(
          `You need at least ${host.pricePerMinuteCoins} coins to call ${host.nickname}. Please recharge your wallet in Me.`,
        );
        return;
      }
      try {
        const token = await LetsConnectApi.initiateCall(
          me.userId,
          host.userId,
          host.categories?.[0]?.id,
        );
        const sessionObj: ActiveCallSession = {
          callSessionId: token.callSessionId,
          channelName: token.channelName,
          agoraAppId: token.agoraAppId,
          agoraToken: token.agoraToken,
          companion: host,
          ratePerMinuteCoins: token.ratePerMinuteCoins || host.pricePerMinuteCoins,
          callerBalance: token.callerBalance ?? wallet.coinBalance,
          status: 'RINGING',
          durationSeconds: 0,
        };
        setActiveCall(sessionObj);
        const chState = await AgoraAudioService.joinChannel(
          token.agoraAppId,
          token.agoraToken,
          token.channelName,
          {
            onRemoteJoined: () => {
              setActiveCall(prev => (prev ? {...prev, status: 'CONNECTED'} : null));
            },
            onRemoteLeft: () => {
              endActiveCall('LISTENER_HANGUP');
            },
          },
        );
        setAudioState(chState);

        if (!IS_PROD && runtimeConfig.mockVoice && runtimeConfig.autoAcceptCalls) {
          setTimeout(async () => {
            try {
              await LetsConnectApi.sandboxConnectCall(token.callSessionId);
            } catch {
              // Ignore sandbox connect error
            }
            setActiveCall(prev =>
              prev && prev.callSessionId === token.callSessionId
                ? {...prev, status: 'CONNECTED'}
                : prev,
            );
          }, 1500);
        }
      } catch (e) {
        showAlert(extractApiError(e, 'Unable to start call'));
      }
    },
    [endActiveCall, me, runtimeConfig.autoAcceptCalls, runtimeConfig.mockVoice, showAlert, wallet.coinBalance],
  );

  // 1-second local timer + 10-second backend status sync while call is active
  useEffect(() => {
    if (!activeCall) {
      return;
    }
    const secTimer = setInterval(() => {
      setActiveCall(prev =>
        prev && prev.status === 'CONNECTED'
          ? {...prev, durationSeconds: prev.durationSeconds + 1}
          : prev,
      );
    }, 1000);

    const pollTimer = setInterval(async () => {
      try {
        const snap = await LetsConnectApi.getCallStatus(activeCall.callSessionId);
        if (snap.status === 'CONNECTED') {
          setActiveCall(prev =>
            prev
              ? {
                  ...prev,
                  status: 'CONNECTED',
                  callerBalance: snap.callerBalance,
                }
              : null,
          );
          setWallet(prev => ({...prev, coinBalance: snap.callerBalance}));
        } else if (snap.status === 'COMPLETED' || snap.status === 'ENDED' || snap.status === 'FAILED') {
          const reason = snap.disconnectReason;
          await endActiveCall('NETWORK_TIMEOUT');
          if (reason === 'BALANCE_EXHAUSTED') {
            showAlert('Call ended because your coin balance was exhausted.');
          }
        }
      } catch {
        // Ignore transient poll error
      }
    }, 10000);

    return () => {
      clearInterval(secTimer);
      clearInterval(pollTimer);
    };
  }, [activeCall, endActiveCall, showAlert]);

  const toggleMute = useCallback(() => {
    setAudioState(AgoraAudioService.setMuted(!audioState.isMuted));
  }, [audioState.isMuted]);

  const toggleSpeaker = useCallback(() => {
    setAudioState(AgoraAudioService.setSpeaker(!audioState.isSpeakerOn));
  }, [audioState.isSpeakerOn]);

  const sendGiftInCall = useCallback(
    async (gift: GiftItem): Promise<string | null> => {
      if (!me || !activeCall) {
        return null;
      }
      try {
        const res = await LetsConnectApi.sendGift(
          me.userId,
          activeCall.companion.userId,
          gift.id,
          activeCall.callSessionId,
        );
        setWallet(prev => ({...prev, coinBalance: res.senderNewBalance}));
        setActiveCall(prev => (prev ? {...prev, callerBalance: res.senderNewBalance} : null));
        return `Sent ${gift.emoji} ${gift.name} (-${res.coinsSpent} coins)`;
      } catch (e) {
        showAlert(extractApiError(e, 'Unable to send gift'));
        return null;
      }
    },
    [activeCall, me, showAlert],
  );

  const reportAndBlockActiveCall = useCallback(async () => {
    if (!me || !activeCall) {
      return;
    }
    const targetId = activeCall.companion.userId;
    try {
      await LetsConnectApi.reportUser(me.userId, targetId, 'INAPPROPRIATE_BEHAVIOR');
      await LetsConnectApi.blockUser(me.userId, targetId);
    } catch {
      // Proceed to hang up even if report fails
    }
    await endActiveCall('CALLER_HANGUP');
    showAlert('User reported and blocked.');
  }, [activeCall, endActiveCall, me, showAlert]);

  const applyHost = useCallback(
    async (payload: Omit<HostRegistrationPayload, 'userId'>) => {
      if (!me) {
        return;
      }
      await LetsConnectApi.applyHost({userId: me.userId, ...payload});
      await refreshWorkspace();
    },
    [me, refreshWorkspace],
  );

  const devApproveHost = useCallback(async () => {
    if (IS_PROD) {
      return;
    }
    await LetsConnectApi.devVerifyHost();
    await refreshWorkspace();
  }, [refreshWorkspace]);

  const toggleHostOnline = useCallback(async () => {
    if (!me) {
      return;
    }
    const res = await LetsConnectApi.toggleHostOnline(me.userId);
    setMe(prev => (prev ? {...prev, isHostOnline: res.isOnline} : null));
    await refreshWorkspace();
  }, [me, refreshWorkspace]);

  const updateProfile = useCallback(
    async (nickname: string, preferredLanguages: string[]) => {
      const updated = await LetsConnectApi.updateMe({nickname, preferredLanguages});
      setMe(updated);
    },
    [],
  );

  const buyCoinPack = useCallback(
    async (pack: CoinPack, methodLabel = 'UPI') => {
      if (!me) {
        return;
      }
      if (IS_PROD && !runtimeConfig.mockPayments) {
        showAlert('Live Play Billing / Razorpay checkout must be completed in production build.');
        return;
      }
      const orderId = `MOCK_PURCHASE:${methodLabel}:${Date.now()}`;
      const res = await LetsConnectApi.verifyPlayPurchase({
        userId: me.userId,
        signedData: orderId,
        signature: 'sandbox-sig',
        productId: pack.productId,
        orderId,
      });
      setWallet(prev => ({...prev, coinBalance: res.newBalance}));
      const txs = await LetsConnectApi.getMyTransactions();
      setTransactions(txs);
      showAlert(`${pack.title} credited! New balance: ${res.newBalance} coins.`);
    },
    [me, runtimeConfig.mockPayments, showAlert],
  );

  const signOut = useCallback(async () => {
    await AgoraAudioService.leaveChannel();
    await LetsConnectApi.logoutCurrentSession();
    setAccessToken(null);
    await SessionStorage.clearAll();
    setActiveCall(null);
    setActiveChatHost(null);
    setShowHostPortal(false);
    setSession(null);
    setMe(null);
  }, []);

  const testAndSaveServerUrl = useCallback(async (url: string) => {
    if (IS_PROD) {
      return false;
    }
    const clean = url.trim().replace(/\/+$/, '');
    const cfg = await LetsConnectApi.getRuntimeConfig(clean);
    setRuntimeConfig(cfg);
    setApiBaseUrl(clean);
    setApiBaseUrlState(clean);
    await SessionStorage.saveApiBaseUrl(clean);
    return true;
  }, []);

  return (
    <AppContext.Provider
      value={{
        bootstrapped,
        isLoading,
        session,
        runtimeConfig,
        me,
        categories,
        hosts,
        wallet,
        coinPacks,
        transactions,
        gifts,
        activeTab,
        setActiveTab,
        showHostPortal,
        setShowHostPortal,
        activeChatHost,
        chatMessages,
        openChat,
        sendChatMessage,
        activeCall,
        audioState,
        alertMessage,
        clearAlert,
        showAlert,
        selectedTopic,
        selectedLanguage,
        applyFilters,
        refreshWorkspace,
        sendOtp,
        verifyOtp,
        startCall,
        endActiveCall,
        toggleMute,
        toggleSpeaker,
        sendGiftInCall,
        reportAndBlockActiveCall,
        applyHost,
        devApproveHost,
        toggleHostOnline,
        updateProfile,
        buyCoinPack,
        signOut,
        apiBaseUrl,
        testAndSaveServerUrl,
      }}>
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
