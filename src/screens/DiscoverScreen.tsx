import React, {useState} from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {type CategoryItem, type DiscoverHost} from '../api/client';
import {Colors, Fonts, Radii} from '../theme/colors';
import {useResponsive} from '../theme/responsive';

interface DiscoverScreenProps {
  nickname: string;
  role: 'USER' | 'LISTENER' | 'ADMIN';
  coinBalance: number;
  sandboxMode: boolean;
  categories: CategoryItem[];
  hosts: DiscoverHost[];
  isRefreshing: boolean;
  selectedTopic: string;
  selectedLanguage: string;
  onSelectTopic: (slug: string) => void;
  onSelectLanguage: (language: string) => void;
  onRefresh: () => void;
  onOpenRecharge: () => void;
  onOpenHostPortal: () => void;
  onOpenChat: (host: DiscoverHost) => void;
  onCallHost: (host: DiscoverHost) => void;
}

const SLUG_EMOJI: Record<string, string> = {
  all: '✨',
  'casual-chat': '💬',
  'late-night-talks': '🌙',
  'music-movies': '🎵',
  'gaming-hobbies': '🎮',
  'life-friendships': '🤝',
  'career-college': '💼',
};

const FALLBACK_TOPICS = [
  {slug: 'casual-chat', label: 'Casual Chit-Chat'},
  {slug: 'late-night-talks', label: 'Late Night Talks'},
  {slug: 'music-movies', label: 'Music & Movies'},
  {slug: 'gaming-hobbies', label: 'Gaming & Hobbies'},
  {slug: 'life-friendships', label: 'Life & Friendships'},
  {slug: 'career-college', label: 'Career & College'},
];

const LANGUAGES = [
  'All',
  'Hindi',
  'English',
  'Marathi',
  'Tamil',
  'Telugu',
  'Bengali',
];

const WAVE_BARS = [
  6, 14, 10, 18, 12, 8, 16, 20, 11, 15, 9, 17, 12, 18, 10, 7,
];

