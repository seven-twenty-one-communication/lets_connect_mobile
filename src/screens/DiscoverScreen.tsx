import React, {useEffect, useState} from 'react';
import {
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {avatarSourceFor} from '../assets/avatars';
import {IS_PROD} from '../config/env';
import {useApp} from '../state/AppContext';
import {MidnightColors, Radii} from '../theme/colors';
import {useResponsive} from '../theme/responsive';
import {DiscoverHost, initialsFor} from '../types';

const LANGUAGES = ['All', 'Hindi', 'English', 'Marathi', 'Tamil', 'Telugu', 'Bengali'];
const WAVE_BARS = [10, 18, 14, 24, 16, 22, 12, 20, 15, 24, 14, 18];

export const DiscoverScreen: React.FC = () => {
  const {
    me,
    wallet,
    categories,
    hosts,
    selectedTopic,
    selectedLanguage,
    applyFilters,
    refreshWorkspace,
    setActiveTab,
    setShowHostPortal,
    openChat,
    startCall,
    runtimeConfig,
  } = useApp();
  const r = useResponsive();

  const [refreshing, setRefreshing] = useState(false);
  const [playingHostId, setPlayingHostId] = useState<string | null>(null);
  const [waveTick, setWaveTick] = useState(0);

  useEffect(() => {
    if (!playingHostId) {
      return;
    }
    const id = setInterval(() => setWaveTick(t => t + 1), 220);
    const stop = setTimeout(() => setPlayingHostId(null), 8000);
    return () => {
      clearInterval(id);
      clearTimeout(stop);
    };
  }, [playingHostId]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshWorkspace();
    } finally {
      setRefreshing(false);
    }
  };

  const onlineHosts = hosts.filter(h => h.isOnline && !h.isOnCall);
  const firstAvailable = onlineHosts[0];

  const handleInstantConnect = () => {
    if (firstAvailable) {
      startCall(firstAvailable);
    }
  };

  const handleChat = async (host: DiscoverHost) => {
    await openChat(host);
    setActiveTab('chats');
  };

  const isHostApproved = me?.kycStatus === 'VERIFIED';

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.content,
        {padding: r.padding},
        r.contentMaxWidth ? {maxWidth: r.contentMaxWidth, alignSelf: 'center', width: '100%'} : null,
      ]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={MidnightColors.secondary}
        />
      }>
      {/* Top Header */}
      <View style={styles.headerRow}>
        <View style={styles.brandRow}>
          <View style={styles.avatarRing}>
            <Text style={styles.avatarText}>{initialsFor(me?.nickname)}</Text>
          </View>
          <View>
            <Text style={styles.appTitle}>LetsConnect</Text>
            <Text style={styles.greetingSub}>Hi, {me?.nickname || 'Guest'}</Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <Pressable
            testID="open_host_portal_pill"
            onPress={() => setShowHostPortal(true)}
            style={[styles.hostPill, isHostApproved && styles.hostPillApproved]}>
            <Text style={[styles.hostPillText, isHostApproved && styles.hostPillApprovedText]}>
              {isHostApproved ? '● Host Portal · Active' : 'Become a Host →'}
            </Text>
          </Pressable>

          <Pressable
            testID="wallet_balance_pill"
            onPress={() => setActiveTab('me')}
            style={styles.coinPill}>
            <MaterialIcons name="monetization-on" size={16} color={MidnightColors.accent} />
            <Text style={styles.coinPillText}>{wallet.coinBalance}</Text>
          </Pressable>
        </View>
      </View>

      {/* Instant-Connect Hero Card */}
      <LinearGradient
        colors={[MidnightColors.primary, MidnightColors.primaryContainer]}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={[styles.heroCard, {padding: r.cardPadding}]}>
        <View style={styles.heroTopRow}>
          <View style={styles.onlineBadge}>
            <Text style={styles.onlineBadgeText}>{onlineHosts.length} Online Now</Text>
          </View>
          {!IS_PROD && runtimeConfig.sandboxMode ? (
            <View style={styles.sandboxBadge}>
              <Text style={styles.sandboxBadgeText}>DEV/QA SANDBOX</Text>
            </View>
          ) : null}
        </View>

        <Text style={styles.heroTitle}>Talk to someone right now</Text>
        <Text style={styles.heroSubtitle}>
          Skip the scrolling — connect instantly to an available verified listener.
        </Text>

        <Pressable
          testID="instant_connect_button"
          disabled={!firstAvailable}
          onPress={handleInstantConnect}
          style={[styles.instantBtn, !firstAvailable && {opacity: 0.6}]}>
          <MaterialIcons name="bolt" size={18} color={MidnightColors.secondary} />
          <Text style={styles.instantBtnText}>
            {firstAvailable ? `Connect with ${firstAvailable.nickname}` : 'No Listeners Online'}
          </Text>
        </Pressable>
      </LinearGradient>

      {/* Topic Filter Strip */}
      <View style={styles.filterHeader}>
        <Text style={styles.sectionLabel}>Topics</Text>
        {(selectedTopic !== 'all' || selectedLanguage !== 'All') ? (
          <Pressable onPress={() => applyFilters('all', 'All')}>
            <Text style={styles.resetLink}>Reset</Text>
          </Pressable>
        ) : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        <Pressable
          testID="topic_chip_all"
          onPress={() => applyFilters('all', selectedLanguage)}
          style={[styles.chip, selectedTopic === 'all' && styles.chipTopicActive]}>
          <Text style={[styles.chipText, selectedTopic === 'all' && styles.chipTopicActiveText]}>
            All Topics
          </Text>
        </Pressable>
        {categories.map(cat => {
          const active = selectedTopic === cat.slug;
          return (
            <Pressable
              key={String(cat.id)}
              testID={`topic_chip_${cat.slug}`}
              onPress={() => applyFilters(cat.slug, selectedLanguage)}
              style={[styles.chip, active && styles.chipTopicActive]}>
              <Text style={[styles.chipText, active && styles.chipTopicActiveText]}>{cat.name}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Language Filter Strip */}
      <Text style={[styles.sectionLabel, {marginTop: 12}]}>Languages</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {LANGUAGES.map(lang => {
          const active = selectedLanguage === lang;
          return (
            <Pressable
              key={lang}
              testID={`language_chip_${lang}`}
              onPress={() => applyFilters(selectedTopic, lang)}
              style={[styles.chip, active && styles.chipLangActive]}>
              <Text style={[styles.chipText, active && styles.chipLangActiveText]}>{lang}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Companion Grid */}
      {hosts.length === 0 ? (
        <View style={styles.emptyCard}>
          <MaterialIcons name="explore" size={32} color={MidnightColors.textMuted} />
          <Text style={styles.emptyTitle}>No companions match these filters</Text>
          <Pressable onPress={() => applyFilters('all', 'All')} style={styles.resetBtn}>
            <Text style={styles.resetBtnText}>Reset Filters</Text>
          </Pressable>
        </View>
      ) : (
        <View style={[styles.grid, {gap: r.gap}]}>
          {hosts.map(host => {
            const isPlaying = playingHostId === host.userId;
            const statusLabel = !host.isOnline
              ? 'OFFLINE'
              : host.isOnCall
              ? 'ON CALL'
              : 'ONLINE';
            const statusColor = !host.isOnline
              ? MidnightColors.offline
              : host.isOnCall
              ? MidnightColors.busy
              : MidnightColors.online;
            const widthPct =
              r.gridColumns === 3 ? '31.8%' : r.gridColumns === 2 ? '48.5%' : '100%';

            return (
              <View
                key={host.userId}
                testID={`companion_card_${host.userId}`}
                style={[styles.card, {width: widthPct, padding: r.cardPadding}]}>
                <View style={styles.cardTop}>
                  <View style={styles.cardAvatarWrap}>
                    <View style={styles.cardAvatar}>
                      {avatarSourceFor(host.nickname, host.avatarUrl) ? (
                        <Image
                          source={avatarSourceFor(host.nickname, host.avatarUrl)!}
                          style={styles.cardAvatarImg}
                        />
                      ) : (
                        <Text style={styles.cardAvatarText}>{initialsFor(host.nickname)}</Text>
                      )}
                    </View>
                    <View style={[styles.statusPill, {borderColor: statusColor}]}>
                      <Text style={[styles.statusPillText, {color: statusColor}]}>
                        {statusLabel}
                      </Text>
                    </View>
                  </View>

                  <View style={{flex: 1, marginLeft: 12}}>
                    <View style={styles.nameRow}>
                      <Text style={styles.hostName} numberOfLines={1}>
                        {host.nickname}
                      </Text>
                      <MaterialIcons name="verified" size={16} color={MidnightColors.secondary} />
                    </View>

                    <View style={styles.ratingPill}>
                      <MaterialIcons name="star" size={12} color={MidnightColors.accent} />
                      <Text style={styles.ratingText}>
                        {(host.ratingAvg || 4.8).toFixed(1)}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.langRow}>
                  {host.languages.slice(0, 3).map(l => (
                    <View key={l} style={styles.langTag}>
                      <Text style={styles.langTagText}>{l}</Text>
                    </View>
                  ))}
                </View>

                <Text style={styles.bioText} numberOfLines={2}>
                  {host.bio}
                </Text>

                {/* Voice Preview Bar */}
                <Pressable
                  onPress={() => setPlayingHostId(isPlaying ? null : host.userId)}
                  style={styles.voiceBar}>
                  <MaterialIcons
                    name={isPlaying ? 'stop' : 'play-arrow'}
                    size={20}
                    color={MidnightColors.secondary}
                  />
                  <View style={styles.waveRow}>
                    {WAVE_BARS.map((h, i) => {
                      const barH = isPlaying ? ((h + ((waveTick + i) % 3) * 4) % 24) + 6 : h;
                      return (
                        <View
                          key={i}
                          style={[
                            styles.waveBar,
                            {
                              height: barH,
                              backgroundColor: isPlaying
                                ? MidnightColors.secondary
                                : MidnightColors.offline,
                            },
                          ]}
                        />
                      );
                    })}
                  </View>
                  <Text style={styles.voiceDuration}>{isPlaying ? 'Playing' : '0:08'}</Text>
                </Pressable>

                <View style={styles.cardFooter}>
                  <Text style={styles.rateText}>{host.pricePerMinuteCoins} coins/min</Text>
                  <View style={styles.ctaRow}>
                    <Pressable
                      testID={`chat_button_${host.userId}`}
                      onPress={() => handleChat(host)}
                      style={styles.chatBtn}>
                      <MaterialIcons name="chat-bubble" size={15} color={MidnightColors.textPrimary} />
                      <Text style={styles.chatBtnText}>Chat</Text>
                    </Pressable>
                    <Pressable
                      testID={`call_button_${host.userId}`}
                      disabled={!host.isOnline || host.isOnCall}
                      onPress={() => startCall(host)}
                      style={[
                        styles.callBtn,
                        (!host.isOnline || host.isOnCall) && {backgroundColor: MidnightColors.surfaceLight},
                      ]}>
                      <MaterialIcons name="call" size={15} color={MidnightColors.onPrimary} />
                      <Text style={styles.callBtnText}>
                        {host.isOnCall ? 'Busy' : 'Call Now'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: MidnightColors.background},
  content: {paddingBottom: 36},
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  brandRow: {flexDirection: 'row', alignItems: 'center', gap: 10},
  avatarRing: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: MidnightColors.surfaceLight,
    borderWidth: 2,
    borderColor: MidnightColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {color: MidnightColors.textPrimary, fontWeight: '700', fontSize: 14},
  appTitle: {color: MidnightColors.textPrimary, fontWeight: '800', fontSize: 17},
  greetingSub: {color: MidnightColors.textSecondary, fontSize: 12},
  headerRight: {flexDirection: 'row', alignItems: 'center', gap: 8},
  hostPill: {
    backgroundColor: MidnightColors.surface,
    borderWidth: 1,
    borderColor: MidnightColors.border,
    borderRadius: Radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  hostPillApproved: {
    backgroundColor: MidnightColors.onlineContainer,
    borderColor: MidnightColors.online,
  },
  hostPillText: {color: MidnightColors.secondary, fontSize: 11, fontWeight: '700'},
  hostPillApprovedText: {color: MidnightColors.onOnlineContainer},
  coinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: MidnightColors.surface,
    borderWidth: 1,
    borderColor: MidnightColors.accent,
    borderRadius: Radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  coinPillText: {
    color: MidnightColors.accent,
    fontFamily: 'monospace',
    fontWeight: '700',
    fontSize: 13,
  },
  heroCard: {
    borderRadius: Radii.xl,
    marginBottom: 18,
  },
  heroTopRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10},
  onlineBadge: {
    backgroundColor: MidnightColors.onlineContainer,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  onlineBadgeText: {color: MidnightColors.onOnlineContainer, fontSize: 11, fontWeight: '700'},
  sandboxBadge: {
    backgroundColor: MidnightColors.surfaceLowest,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  sandboxBadgeText: {color: MidnightColors.secondary, fontSize: 10, fontWeight: '700'},
  heroTitle: {color: MidnightColors.onPrimary, fontSize: 21, fontWeight: '800'},
  heroSubtitle: {color: 'rgba(255,255,255,0.88)', fontSize: 13, marginTop: 4, marginBottom: 14},
  instantBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: MidnightColors.surfaceLowest,
    borderRadius: Radii.pill,
    minHeight: 46,
    paddingHorizontal: 16,
  },
  instantBtnText: {color: MidnightColors.textPrimary, fontWeight: '700', fontSize: 14},
  filterHeader: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  sectionLabel: {color: MidnightColors.textSecondary, fontSize: 12, fontWeight: '700', marginBottom: 8},
  resetLink: {color: MidnightColors.secondary, fontSize: 12, fontWeight: '700'},
  chipRow: {gap: 8, paddingBottom: 4},
  chip: {
    backgroundColor: MidnightColors.surface,
    borderWidth: 1,
    borderColor: MidnightColors.border,
    borderRadius: Radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipTopicActive: {backgroundColor: MidnightColors.primary, borderColor: MidnightColors.primary},
  chipTopicActiveText: {color: MidnightColors.onPrimary},
  chipLangActive: {
    backgroundColor: MidnightColors.secondaryContainer,
    borderColor: MidnightColors.secondary,
  },
  chipLangActiveText: {color: MidnightColors.onSecondaryContainer},
  chipText: {color: MidnightColors.textSecondary, fontSize: 12, fontWeight: '600'},
  emptyCard: {
    marginTop: 20,
    backgroundColor: MidnightColors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: MidnightColors.border,
    padding: 28,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {color: MidnightColors.textPrimary, fontSize: 15, fontWeight: '700'},
  resetBtn: {
    backgroundColor: MidnightColors.primary,
    borderRadius: Radii.pill,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  resetBtnText: {color: MidnightColors.onPrimary, fontWeight: '700', fontSize: 13},
  grid: {flexDirection: 'row', flexWrap: 'wrap', marginTop: 14},
  card: {
    backgroundColor: MidnightColors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: MidnightColors.border,
  },
  cardTop: {flexDirection: 'row', alignItems: 'center'},
  cardAvatarWrap: {alignItems: 'center'},
  cardAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: MidnightColors.surfaceLight,
    borderWidth: 2,
    borderColor: MidnightColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  cardAvatarImg: {width: 52, height: 52},
  cardAvatarText: {color: MidnightColors.textPrimary, fontSize: 16, fontWeight: '700'},
  statusPill: {
    marginTop: -8,
    backgroundColor: MidnightColors.background,
    borderWidth: 1,
    borderRadius: Radii.pill,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  statusPillText: {fontSize: 9, fontWeight: '800'},
  nameRow: {flexDirection: 'row', alignItems: 'center', gap: 5},
  hostName: {color: MidnightColors.textPrimary, fontSize: 16, fontWeight: '700', flexShrink: 1},
  ratingPill: {
    alignSelf: 'flex-start',
    marginTop: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: MidnightColors.accentContainer,
    borderRadius: Radii.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  ratingText: {
    color: MidnightColors.onAccentContainer,
    fontFamily: 'monospace',
    fontSize: 11,
    fontWeight: '700',
  },
  langRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10},
  langTag: {
    backgroundColor: MidnightColors.surfaceLight,
    borderRadius: Radii.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  langTagText: {color: MidnightColors.textSecondary, fontSize: 11, fontWeight: '600'},
  bioText: {color: MidnightColors.textSecondary, fontSize: 13, marginTop: 8, lineHeight: 18},
  voiceBar: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: MidnightColors.surfaceLight,
    borderRadius: Radii.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  waveRow: {flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4, height: 24},
  waveBar: {width: 3, borderRadius: 2},
  voiceDuration: {
    color: MidnightColors.textMuted,
    fontFamily: 'monospace',
    fontSize: 11,
    fontWeight: '600',
  },
  cardFooter: {
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  rateText: {
    color: MidnightColors.accent,
    fontFamily: 'monospace',
    fontWeight: '700',
    fontSize: 12,
  },
  ctaRow: {flexDirection: 'row', gap: 8},
  chatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: MidnightColors.surfaceLight,
    borderRadius: Radii.pill,
    paddingHorizontal: 12,
    minHeight: 40,
  },
  chatBtnText: {color: MidnightColors.textPrimary, fontSize: 12, fontWeight: '600'},
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: MidnightColors.primary,
    borderRadius: Radii.pill,
    paddingHorizontal: 14,
    minHeight: 40,
  },
  callBtnText: {color: MidnightColors.onPrimary, fontSize: 12, fontWeight: '700'},
});
