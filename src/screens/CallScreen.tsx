import React, {useEffect, useRef, useState} from 'react';
import {
  Alert,
  Animated,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {avatarSourceFor} from '../assets/avatars';
import {IS_PROD} from '../config/env';
import {useApp} from '../state/AppContext';
import {MidnightColors, Radii} from '../theme/colors';
import {useResponsive} from '../theme/responsive';
import {GiftItem, initialsFor} from '../types';

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export const CallScreen: React.FC = () => {
  const {
    activeCall,
    audioState,
    gifts,
    endActiveCall,
    toggleMute,
    toggleSpeaker,
    sendGiftInCall,
    reportAndBlockActiveCall,
  } = useApp();
  const r = useResponsive();

  const [giftToast, setGiftToast] = useState<string | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {toValue: 1.16, duration: 1300, useNativeDriver: true}),
        Animated.timing(pulseAnim, {toValue: 1.0, duration: 1300, useNativeDriver: true}),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  if (!activeCall) {
    return null;
  }

  const minutesLeft = Math.floor(activeCall.callerBalance / Math.max(1, activeCall.ratePerMinuteCoins));
  const isRinging = activeCall.status === 'RINGING';

  const handleGift = async (gift: GiftItem) => {
    const toast = await sendGiftInCall(gift);
    if (toast) {
      setGiftToast(toast);
      setTimeout(() => setGiftToast(null), 2600);
    }
  };

  const confirmReportBlock = () => {
    Alert.alert(
      'Report & Block User?',
      `This will report ${activeCall.companion.nickname} for inappropriate behavior, block them, and end the call immediately.`,
      [
        {text: 'Cancel', style: 'cancel'},
        {text: 'Report & Block', style: 'destructive', onPress: reportAndBlockActiveCall},
      ],
    );
  };

  const confirmEnd = () => {
    Alert.alert('End Voice Call?', 'Are you sure you want to end this call?', [
      {text: 'Stay', style: 'cancel'},
      {text: 'End Call', style: 'destructive', onPress: () => endActiveCall('CALLER_HANGUP')},
    ]);
  };

  const renderStage = () => (
    <View style={[styles.stageBox, r.useHorizontalCallStage && {flex: 1}]}>
      <View style={styles.ringWrap}>
        <Animated.View style={[styles.ringOuter, {transform: [{scale: pulseAnim}]}]} />
        <Animated.View style={[styles.ringInner, {transform: [{scale: pulseAnim}]}]} />
        <View style={styles.avatarCircle}>
          {avatarSourceFor(activeCall.companion.nickname, activeCall.companion.avatarUrl) ? (
            <Image
              source={avatarSourceFor(activeCall.companion.nickname, activeCall.companion.avatarUrl)!}
              style={styles.avatarImg}
            />
          ) : (
            <Text style={styles.avatarText}>{initialsFor(activeCall.companion.nickname)}</Text>
          )}
        </View>
      </View>

      <Text style={styles.companionName}>{activeCall.companion.nickname}</Text>
      <Text style={styles.timerText}>
        {isRinging ? 'Ringing...' : formatTimer(activeCall.durationSeconds)}
      </Text>
      <Text style={styles.channelSub}>Channel · {activeCall.channelName}</Text>

      <View style={styles.hudPill}>
        <MaterialIcons name="monetization-on" size={16} color={MidnightColors.accent} />
        <Text style={styles.hudText}>
          {activeCall.callerBalance} Coins · {activeCall.ratePerMinuteCoins}/min (~{minutesLeft}m left)
        </Text>
      </View>

      {giftToast ? (
        <View style={styles.giftToast}>
          <Text style={styles.giftToastText}>{giftToast}</Text>
        </View>
      ) : null}
    </View>
  );

  const renderControls = () => (
    <View style={[styles.controlsBox, r.useHorizontalCallStage && {flex: 1, justifyContent: 'center'}]}>
      <Text style={styles.giftHeader}>Send a Virtual Gift</Text>
      <View style={styles.giftRow}>
        {gifts.slice(0, 4).map(gift => (
          <Pressable
            key={gift.id}
            testID={`send_gift_${gift.id}`}
            disabled={isRinging}
            onPress={() => handleGift(gift)}
            style={[styles.giftCard, isRinging && {opacity: 0.45}]}>
            <Text style={styles.giftEmoji}>{gift.emoji}</Text>
            <Text style={styles.giftName}>{gift.name}</Text>
            <Text style={styles.giftPrice}>{gift.coinPrice}c</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.actionRow}>
        <Pressable
          testID="call_mute_button"
          onPress={toggleMute}
          style={[styles.roundBtn, audioState.isMuted && styles.roundBtnActive]}>
          <MaterialIcons
            name={audioState.isMuted ? 'mic-off' : 'mic'}
            size={26}
            color={MidnightColors.textPrimary}
          />
          <Text style={styles.btnLabel}>{audioState.isMuted ? 'Muted' : 'Mute'}</Text>
        </Pressable>

        <Pressable
          testID="call_end_button"
          onPress={() => endActiveCall('CALLER_HANGUP')}
          style={styles.endBtn}>
          <MaterialIcons name="call-end" size={30} color={MidnightColors.onPrimary} />
        </Pressable>

        <Pressable
          testID="call_speaker_button"
          onPress={toggleSpeaker}
          style={[styles.roundBtn, audioState.isSpeakerOn && styles.roundBtnActive]}>
          <MaterialIcons
            name={audioState.isSpeakerOn ? 'volume-up' : 'volume-off'}
            size={26}
            color={MidnightColors.textPrimary}
          />
          <Text style={styles.btnLabel}>{audioState.isSpeakerOn ? 'Speaker' : 'Earpiece'}</Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <View style={styles.root}>
      <View style={styles.topBar}>
        <Pressable onPress={confirmEnd} style={styles.backBtn}>
          <MaterialIcons name="arrow-back" size={22} color={MidnightColors.textPrimary} />
        </Pressable>

        {!IS_PROD && audioState.isSandbox ? (
          <View style={styles.sandboxPill}>
            <Text style={styles.sandboxPillText}>Dummy Agora · Sandbox</Text>
          </View>
        ) : (
          <View />
        )}

        <Pressable
          testID="call_report_button"
          onPress={confirmReportBlock}
          style={styles.reportPill}>
          <MaterialIcons name="shield" size={14} color={MidnightColors.onErrorContainer} />
          <Text style={styles.reportText}>Report</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollBody,
          r.useHorizontalCallStage && styles.horizontalBody,
        ]}>
        {renderStage()}
        {renderControls()}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: MidnightColors.background},
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: {width: 44, height: 44, alignItems: 'center', justifyContent: 'center'},
  sandboxPill: {
    backgroundColor: MidnightColors.secondaryContainer,
    borderColor: MidnightColors.secondary,
    borderWidth: 1,
    borderRadius: Radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  sandboxPillText: {color: MidnightColors.onSecondaryContainer, fontSize: 11, fontWeight: '700'},
  reportPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: MidnightColors.errorContainer,
    borderRadius: Radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  reportText: {color: MidnightColors.onErrorContainer, fontSize: 12, fontWeight: '700'},
  scrollBody: {flexGrow: 1, justifyContent: 'space-between', padding: 20, gap: 24},
  horizontalBody: {flexDirection: 'row', alignItems: 'center', gap: 32},
  stageBox: {alignItems: 'center', justifyContent: 'center'},
  ringWrap: {width: 170, height: 170, alignItems: 'center', justifyContent: 'center'},
  ringOuter: {
    position: 'absolute',
    width: 158,
    height: 158,
    borderRadius: 79,
    borderWidth: 1.5,
    borderColor: 'rgba(0, 212, 255, 0.3)',
  },
  ringInner: {
    position: 'absolute',
    width: 124,
    height: 124,
    borderRadius: 62,
    borderWidth: 1.5,
    borderColor: 'rgba(225, 29, 116, 0.45)',
  },
  avatarCircle: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: MidnightColors.surfaceElevated,
    borderWidth: 2.5,
    borderColor: MidnightColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: {width: 92, height: 92},
  avatarText: {color: MidnightColors.textPrimary, fontSize: 28, fontWeight: '800'},
  companionName: {color: MidnightColors.textPrimary, fontSize: 24, fontWeight: '800', marginTop: 14},
  timerText: {
    color: MidnightColors.secondary,
    fontFamily: 'monospace',
    fontSize: 22,
    fontWeight: '700',
    marginTop: 6,
  },
  channelSub: {color: MidnightColors.textMuted, fontSize: 11, fontFamily: 'monospace', marginTop: 4},
  hudPill: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: MidnightColors.surface,
    borderWidth: 1,
    borderColor: MidnightColors.border,
    borderRadius: Radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  hudText: {color: MidnightColors.textPrimary, fontFamily: 'monospace', fontSize: 12, fontWeight: '700'},
  giftToast: {
    marginTop: 12,
    backgroundColor: MidnightColors.tertiaryContainer,
    borderColor: MidnightColors.tertiary,
    borderWidth: 1,
    borderRadius: Radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  giftToastText: {color: MidnightColors.onTertiaryContainer, fontSize: 12, fontWeight: '700'},
  controlsBox: {gap: 16},
  giftHeader: {color: MidnightColors.textSecondary, fontSize: 12, fontWeight: '700', textAlign: 'center'},
  giftRow: {flexDirection: 'row', justifyContent: 'space-between', gap: 8},
  giftCard: {
    flex: 1,
    backgroundColor: MidnightColors.surface,
    borderWidth: 1,
    borderColor: MidnightColors.border,
    borderRadius: Radii.md,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 2,
  },
  giftEmoji: {fontSize: 20},
  giftName: {color: MidnightColors.textPrimary, fontSize: 11, fontWeight: '700'},
  giftPrice: {color: MidnightColors.accent, fontFamily: 'monospace', fontSize: 11, fontWeight: '700'},
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    marginTop: 8,
  },
  roundBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: MidnightColors.surface,
    borderWidth: 1,
    borderColor: MidnightColors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  roundBtnActive: {
    backgroundColor: MidnightColors.secondaryContainer,
    borderColor: MidnightColors.secondary,
  },
  btnLabel: {color: MidnightColors.textSecondary, fontSize: 10, fontWeight: '600'},
  endBtn: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: MidnightColors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