export function DiscoverScreen({
  nickname,
  role,
  coinBalance,
  sandboxMode,
  categories,
  hosts,
  isRefreshing,
  selectedTopic,
  selectedLanguage,
  onSelectTopic,
  onSelectLanguage,
  onRefresh,
  onOpenRecharge,
  onOpenHostPortal,
  onOpenChat,
  onCallHost,
}: DiscoverScreenProps): React.JSX.Element {
  const responsive = useResponsive();
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);

  const topicItems = [
    {slug: 'all', label: 'All Topics', emoji: '✨'},
    ...(categories.length > 0
      ? categories.map(cat => ({
          slug: cat.slug,
          label: cat.name,
          emoji: SLUG_EMOJI[cat.slug] ?? '🎙️',
        }))
      : FALLBACK_TOPICS.map(t => ({
          slug: t.slug,
          label: t.label,
          emoji: SLUG_EMOJI[t.slug] ?? '🎙️',
        }))),
  ];

  const availableHosts = hosts.filter(h => h.isOnline && !h.isOnCall);
  const quickConnectCandidate = availableHosts[0];

  const getInitials = (name: string) =>
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part[0]?.toUpperCase() ?? '')
      .join('') || 'LC';

  const cardRows: DiscoverHost[][] = [];
  for (let i = 0; i < hosts.length; i += responsive.gridColumns) {
    cardRows.push(hosts.slice(i, i + responsive.gridColumns));
  }

  const renderHostCard = (host: DiscoverHost) => {
    const isAvailable = host.isOnline && !host.isOnCall;
    const isPlaying = playingVoiceId === host.userId;
    return (
      <View
        key={host.userId}
        testID={`companion_card_${host.userId}`}
        style={[styles.hostCard, {padding: responsive.cardPadding}]}>
        <View style={styles.hostTopRow}>
          {/* Avatar + Status Pill */}
          <View style={styles.hostAvatarCol}>
            <View
              style={[
                styles.hostAvatarRing,
                responsive.isSmallPhone && styles.hostAvatarRingCompact,
              ]}>
              <Text style={styles.hostAvatarInitials}>
                {getInitials(host.nickname)}
              </Text>
            </View>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: host.isOnCall
                    ? Colors.busy
                    : host.isOnline
                      ? Colors.online
                      : Colors.offline,
                },
              ]}>
              <Text style={styles.statusBadgeText}>
                {host.isOnCall
                  ? 'ON CALL'
                  : host.isOnline
                    ? 'ONLINE'
                    : 'OFFLINE'}
              </Text>
            </View>
          </View>

          {/* Bio & Meta */}
          <View style={styles.hostInfoCol}>
            <View style={styles.hostNameRow}>
              <View style={styles.nameWithVerified}>
                <Text style={styles.hostName} numberOfLines={1}>
                  {host.nickname}
                </Text>
                <Text style={styles.verifiedBadge}>✓</Text>
              </View>
              <View style={styles.ratingPill}>
                <Text style={styles.ratingText}>
                  ★ {Number(host.ratingAvg || 4.8).toFixed(1)}
                </Text>
              </View>
            </View>

            <View style={styles.miniLanguagesRow}>
              {(host.languages ?? []).slice(0, 3).map(lang => (
                <View key={lang} style={styles.miniLanguageChip}>
                  <Text style={styles.miniLanguageText}>{lang}</Text>
                </View>
              ))}
            </View>

            <Text style={styles.hostBio} numberOfLines={2}>
              {host.bio ||
                'Friendly verified listener ready for genuine late-night talks.'}
            </Text>
          </View>
        </View>

        {/* Voice Intro Preview Bar */}
        <TouchableOpacity
          style={[styles.voiceBar, isPlaying && styles.voiceBarPlaying]}
          activeOpacity={0.8}
          onPress={() => setPlayingVoiceId(isPlaying ? null : host.userId)}>
          <View
            style={[styles.playCircle, isPlaying && styles.playCircleActive]}>
            <Text style={[styles.playIcon, isPlaying && styles.playIconActive]}>
              {isPlaying ? '■' : '▶'}
            </Text>
          </View>
          <View style={styles.waveformRow}>
            {WAVE_BARS.map((height, i) => (
              <View
                key={i}
                style={[
                  styles.waveBar,
                  {
                    height,
                    backgroundColor: isPlaying
                      ? Colors.secondary
                      : 'rgba(196, 181, 253, 0.38)',
                  },
                ]}
              />
            ))}
          </View>
          <Text
            style={[
              styles.voiceDuration,
              isPlaying && styles.voiceDurationPlaying,
            ]}>
            {isPlaying ? 'Playing' : '0:08'}
          </Text>
        </TouchableOpacity>

        {/* Card Footer: Rate + Chat + Hot Pink Call Now (wraps gracefully on tight cards) */}
        <View style={styles.hostFooter}>
          <View style={styles.rateWrap}>
            <Text style={styles.rateText} numberOfLines={1}>
              🪙 {host.pricePerMinuteCoins} coins/min
            </Text>
            <Text style={styles.rateSubtext} numberOfLines={1}>
              Verified 1-on-1 audio
            </Text>
          </View>
          <View style={styles.footerActions}>
            <TouchableOpacity
              testID={`chat_button_${host.userId}`}
              style={styles.chatPillBtn}
              onPress={() => onOpenChat(host)}>
              <Text style={styles.chatPillText}>💬 Chat</Text>
            </TouchableOpacity>
            <TouchableOpacity
              testID={`call_button_${host.userId}`}
              style={[
                styles.callPillBtn,
                !isAvailable && styles.callPillDisabled,
              ]}
              disabled={!isAvailable}
              onPress={() => onCallHost(host)}>
              <Text
                style={[
                  styles.callPillText,
                  !isAvailable && styles.callPillTextDisabled,
                ]}>
                {isAvailable ? '📞 Call Now' : 'Busy'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.root}>
      {/* Subtle Ambient Top Glow */}
      <View style={styles.topGlowPink} pointerEvents="none" />
      <View style={styles.topGlowCyan} pointerEvents="none" />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: responsive.horizontalPadding,
            gap: responsive.sectionGap,
          },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={Colors.secondary}
          />
        }>
        <View
          style={[
            styles.centeredContainer,
            {
              maxWidth: responsive.contentMaxWidth,
              gap: responsive.sectionGap,
            },
          ]}>
          {/* Top Greeting Bar */}
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              <View style={styles.userAvatarRing}>
                <Text style={styles.userAvatarText}>
                  {getInitials(nickname)}
                </Text>
              </View>
              <View style={styles.headerBrandWrap}>
                <Text style={styles.brandTitle} numberOfLines={1}>
                  LetsConnect
                </Text>
                <TouchableOpacity
                  testID="open_host_portal_pill"
                  activeOpacity={0.8}
                  onPress={onOpenHostPortal}
                  style={[
                    styles.roleBadge,
                    role === 'LISTENER' && styles.roleBadgeHost,
                  ]}>
                  <Text
                    style={[
                      styles.roleBadgeText,
                      role === 'LISTENER' && styles.roleBadgeHostText,
                    ]}
                    numberOfLines={1}>
                    {role === 'LISTENER'
                      ? '● Host Portal · Active'
                      : '🎙️ Become a Host →'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Warm Amber Coin Pill */}
            <TouchableOpacity
              testID="wallet_balance_pill"
              style={styles.coinPill}
              activeOpacity={0.85}
              onPress={onOpenRecharge}>
              <Text style={styles.coinEmoji}>🪙</Text>
              <Text style={styles.coinAmount}>{coinBalance}</Text>
              <View style={styles.coinAddCircle}>
                <Text style={styles.coinAddPlus}>+</Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Spotlight Instant-Connect Hero Card */}
          <View style={[styles.heroCard, {padding: responsive.cardPadding}]}>
            <View style={styles.heroTopRow}>
              <View style={styles.heroStatusPill}>
                <View style={styles.onlineDotSmall} />
                <Text style={styles.heroStatusText} numberOfLines={1}>
                  {availableHosts.length} Companions Ready Now
                </Text>
              </View>
              {sandboxMode ? (
                <View style={styles.heroStatusPill}>
                  <Text style={styles.heroStatusText}>🧪 Sandbox MVP</Text>
                </View>
              ) : null}
            </View>

            <View
              style={[
                styles.heroBottomRow,
                responsive.isSmallPhone && styles.heroBottomRowStacked,
              ]}>
              <View style={styles.heroCopy}>
                <Text style={styles.heroTitle}>Talk 1-on-1 Instantly</Text>
                <Text style={styles.heroSubtitle}>
                  Private audio calls · No cameras · Verified friends
                </Text>
              </View>
              <TouchableOpacity
                testID="instant_connect_button"
                style={[
                  styles.heroConnectBtn,
                  !quickConnectCandidate && styles.disabledOpacity,
                ]}
                disabled={!quickConnectCandidate}
                onPress={() =>
                  quickConnectCandidate && onCallHost(quickConnectCandidate)
                }>
                <Text style={styles.heroConnectText}>⚡ Connect</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Topics Section */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle} numberOfLines={1}>
              Explore by Topic
            </Text>
            {(selectedTopic !== 'all' || selectedLanguage !== 'All') && (
              <TouchableOpacity
                hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
                onPress={() => {
                  onSelectTopic('all');
                  onSelectLanguage('All');
                }}>
                <Text style={styles.resetLink}>Reset</Text>
              </TouchableOpacity>
            )}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalRow}>
            {topicItems.map(topic => {
              const selected = selectedTopic === topic.slug;
              return (
                <TouchableOpacity
                  key={topic.slug}
                  testID={`topic_chip_${topic.slug}`}
                  style={[
                    styles.topicPill,
                    selected && styles.topicPillSelected,
                  ]}
                  onPress={() => onSelectTopic(topic.slug)}>
                  <Text style={styles.topicEmoji}>{topic.emoji}</Text>
                  <Text
                    style={[
                      styles.topicLabel,
                      selected && styles.topicLabelSelected,
                    ]}>
                    {topic.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Languages Strip */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalRow}>
            {LANGUAGES.map(lang => {
              const selected = selectedLanguage === lang;
              return (
                <TouchableOpacity
                  key={lang}
                  testID={`language_chip_${lang.toLowerCase()}`}
                  style={[
                    styles.languagePill,
                    selected && styles.languagePillSelected,
                  ]}
                  onPress={() => onSelectLanguage(lang)}>
                  <Text
                    style={[
                      styles.languageText,
                      selected && styles.languageTextSelected,
                    ]}>
                    {lang}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Online Companions Header */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle} numberOfLines={1}>
              Online Companions
            </Text>
            <View style={styles.onlineCountBadge}>
              <View style={styles.onlineDotSmall} />
              <Text style={styles.onlineCountText}>
                {hosts.filter(h => h.isOnline).length} Online
              </Text>
            </View>
          </View>

          {/* Companion Cards (1-col phone / 2-col tablet / 3-col wide tablet) */}
          {hosts.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyEmoji}>🎧</Text>
              <Text style={styles.emptyTitle}>
                No companions match these filters
              </Text>
              <Text style={styles.emptySubtitle}>
                Try switching back to All Topics or All Languages, or pull down
                to refresh.
              </Text>
            </View>
          ) : responsive.gridColumns === 1 ? (
            hosts.map(renderHostCard)
          ) : (
            cardRows.map((row, rowIdx) => (
              <View key={rowIdx} style={styles.gridRow}>
                {row.map(host => (
                  <View key={host.userId} style={styles.gridCell}>
                    {renderHostCard(host)}
                  </View>
                ))}
                {Array.from({
                  length: responsive.gridColumns - row.length,
                }).map((_, emptyIdx) => (
                  <View key={`empty_${emptyIdx}`} style={styles.gridCell} />
                ))}
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topGlowPink: {
    position: 'absolute',
    top: -80,
    left: -50,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: Colors.primary,
    opacity: 0.16,
  },
  topGlowCyan: {
    position: 'absolute',
    top: 40,
    right: -70,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: Colors.secondary,
    opacity: 0.1,
  },
  scrollContent: {
    paddingTop: 14,
    paddingBottom: 28,
    alignItems: 'center',
  },
  centeredContainer: {
    width: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerBrandWrap: {
    flex: 1,
  },
  userAvatarRing: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surfaceLight,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatarText: {
    color: Colors.textPrimary,
    fontWeight: '800',
    fontSize: 15,
    fontFamily: Fonts.display,
  },
  brandTitle: {
    color: Colors.textPrimary,
    fontSize: 19,
    fontWeight: '800',
    fontFamily: Fonts.display,
  },
  roleBadge: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    marginTop: 2,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.pill,
    backgroundColor: Colors.secondaryContainer,
  },
  roleBadgeHost: {
    backgroundColor: Colors.onlineContainer,
  },
  roleBadgeText: {
    color: Colors.onSecondaryContainer,
    fontSize: 11,
    fontWeight: '600',
  },
  roleBadgeHostText: {
    color: Colors.onOnlineContainer,
  },
  coinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.accent,
    borderWidth: 1.2,
    borderRadius: Radii.pill,
    paddingLeft: 10,
    paddingRight: 6,
    paddingVertical: 6,
    gap: 6,
  },
  coinEmoji: {
    fontSize: 14,
  },
  coinAmount: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    fontFamily: Fonts.mono,
  },
  coinAddCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coinAddPlus: {
    color: Colors.onAccent,
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 17,
  },
  heroCard: {
    backgroundColor: Colors.primary,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.65)',
    gap: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  heroStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(13, 8, 26, 0.55)',
    borderRadius: Radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 6,
    maxWidth: '100%',
  },
  onlineDotSmall: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.online,
  },
  heroStatusText: {
    color: Colors.onPrimary,
    fontSize: 11,
    fontWeight: '600',
    flexShrink: 1,
  },
  heroBottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroBottomRowStacked: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  heroCopy: {
    flex: 1,
  },
  heroTitle: {
    color: Colors.onPrimary,
    fontSize: 20,
    fontWeight: '800',
    fontFamily: Fonts.display,
  },
  heroSubtitle: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 12,
    marginTop: 3,
    lineHeight: 18,
  },
  heroConnectBtn: {
    backgroundColor: Colors.surfaceLowest,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: 'rgba(0, 212, 255, 0.5)',
    paddingHorizontal: 16,
    paddingVertical: 11,
    minHeight: 44,
    justifyContent: 'center',
  },
  heroConnectText: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  disabledOpacity: {
    opacity: 0.5,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
    gap: 8,
  },
  sectionTitle: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    fontFamily: Fonts.display,
  },
  resetLink: {
    color: Colors.secondary,
    fontSize: 13,
    fontWeight: '600',
  },
  horizontalRow: {
    gap: 8,
    paddingVertical: 2,
  },
  topicPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceLight,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 6,
  },
  topicPillSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  topicEmoji: {
    fontSize: 14,
  },
  topicLabel: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  topicLabelSelected: {
    color: Colors.onPrimary,
  },
  languagePill: {
    backgroundColor: Colors.surfaceLight,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  languagePillSelected: {
    backgroundColor: Colors.secondaryContainer,
    borderColor: Colors.secondary,
  },
  languageText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  languageTextSelected: {
    color: Colors.onSecondaryContainer,
  },
  onlineCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.onlineContainer,
    borderRadius: Radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    gap: 6,
  },
  onlineCountText: {
    color: Colors.onOnlineContainer,
    fontSize: 11,
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: Radii.xl,
    padding: 28,
    alignItems: 'center',
  },
  emptyEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  emptyTitle: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptySubtitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'stretch',
  },
  gridCell: {
    flex: 1,
  },
  hostCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: Radii.xl,
    gap: 14,
    justifyContent: 'space-between',
  },
  hostTopRow: {
    flexDirection: 'row',
    gap: 12,
  },
  hostAvatarCol: {
    width: 70,
    alignItems: 'center',
  },
  hostAvatarRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Colors.surfaceLight,
    borderWidth: 2.5,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hostAvatarRingCompact: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  hostAvatarInitials: {
    color: Colors.textPrimary,
    fontSize: 20,
    fontWeight: '800',
    fontFamily: Fonts.display,
  },
  statusBadge: {
    marginTop: -10,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radii.pill,
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  statusBadgeText: {
    color: Colors.onPrimary,
    fontSize: 9,
    fontWeight: '800',
  },
  hostInfoCol: {
    flex: 1,
    gap: 6,
  },
  hostNameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  nameWithVerified: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 4,
  },
  hostName: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Fonts.display,
    flexShrink: 1,
  },
  verifiedBadge: {
    color: Colors.secondary,
    fontSize: 14,
    fontWeight: '800',
  },
  ratingPill: {
    backgroundColor: Colors.accentContainer,
    borderRadius: Radii.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  ratingText: {
    color: Colors.onAccentContainer,
    fontSize: 11,
    fontWeight: '700',
    fontFamily: Fonts.mono,
  },
  miniLanguagesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  miniLanguageChip: {
    backgroundColor: Colors.secondaryContainer,
    borderRadius: Radii.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  miniLanguageText: {
    color: Colors.onSecondaryContainer,
    fontSize: 11,
    fontWeight: '600',
  },
  hostBio: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  voiceBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceLight,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  voiceBarPlaying: {
    backgroundColor: Colors.secondaryContainer,
    borderColor: Colors.secondary,
  },
  playCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playCircleActive: {
    backgroundColor: Colors.secondary,
  },
  playIcon: {
    color: Colors.secondary,
    fontSize: 12,
    fontWeight: '800',
  },
  playIconActive: {
    color: Colors.onSecondary,
  },
  waveformRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 22,
  },
  waveBar: {
    width: 3,
    borderRadius: 2,
  },
  voiceDuration: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontFamily: Fonts.mono,
  },
  voiceDurationPlaying: {
    color: Colors.secondary,
    fontWeight: '700',
  },
  hostFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  rateWrap: {
    flexShrink: 1,
  },
  rateText: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    fontFamily: Fonts.mono,
  },
  rateSubtext: {
    color: Colors.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  footerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  chatPillBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceLight,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatPillText: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  callPillBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: Radii.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  callPillDisabled: {
    backgroundColor: Colors.surfaceLight,
  },
  callPillText: {
    color: Colors.onPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  callPillTextDisabled: {
    color: Colors.textMuted,
  },
});
