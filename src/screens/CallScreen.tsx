import React, {useEffect, useRef, useState} from 'react';
import {
  Alert,
  Animated,
  Easing,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  getCallStatus,
  type CallToken,
  type DiscoverHost,
  type GiftItem,
} from '../api/client';
import {agoraAudioService} from '../services/agoraService';
import {Colors, Fonts, Radii} from '../theme/colors';
import {useResponsive} from '../theme/responsive';

interface CallScreenProps {
  host: DiscoverHost;
  callToken: CallToken;
  coinBalance: number;
  sandboxVoice: boolean;
  autoAcceptCalls: boolean;
  gifts: GiftItem[];
  onSandboxConnect: (callId: string) => Promise<boolean>;
  onBalanceSync: (balance: number) => void;
  onSendGift: (gift: GiftItem) => Promise<void>;
  onEndCall: () => Promise<void>;
  onReportAndBlock: () => Promise<void>;
}

const FALLBACK_GIFTS: GiftItem[] = [
  {id: 1, name: 'Rose', emoji: '🌹', coinPrice: 10},
  {id: 2, name: 'Coffee', emoji: '☕', coinPrice: 25},
  {id: 3, name: 'Heart', emoji: '❤️', coinPrice: 50},
  {id: 4, name: 'Star', emoji: '⭐', coinPrice: 100},
];

