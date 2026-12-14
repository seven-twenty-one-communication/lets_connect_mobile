import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  Alert,
  BackHandler,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  applyAsHost,
  blockUser,
  clearAccessToken,
  discoverHosts,
  endCall,
  extractApiError,
  getAccessToken,
  getCategories,
  getCoinPackages,
  getGifts,
  getMe,
  getMyTransactions,
  getMyWallet,
  getRuntimeConfig,
  initiateCall,
  logoutSession,
  purchaseCoinPackSandbox,
  refreshSession,
  reportUser,
  sandboxConnectCall,
  sandboxVerifyHost,
  sendGift,
  sendOtp,
  toggleHostOnline,
  updateMyProfile,
  type AuthSession,
  type CallToken,
  type CategoryItem,
  type CoinPack,
  type DiscoverHost,
  type GiftItem,
  type MeProfile,
  type RuntimeConfig,
  type WalletTransaction,
  verifyOtp,
} from './src/api/client';
import {CallScreen} from './src/screens/CallScreen';
import {ChatDetailScreen, ChatsListScreen} from './src/screens/ChatsScreen';
import {DiscoverScreen} from './src/screens/DiscoverScreen';
import {
  HostPortalScreen,
  type HostRegistrationPayload,
} from './src/screens/HostPortalScreen';
import {LoginScreen} from './src/screens/LoginScreen';
import {WalletProfileScreen} from './src/screens/WalletProfileScreen';
import {Colors, Fonts, Radii} from './src/theme/colors';
import {useResponsive} from './src/theme/responsive';

type TabKey = 'discover' | 'chats' | 'me';

const DEFAULT_RUNTIME: RuntimeConfig = {
  sandboxMode: false,
  mockOtp: false,
  mockPayments: false,
  mockVoice: false,
  autoAcceptCalls: false,
};

export default function App(): React.JSX.Element {
  const responsive = useResponsive();
  const [runtimeConfig, setRuntimeConfig] =
    useState<RuntimeConfig>(DEFAULT_RUNTIME);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [profile, setProfile] = useState<MeProfile | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [debugOtp, setDebugOtp] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<TabKey>('discover');
  const [selectedTopic, setSelectedTopic] = useState('all');
  const [selectedLanguage, setSelectedLanguage] = useState('All');
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [hosts, setHosts] = useState<DiscoverHost[]>([]);
  const [gifts, setGifts] = useState<GiftItem[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [coinBalance, setCoinBalance] = useState(0);
  const [earnedCoinsBalance, setEarnedCoinsBalance] = useState(0);
  const [coinPackages, setCoinPackages] = useState<CoinPack[]>([]);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [isHostOnline, setIsHostOnline] = useState(false);

  const [showHostPortal, setShowHostPortal] = useState(false);
  const [activeChatHost, setActiveChatHost] = useState<DiscoverHost | null>(
    null,
  );
  const [activeCall, setActiveCall] = useState<{
    host: DiscoverHost;
    token: CallToken;
  } | null>(null);

  const startingCallRef = useRef(false);

  const loadWorkspaceData = useCallback(
    async (topicSlug: string, lang: string) => {
      setIsRefreshing(true);
      try {
        const [meData, catList, hostList, wallet, packs, txList, giftList] =
          await Promise.all([
            getMe(),
            getCategories().catch(() => []),
            discoverHosts(topicSlug, lang).catch(() => []),
            getMyWallet().catch(() => null),
            getCoinPackages().catch(() => []),
            getMyTransactions().catch(() => []),
            getGifts().catch(() => []),
          ]);
        setProfile(meData);
        setIsHostOnline(Boolean(meData.isHostOnline));
        setCategories(catList);
        setHosts(hostList);
        setGifts(giftList);
        if (wallet) {
          setCoinBalance(wallet.coinBalance ?? 0);
          setEarnedCoinsBalance(wallet.earnedCoinsBalance ?? 0);
        }
        setCoinPackages(packs);
        setTransactions(txList);
      } catch {
        // Keep existing state if a transient refresh fails
      } finally {
        setIsRefreshing(false);
      }
    },
    [],
  );

  // Fetch backend sandbox/production config + restore Keychain session on launch
  useEffect(() => {
    getRuntimeConfig()
      .then(setRuntimeConfig)
      .catch(() => setRuntimeConfig(DEFAULT_RUNTIME));

    getAccessToken()
      .then(async token => {
        if (!token) {
          return;
        }
        try {
          let activeToken = token;
          let me: MeProfile;
          try {
            me = await getMe();
          } catch {
            const refreshed = await refreshSession();
            activeToken = refreshed.accessToken;
            me = await getMe();
          }
          setProfile(me);
          setIsHostOnline(Boolean(me.isHostOnline));
          setSession({
            accessToken: activeToken,
            refreshToken: '',
            expiresAt: '',
            user: {
              id: me.userId,
              nickname: me.nickname,
              avatarUrl: me.avatarUrl,
              profileState: 'ACTIVE',
            },
            isNewUser: false,
            coinBalance: 0,
          });
          await loadWorkspaceData('all', 'All');
        } catch {
          await clearAccessToken();
        }
      })
      .catch(() => setAuthError('Unable to restore saved session'));
  }, [loadWorkspaceData]);

  // Reload discovery hosts when topic or language filter changes
  useEffect(() => {
    if (!session) {
      return;
    }
    discoverHosts(selectedTopic, selectedLanguage)
      .then(setHosts)
      .catch(() => setHosts([]));
  }, [session, selectedTopic, selectedLanguage]);

  const handleSendOtp = async (formattedPhone: string) => {
    setAuthError(null);
    setDebugOtp(null);
    setIsAuthLoading(true);
    try {
      const res = await sendOtp(formattedPhone);
      setOtpSent(true);
      if (res.debugOtp) {
        setDebugOtp(res.debugOtp);
      }
      if (res.sandboxMode) {
        setRuntimeConfig(prev => ({...prev, sandboxMode: true, mockOtp: true}));
      }
    } catch (err) {
      setAuthError(
        extractApiError(err, 'Unable to send OTP. Check server connection.'),
      );
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleVerifyOtp = async (formattedPhone: string, otpCode: string) => {
    setAuthError(null);
    setIsAuthLoading(true);
    try {
      const nextSession = await verifyOtp(formattedPhone, otpCode);
      setSession(nextSession);
      setCoinBalance(nextSession.coinBalance ?? 0);
      setOtpSent(false);
      setDebugOtp(null);
      await loadWorkspaceData(selectedTopic, selectedLanguage);
    } catch (err) {
      setAuthError(extractApiError(err, 'Invalid or expired OTP'));
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await logoutSession();
    setSession(null);
    setProfile(null);
    setHosts([]);
    setIsHostOnline(false);
    setShowHostPortal(false);
    setActiveTab('discover');
    setSelectedTopic('all');
    setSelectedLanguage('All');
    setActiveChatHost(null);
    setActiveCall(null);
    setOtpSent(false);
    setDebugOtp(null);
    setAuthError(null);
  };

  const handlePurchasePack = async (pack: CoinPack, method: string) => {
    if (!session) {
      return;
    }
    try {
      const res = await purchaseCoinPackSandbox(session.user.id, pack.productId);
      setCoinBalance(res.newBalance);
      const updatedTx = await getMyTransactions().catch(() => transactions);
      setTransactions(updatedTx);
      Alert.alert(
        'Coins Added!',
        `${pack.coinAmount + pack.bonusCoins} coins credited via ${method}. New balance: ${res.newBalance} coins.`,
      );
    } catch (err) {
      Alert.alert(
        'Checkout Failed',
        extractApiError(err, 'Unable to complete sandbox purchase.'),
      );
    }
  };

  const handleUpdateProfile = async (
    nextNickname: string,
    nextLanguages: string[],
  ) => {
    try {
      const updated = await updateMyProfile({
        nickname: nextNickname,
        preferredLanguages: nextLanguages,
      });
      setProfile(updated);
      Alert.alert('Profile Updated', 'Your anonymous profile has been saved.');
    } catch (err) {
      Alert.alert(
        'Update Failed',
        extractApiError(err, 'Unable to update profile.'),
      );
    }
  };

  const handleApplyAsHost = async (payload: HostRegistrationPayload) => {
    if (!session) {
      return;
    }
    try {
      await applyAsHost({userId: session.user.id, ...payload});
      await loadWorkspaceData(selectedTopic, selectedLanguage);
    } catch (err) {
      Alert.alert(
        'Host Registration',
        extractApiError(err, 'Unable to submit host registration.'),
      );
    }
  };

  const handleSandboxVerifyHost = async () => {
    try {
      await sandboxVerifyHost();
      await loadWorkspaceData(selectedTopic, selectedLanguage);
      Alert.alert(
        'Host Approved (Admin Preview)',
        'Your Host Portal is now active. Toggle Online whenever you are ready to receive calls.',
      );
    } catch (err) {
      Alert.alert(
        'Approval Failed',
        extractApiError(err, 'Submit a host registration first.'),
      );
    }
  };

  const handleStartCall = async (host: DiscoverHost) => {
    if (!session || startingCallRef.current || activeCall) {
      return;
    }
    if (!host.isOnline || host.isOnCall) {
      Alert.alert(
        'Companion Unavailable',
        host.isOnCall
          ? `${host.nickname} is currently on another call.`
          : `${host.nickname} is currently offline.`,
      );
      return;
    }
    startingCallRef.current = true;
    try {
      const token = await initiateCall(
        session.user.id,
        host.userId,
        host.categories[0]?.id,
      );
      if (typeof token.callerBalance === 'number') {
        setCoinBalance(token.callerBalance);
      }
      setActiveCall({host, token});
    } catch (err) {
      const msg = extractApiError(err, 'Unable to initiate call.');
      if (msg.toLowerCase().includes('insufficient coin')) {
        Alert.alert('Low Coin Balance', msg, [
          {text: 'Cancel', style: 'cancel'},
          {text: 'Recharge Coins', onPress: () => setActiveTab('me')},
        ]);
      } else {
        Alert.alert('Cannot Start Call', msg);
      }
    } finally {
      startingCallRef.current = false;
    }
  };

  const handleSandboxConnect = useCallback(
    async (callId: string): Promise<boolean> => {
      try {
        const res = await sandboxConnectCall(callId);
        if (typeof res.callerBalance === 'number') {
          setCoinBalance(res.callerBalance);
        }
        return true;
      } catch (err) {
        Alert.alert(
          'Call Connection Failed',
          extractApiError(err, 'Unable to connect sandbox call.'),
        );
        setActiveCall(null);
        return false;
      }
    },
    [],
  );

  const handleSendGift = async (gift: GiftItem) => {
    if (!session || !activeCall) {
      return;
    }
    try {
      const res = await sendGift({
        senderId: session.user.id,
        recipientId: activeCall.host.userId,
        giftId: gift.id,
        callSessionId: activeCall.token.callSessionId,
      });
      setCoinBalance(res.senderNewBalance);
    } catch (err) {
      Alert.alert(
        'Cannot Send Gift',
        extractApiError(err, 'Insufficient coins or call not connected.'),
      );
    }
  };

  const handleEndCall = useCallback(async () => {
    if (!activeCall) {
      return;
    }
    const callId = activeCall.token.callSessionId;
    setActiveCall(null);
    try {
      await endCall(callId, 'CALLER_HANGUP');
    } catch {
      // Ignore if call was already terminated by balance exhaustion or peer
    } finally {
      loadWorkspaceData(selectedTopic, selectedLanguage);
    }
  }, [activeCall, loadWorkspaceData, selectedLanguage, selectedTopic]);

  const handleReportAndBlock = async () => {
    if (!activeCall || !session) {
      return;
    }
    const hostId = activeCall.host.userId;
    const callId = activeCall.token.callSessionId;
    setActiveCall(null);
    try {
      await reportUser(session.user.id, hostId, 'INAPPROPRIATE_BEHAVIOR');
      await blockUser(session.user.id, hostId);
      await endCall(callId, 'CALLER_HANGUP').catch(() => undefined);
    } catch {
      // Fall back to refreshing workspace state
    } finally {
      loadWorkspaceData(selectedTopic, selectedLanguage);
    }
  };

  const handleToggleHostOnline = async () => {
    if (!session) {
      return;
    }
    try {
      const updated = await toggleHostOnline(session.user.id);
      setIsHostOnline(Boolean(updated.isOnline));
    } catch (err) {
      Alert.alert(
        'Host Availability',
        extractApiError(err, 'Unable to update host availability.'),
      );
    }
  };

  const handleOpenChat = (host: DiscoverHost) => {
    setActiveChatHost(host);
    if (responsive.useSplitView) {
      setActiveTab('chats');
    }
  };

  // Handle Android hardware Back button across Call, Chat Detail, Host Portal, and secondary tabs
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (activeCall) {
        Alert.alert(
          'End Voice Call?',
          'Pressing back will disconnect your active audio call.',
          [
            {text: 'Stay on Call', style: 'cancel'},
            {
              text: 'End Call',
              style: 'destructive',
              onPress: () => {
                handleEndCall();
              },
            },
          ],
        );
        return true;
      }
      if (activeChatHost && !responsive.useSplitView) {
        setActiveChatHost(null);
        return true;
      }
      if (showHostPortal) {
        setShowHostPortal(false);
        return true;
      }
      if (session && activeTab !== 'discover') {
        setActiveTab('discover');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [
    activeCall,
    activeChatHost,
    activeTab,
    handleEndCall,
    responsive.useSplitView,
    session,
    showHostPortal,
  ]);

  if (!session) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar
          barStyle="light-content"
          backgroundColor={Colors.background}
        />
        <LoginScreen
          isLoading={isAuthLoading}
          otpSent={otpSent}
          debugOtp={debugOtp}
          sandboxMode={runtimeConfig.sandboxMode}
          error={authError}
          onSendOtp={handleSendOtp}
          onVerifyOtp={handleVerifyOtp}
          onEditPhone={() => {
            setOtpSent(false);
            setDebugOtp(null);
            setAuthError(null);
          }}
        />
      </SafeAreaView>
    );
  }

  if (activeCall) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar
          barStyle="light-content"
          backgroundColor={Colors.background}
        />
        <CallScreen
          host={activeCall.host}
          callToken={activeCall.token}
          coinBalance={coinBalance}
          sandboxVoice={
            runtimeConfig.mockVoice ||
            activeCall.token.agoraToken.startsWith('MOCK_AGORA_')
          }
          autoAcceptCalls={runtimeConfig.autoAcceptCalls}
          gifts={gifts}
          onSandboxConnect={handleSandboxConnect}
          onBalanceSync={setCoinBalance}
          onSendGift={handleSendGift}
          onEndCall={handleEndCall}
          onReportAndBlock={handleReportAndBlock}
        />
      </SafeAreaView>
    );
  }

  // On compact & medium screens, Chat Detail opens full-screen; on expanded tablets it renders inline in Split View
  if (activeChatHost && !responsive.useSplitView) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" backgroundColor={Colors.surface} />
        <ChatDetailScreen
          currentUserId={session.user.id}
          host={activeChatHost}
          onBack={() => setActiveChatHost(null)}
          onCallHost={host => {
            setActiveChatHost(null);
            handleStartCall(host);
          }}
        />
      </SafeAreaView>
    );
  }

  if (showHostPortal) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" backgroundColor={Colors.surface} />
        <HostPortalScreen
          nickname={profile?.nickname || session.user.nickname || ''}
          phoneNumber={profile?.phoneNumber || ''}
          gender={profile?.gender}
          languages={profile?.preferredLanguages ?? []}
          preferredTimeSlots={profile?.preferredTimeSlots}
          kycStatus={profile?.kycStatus ?? null}
          isHostOnline={isHostOnline}
          hostRatePerMinuteCoins={profile?.hostRatePerMinuteCoins}
          hostPayoutPercentage={profile?.hostPayoutPercentage}
          earnedCoinsBalance={earnedCoinsBalance}
          sandboxMode={runtimeConfig.sandboxMode}
          onBack={() => setShowHostPortal(false)}
          onSubmitRegistration={handleApplyAsHost}
          onToggleHostOnline={handleToggleHostOnline}
          onSandboxApproveHost={handleSandboxVerifyHost}
        />
      </SafeAreaView>
    );
  }

  const tabs: Array<{key: TabKey; label: string; icon: string}> = [
    {key: 'discover', label: 'Discover', icon: '🧭'},
    {key: 'chats', label: 'Chats', icon: '💬'},
    {key: 'me', label: 'Me', icon: '👤'},
  ];

  const splitSelectedHost =
    activeChatHost && hosts.some(h => h.userId === activeChatHost.userId)
      ? activeChatHost
      : activeChatHost ?? hosts[0] ?? null;

  const mainContent = (
    <View style={styles.body}>
      {activeTab === 'discover' && (
        <DiscoverScreen
          nickname={profile?.nickname || session.user.nickname || 'Friend'}
          role={profile?.role ?? 'USER'}
          coinBalance={coinBalance}
          sandboxMode={runtimeConfig.sandboxMode}
          categories={categories}
          hosts={hosts}
          isRefreshing={isRefreshing}
          selectedTopic={selectedTopic}
          selectedLanguage={selectedLanguage}
          onSelectTopic={setSelectedTopic}
          onSelectLanguage={setSelectedLanguage}
          onRefresh={() => loadWorkspaceData(selectedTopic, selectedLanguage)}
          onOpenRecharge={() => setActiveTab('me')}
          onOpenHostPortal={() => setShowHostPortal(true)}
          onOpenChat={handleOpenChat}
          onCallHost={handleStartCall}
        />
      )}

      {activeTab === 'chats' &&
        (responsive.useSplitView ? (
          <View style={styles.splitChatsRoot}>
            <View
              style={[
                styles.splitListPane,
                {width: responsive.width >= 1100 ? 360 : 320},
              ]}>
              <ChatsListScreen
                hosts={hosts}
                selectedHostId={splitSelectedHost?.userId ?? null}
                compactPane
                onOpenChat={setActiveChatHost}
              />
            </View>
            <View style={styles.splitDetailPane}>
              {splitSelectedHost ? (
                <ChatDetailScreen
                  currentUserId={session.user.id}
                  host={splitSelectedHost}
                  showBackButton={false}
                  onBack={() => setActiveChatHost(null)}
                  onCallHost={handleStartCall}
                />
              ) : (
                <View style={styles.splitEmptyPane}>
                  <Text style={styles.splitEmptyTitle}>
                    Select a companion to chat
                  </Text>
                  <Text style={styles.splitEmptySubtitle}>
                    Your anonymous conversation will appear here alongside your
                    companion list.
                  </Text>
                </View>
              )}
            </View>
          </View>
        ) : (
          <ChatsListScreen hosts={hosts} onOpenChat={setActiveChatHost} />
        ))}

      {activeTab === 'me' && (
        <WalletProfileScreen
          nickname={profile?.nickname || session.user.nickname || 'Friend'}
          languages={profile?.preferredLanguages ?? []}
          role={profile?.role ?? 'USER'}
          kycStatus={profile?.kycStatus ?? null}
          isHostOnline={isHostOnline}
          sandboxMode={runtimeConfig.sandboxMode}
          mockPayments={runtimeConfig.mockPayments}
          coinBalance={coinBalance}
          earnedCoinsBalance={earnedCoinsBalance}
          packages={coinPackages}
          transactions={transactions}
          onPurchasePack={handlePurchasePack}
          onUpdateProfile={handleUpdateProfile}
          onOpenHostPortal={() => setShowHostPortal(true)}
          onSignOut={handleLogout}
        />
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.background} />

      {responsive.useNavRail ? (
        <View style={styles.railShell}>
          {/* Adaptive Left Navigation Rail for Foldables, Landscape & Tablets */}
          <View style={styles.navRail}>
            <View style={styles.railBrandBadge}>
              <Text style={styles.railBrandText}>LC</Text>
            </View>
            <View style={styles.railItems}>
              {tabs.map(tab => {
                const isSelected = activeTab === tab.key;
                return (
                  <TouchableOpacity
                    key={tab.key}
                    testID={`tab_${tab.key}`}
                    style={styles.railItem}
                    activeOpacity={0.8}
                    onPress={() => setActiveTab(tab.key)}>
                    <View
                      style={[
                        styles.navPill,
                        isSelected && styles.navPillSelected,
                      ]}>
                      <Text style={styles.navIcon}>{tab.icon}</Text>
                    </View>
                    <Text
                      style={[
                        styles.navLabel,
                        isSelected && styles.navLabelSelected,
                      ]}>
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
          {mainContent}
        </View>
      ) : (
        <>
          {mainContent}

          {/* Midnight Neon Bottom Tab Bar for Compact Phones */}
          <View style={styles.bottomNav}>
            {tabs.map(tab => {
              const isSelected = activeTab === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  testID={`tab_${tab.key}`}
                  style={styles.navItem}
                  activeOpacity={0.8}
                  onPress={() => setActiveTab(tab.key)}>
                  <View
                    style={[
                      styles.navPill,
                      isSelected && styles.navPillSelected,
                    ]}>
                    <Text style={styles.navIcon}>{tab.icon}</Text>
                  </View>
                  <Text
                    style={[
                      styles.navLabel,
                      isSelected && styles.navLabelSelected,
                    ]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
  railShell: {
    flex: 1,
    flexDirection: 'row',
  },
  navRail: {
    width: 88,
    backgroundColor: Colors.surface,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
    alignItems: 'center',
    paddingVertical: 18,
    gap: 24,
  },
  railBrandBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  railBrandText: {
    color: Colors.onPrimary,
    fontSize: 16,
    fontWeight: '800',
    fontFamily: Fonts.display,
  },
  railItems: {
    width: '100%',
    gap: 14,
    alignItems: 'center',
  },
  railItem: {
    width: '100%',
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  splitChatsRoot: {
    flex: 1,
    flexDirection: 'row',
  },
  splitListPane: {
    borderRightWidth: 1,
    borderRightColor: Colors.border,
    backgroundColor: Colors.background,
  },
  splitDetailPane: {
    flex: 1,
    minWidth: 0,
    backgroundColor: Colors.background,
  },
  splitEmptyPane: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  splitEmptyTitle: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    fontFamily: Fonts.display,
    textAlign: 'center',
  },
  splitEmptySubtitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
    maxWidth: 320,
    lineHeight: 20,
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 8,
    paddingBottom: 10,
    paddingHorizontal: 12,
  },
  navItem: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  navPill: {
    paddingHorizontal: 16,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  navPillSelected: {
    backgroundColor: Colors.secondaryContainer,
  },
  navIcon: {
    fontSize: 18,
  },
  navLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  navLabelSelected: {
    color: Colors.secondary,
  },
});