export function CallScreen({
  host,
  callToken,
  coinBalance,
  sandboxVoice,
  autoAcceptCalls,
  gifts,
  onSandboxConnect,
  onBalanceSync,
  onSendGift,
  onEndCall,
  onReportAndBlock,
}: CallScreenProps): React.JSX.Element {
  const responsive = useResponsive();
  const [callState, setCallState] = useState<'RINGING' | 'CONNECTED'>('RINGING');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(true);
  const [isSandboxAudio, setIsSandboxAudio] = useState(sandboxVoice);
  const [giftBanner, setGiftBanner] = useState<string | null>(null);
  const [sendingGiftId, setSendingGiftId] = useState<number | null>(null);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const isEndingRef = useRef(false);
  const giftTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const safeEndCall = () => {
    if (isEndingRef.current) {
      return;
    }
    isEndingRef.current = true;
    onEndCall();
  };

  useEffect(() => {
    return () => {
      if (giftTimerRef.current) {
        clearTimeout(giftTimerRef.current);
      }
    };
  }, []);

  // Join Agora (or Sandbox Dummy Agora) channel on mount
  useEffect(() => {
    let active = true;
    agoraAudioService
      .joinChannel(
        callToken.agoraAppId,
        callToken.agoraToken,
        callToken.channelName,
      )
      .then(state => {
        if (active) {
          setIsSandboxAudio(state.isSandbox);
        }
      });

    return () => {
      active = false;
      agoraAudioService.leaveChannel();
    };
  }, [callToken.agoraAppId, callToken.agoraToken, callToken.channelName]);

  // Auto-connect ringing call in MVP Sandbox mode so real per-minute billing activates
  useEffect(() => {
    if (!sandboxVoice || !autoAcceptCalls || callState !== 'RINGING') {
      return;
    }
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const connected = await onSandboxConnect(callToken.callSessionId);
        if (active && connected && !isEndingRef.current) {
          setCallState('CONNECTED');
        }
      } catch {
        // Error handled by parent
      }
    }, 1500);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [
    sandboxVoice,
    autoAcceptCalls,
    callState,
    callToken.callSessionId,
    onSandboxConnect,
  ]);

  // Tick call duration timer once connected
  useEffect(() => {
    if (callState !== 'CONNECTED') {
      return;
    }
    const interval = setInterval(() => {
      setElapsedSeconds(s => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [callState]);

  // Sync live call state & coin balance from backend every 10 seconds
  useEffect(() => {
    const poller = setInterval(async () => {
      try {
        const snapshot = await getCallStatus(callToken.callSessionId);
        if (typeof snapshot.callerBalance === 'number') {
          onBalanceSync(snapshot.callerBalance);
        }
        if (snapshot.status === 'CONNECTED' && callState !== 'CONNECTED') {
          setCallState('CONNECTED');
        }
        if (
          snapshot.status === 'COMPLETED' ||
          snapshot.status === 'REJECTED' ||
          snapshot.status === 'MISSED' ||
          snapshot.status === 'FAILED'
        ) {
          if (snapshot.disconnectReason === 'BALANCE_EXHAUSTED') {
            Alert.alert(
              'Call Ended',
              'Your coin balance ran out. Recharge coins to call again.',
            );
          }
          if (!isEndingRef.current) {
            isEndingRef.current = true;
            onEndCall();
          }
        }
      } catch {
        // Ignore transient poll errors
      }
    }, 10000);
    return () => clearInterval(poller);
  }, [callToken.callSessionId, callState, onBalanceSync, onEndCall]);

  // Ambient pulse animation
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.16,
          duration: 1300,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1.0,
          duration: 1300,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  const formatTimer = (total: number) => {
    const mins = Math.floor(total / 60)
      .toString()
      .padStart(2, '0');
    const secs = (total % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    agoraAudioService.setMuted(next);
  };

  const toggleSpeaker = () => {
    const next = !isSpeaker;
    setIsSpeaker(next);
    agoraAudioService.setSpeakerEnabled(next);
  };

  const handleGiftTap = async (gift: GiftItem) => {
    if (callState !== 'CONNECTED') {
      Alert.alert(
        'Hold On',
        'Wait until the call connects before sending a gift.',
      );
      return;
    }
    setSendingGiftId(gift.id);
    try {
      await onSendGift(gift);
      setGiftBanner(`Sent ${gift.emoji} ${gift.name} (-${gift.coinPrice} coins)`);
      if (giftTimerRef.current) {
        clearTimeout(giftTimerRef.current);
      }
      giftTimerRef.current = setTimeout(() => setGiftBanner(null), 2600);
    } finally {
      setSendingGiftId(null);
    }
  };

  const rate = Math.max(1, callToken.ratePerMinuteCoins);
  const minsRemaining = Math.floor(coinBalance / rate);
  const activeGifts = gifts.length > 0 ? gifts : FALLBACK_GIFTS;
  const initials =
    host.nickname
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(p => p[0]?.toUpperCase() ?? '')
      .join('') || 'LC';

  const confirmReportBlock = () => {
    Alert.alert(
      'Report & Block User?',
      'This will immediately hang up the call and prevent future contact.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Report & Hang Up',
          style: 'destructive',
          onPress: onReportAndBlock,
        },
      ],
    );
  };

  // Adaptive avatar pulse ring scaling across short landscape phones, small phones & tablets
  const pulseBoxSize = responsive.isShortHeight
    ? 136
    : responsive.isSmallPhone
      ? 160
      : responsive.isTablet
        ? 220
        : 200;
  const outerPulseSize = Math.round(pulseBoxSize * 0.92);
  const innerPulseSize = Math.round(pulseBoxSize * 0.73);
  const avatarSize = Math.round(pulseBoxSize * 0.57);
  const initialsFontSize = responsive.isShortHeight
    ? 24
    : responsive.isSmallPhone
      ? 28
      : 34;
  const endBtnSize = responsive.isShortHeight ? 64 : 72;
  const controlBtnSize = responsive.isShortHeight ? 52 : 58;

  const avatarStage = (
    <View style={styles.identityStage}>
      <View
        style={[
          styles.pulseContainer,
          {width: pulseBoxSize, height: pulseBoxSize},
        ]}>
        <Animated.View
          style={[
            styles.outerPulse,
            {
              width: outerPulseSize,
              height: outerPulseSize,
              borderRadius: outerPulseSize / 2,
              transform: [{scale: pulseAnim}],
            },
          ]}
        />
        <View
          style={[
            styles.innerPulse,
            {
              width: innerPulseSize,
              height: innerPulseSize,
              borderRadius: innerPulseSize / 2,
            },
          ]}
        />
        <View
          style={[
            styles.avatarCircle,
            {
              width: avatarSize,
              height: avatarSize,
              borderRadius: avatarSize / 2,
            },
          ]}>
          <Text style={[styles.avatarInitials, {fontSize: initialsFontSize}]}>
            {initials}
          </Text>
        </View>
      </View>

      <Text
        style={[
          styles.callerName,
          responsive.isShortHeight && styles.callerNameCompact,
        ]}
        numberOfLines={2}>
        {host.nickname}
      </Text>
      <Text
        style={[
          styles.timerText,
          responsive.isShortHeight && styles.timerTextCompact,
        ]}>
        {callState === 'RINGING' ? 'Ringing...' : formatTimer(elapsedSeconds)}
      </Text>
      <Text style={styles.channelSubtext} numberOfLines={1}>
        Channel: {callToken.channelName}
      </Text>
    </View>
  );

  const hudBlock = (
    <View style={styles.hudBlock}>
      <View style={styles.coinHud}>
        <Text style={styles.coinHudText}>
          🪙 {coinBalance} Coins · {rate}/min (~{minsRemaining}m left)
        </Text>
      </View>

      {giftBanner ? (
        <View style={styles.giftToast}>
          <Text style={styles.giftToastText}>{giftBanner}</Text>
        </View>
      ) : null}
    </View>
  );

  const giftAndControls = (
    <View
      style={[
        styles.controlsContainer,
        responsive.isShortHeight && styles.controlsContainerCompact,
      ]}>
      <View style={styles.giftTray}>
        {activeGifts.slice(0, 4).map(gift => (
          <TouchableOpacity
            key={gift.id}
            testID={`send_gift_${gift.id}`}
            style={[
              styles.giftPill,
              (callState !== 'CONNECTED' || sendingGiftId === gift.id) &&
                styles.giftPillDisabled,
            ]}
            disabled={sendingGiftId !== null}
            onPress={() => handleGiftTap(gift)}>
            <Text style={styles.giftEmoji}>{gift.emoji}</Text>
            <Text style={styles.giftPrice}>{gift.coinPrice}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.controlsRow}>
        <TouchableOpacity
          testID="call_mute_button"
          style={styles.controlItem}
          onPress={toggleMute}>
          <View
            style={[
              styles.controlCircle,
              {
                width: controlBtnSize,
                height: controlBtnSize,
                borderRadius: controlBtnSize / 2,
              },
              isMuted && styles.controlCircleActive,
            ]}>
            <Text style={styles.controlIcon}>{isMuted ? '🔇' : '🎙️'}</Text>
          </View>
          <Text style={styles.controlLabel}>
            {isMuted ? 'Unmute' : 'Mute'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          testID="call_end_button"
          style={styles.controlItem}
          onPress={safeEndCall}>
          <View
            style={[
              styles.endCallCircle,
              {
                width: endBtnSize,
                height: endBtnSize,
                borderRadius: endBtnSize / 2,
              },
            ]}>
            <Text style={styles.endCallIcon}>📵</Text>
          </View>
          <Text style={styles.controlLabel}>End Call</Text>
        </TouchableOpacity>

        <TouchableOpacity
          testID="call_speaker_button"
          style={styles.controlItem}
          onPress={toggleSpeaker}>
          <View
            style={[
              styles.controlCircle,
              {
                width: controlBtnSize,
                height: controlBtnSize,
                borderRadius: controlBtnSize / 2,
              },
              isSpeaker && styles.controlCircleActive,
            ]}>
            <Text style={styles.controlIcon}>{isSpeaker ? '🔊' : '🔈'}</Text>
          </View>
          <Text style={styles.controlLabel}>Speaker</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View
      style={[
        styles.root,
        {
          paddingHorizontal: responsive.horizontalPadding,
          paddingVertical: responsive.isShortHeight ? 10 : 16,
        },
      ]}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.topIconBtn} onPress={safeEndCall}>
          <Text style={styles.topIconText}>←</Text>
        </TouchableOpacity>
        {isSandboxAudio ? (
          <View style={styles.sandboxPill}>
            <Text style={styles.sandboxPillText} numberOfLines={1}>
              🎧 Dummy Agora · Sandbox
            </Text>
          </View>
        ) : null}
        <TouchableOpacity
          testID="call_report_button"
          style={styles.reportPill}
          onPress={confirmReportBlock}>
          <Text style={styles.reportPillText}>🛡️ Report</Text>
        </TouchableOpacity>
      </View>

      {/* Main Responsive Stage: Horizontal Two-Pane for Landscape/Tablets, Vertical for Portrait */}
      <ScrollView
        style={styles.stageScroll}
        contentContainerStyle={[
          styles.stageScrollContent,
          responsive.useHorizontalCallStage
            ? styles.horizontalStageContainer
            : styles.portraitStageContainer,
        ]}
        showsVerticalScrollIndicator={false}>
        {responsive.useHorizontalCallStage ? (
          <View
            style={[
              styles.horizontalStage,
              {gap: responsive.isTablet ? 40 : 22},
            ]}>
            <View style={styles.horizontalLeftPane}>{avatarStage}</View>
            <View style={styles.horizontalRightPane}>
              {hudBlock}
              {giftAndControls}
            </View>
          </View>
        ) : (
          <>
            <View style={styles.centerSection}>
              {avatarStage}
              {hudBlock}
            </View>
            <View style={styles.bottomStack}>{giftAndControls}</View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topBar: {
    width: '100%',
    maxWidth: 960,
    alignSelf: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  topIconBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  topIconText: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  sandboxPill: {
    flexShrink: 1,
    backgroundColor: Colors.secondaryContainer,
    borderColor: Colors.secondary,
    borderWidth: 1,
    borderRadius: Radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  sandboxPillText: {
    color: Colors.onSecondaryContainer,
    fontSize: 11,
    fontWeight: '700',
  },
  reportPill: {
    flexShrink: 0,
    minHeight: 40,
    justifyContent: 'center',
    backgroundColor: Colors.errorContainer,
    borderColor: Colors.busy,
    borderWidth: 1,
    borderRadius: Radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  reportPillText: {
    color: Colors.onErrorContainer,
    fontSize: 12,
    fontWeight: '700',
  },
  stageScroll: {
    flex: 1,
  },
  stageScrollContent: {
    flexGrow: 1,
  },
  portraitStageContainer: {
    justifyContent: 'space-between',
    paddingVertical: 16,
    gap: 20,
  },
  horizontalStageContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
  },
  horizontalStage: {
    width: '100%',
    maxWidth: 920,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  horizontalLeftPane: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  horizontalRightPane: {
    flex: 1,
    maxWidth: 420,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
  },
  centerSection: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  identityStage: {
    alignItems: 'center',
    width: '100%',
  },
  pulseContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerPulse: {
    position: 'absolute',
    backgroundColor: 'rgba(0, 212, 255, 0.14)',
  },
  innerPulse: {
    position: 'absolute',
    backgroundColor: 'rgba(225, 29, 116, 0.24)',
  },
  avatarCircle: {
    backgroundColor: Colors.surfaceLight,
    borderWidth: 3,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    color: Colors.textPrimary,
    fontWeight: '800',
    fontFamily: Fonts.display,
  },
  callerName: {
    marginTop: 14,
    color: Colors.textPrimary,
    fontSize: 26,
    fontWeight: '800',
    fontFamily: Fonts.display,
    textAlign: 'center',
  },
  callerNameCompact: {
    marginTop: 8,
    fontSize: 21,
  },
  timerText: {
    marginTop: 6,
    color: Colors.secondary,
    fontSize: 20,
    fontWeight: '700',
    fontFamily: Fonts.mono,
  },
  timerTextCompact: {
    marginTop: 4,
    fontSize: 17,
  },
  channelSubtext: {
    marginTop: 4,
    color: Colors.textMuted,
    fontSize: 11,
    fontFamily: Fonts.mono,
    textAlign: 'center',
  },
  hudBlock: {
    width: '100%',
    alignItems: 'center',
  },
  coinHud: {
    marginTop: 12,
    backgroundColor: Colors.surface,
    borderColor: Colors.accent,
    borderWidth: 1,
    borderRadius: Radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 9,
    maxWidth: '100%',
  },
  coinHudText: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    fontFamily: Fonts.mono,
    textAlign: 'center',
  },
  giftToast: {
    marginTop: 10,
    backgroundColor: Colors.tertiaryContainer,
    borderColor: Colors.tertiary,
    borderWidth: 1,
    borderRadius: Radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  giftToastText: {
    color: Colors.onTertiaryContainer,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  bottomStack: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    paddingBottom: 8,
  },
  controlsContainer: {
    width: '100%',
    gap: 18,
  },
  controlsContainerCompact: {
    gap: 12,
  },
  giftTray: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  giftPill: {
    flexGrow: 1,
    flexBasis: '22%',
    minWidth: 64,
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: Radii.pill,
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  giftPillDisabled: {
    opacity: 0.5,
  },
  giftEmoji: {
    fontSize: 15,
  },
  giftPrice: {
    color: Colors.accent,
    fontSize: 12,
    fontWeight: '700',
    fontFamily: Fonts.mono,
  },
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    gap: 12,
  },
  controlItem: {
    alignItems: 'center',
    gap: 6,
    minWidth: 68,
  },
  controlCircle: {
    backgroundColor: Colors.surfaceLight,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlCircleActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  controlIcon: {
    fontSize: 22,
  },
  endCallCircle: {
    backgroundColor: Colors.busy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  endCallIcon: {
    fontSize: 26,
  },
  controlLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
});
