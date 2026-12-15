import React, {useEffect, useRef} from 'react';
import {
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
import {MidnightColors, Radii} from '../theme/colors';
import {useResponsive} from '../theme/responsive';
import {initialsFor} from '../types';

export interface IncomingCallOffer {
  callSessionId: string;
  callerNickname: string;
  callerAvatarUrl?: string;
  categoryName: string;
  ratePerMinuteCoins: number;
}

interface Props {
  offer: IncomingCallOffer;
  onAccept: () => void;
  onDecline: () => void;
}

export const IncomingCallScreen: React.FC<Props> = ({offer, onAccept, onDecline}) => {
  const r = useResponsive();
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {toValue: 1.2, duration: 1200, useNativeDriver: true}),
        Animated.timing(pulseAnim, {toValue: 1.0, duration: 1200, useNativeDriver: true}),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  const avatar = avatarSourceFor(offer.callerNickname, offer.callerAvatarUrl);
  const earnPerMin = Math.floor((offer.ratePerMinuteCoins * 60) / 100);

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={[
          styles.body,
          r.useHorizontalCallStage && styles.horizontalBody,
        ]}>
        <View style={[styles.stageCol, r.useHorizontalCallStage && {flex: 1}]}>
          <View style={styles.categoryPill}>
            <Text style={styles.categoryText}>{offer.categoryName}</Text>
          </View>

          <View style={styles.ringBox}>
            <Animated.View style={[styles.ringOuter, {transform: [{scale: pulseAnim}]}]} />
            <View style={styles.ringInner} />
            {avatar ? (
              <Image source={avatar} style={styles.avatarImg} />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarText}>{initialsFor(offer.callerNickname)}</Text>
              </View>
            )}
          </View>
        </View>

        <View style={[styles.detailsCol, r.useHorizontalCallStage && {flex: 1}]}>
          <Text style={styles.callerName}>{offer.callerNickname}</Text>
          <Text style={styles.earnText}>Earn +{earnPerMin} Coins / min</Text>
          <Text style={styles.subText}>Incoming Anonymous Voice Call</Text>

          <View style={styles.actionsRow}>
            <Pressable
              testID="incoming_decline_button"
              onPress={onDecline}
              style={styles.declineBtn}>
              <MaterialIcons name="call-end" size={30} color={MidnightColors.onPrimary} />
              <Text style={styles.actionLabel}>Decline</Text>
            </Pressable>

            <Pressable
              testID="incoming_accept_button"
              onPress={onAccept}
              style={styles.acceptBtn}>
              <MaterialIcons name="call" size={30} color={MidnightColors.onPrimary} />
              <Text style={styles.actionLabel}>Accept</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: MidnightColors.background},
  body: {
    flexGrow: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
  },
  horizontalBody: {flexDirection: 'row', gap: 28},
  stageCol: {alignItems: 'center', gap: 20},
  categoryPill: {
    backgroundColor: MidnightColors.secondaryContainer,
    borderWidth: 1,
    borderColor: MidnightColors.secondary,
    borderRadius: Radii.pill,
    paddingHorizontal: 18,
    paddingVertical: 7,
  },
  categoryText: {color: MidnightColors.onSecondaryContainer, fontSize: 13, fontWeight: '700'},
  ringBox: {width: 196, height: 196, alignItems: 'center', justifyContent: 'center'},
  ringOuter: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(0, 212, 255, 0.15)',
  },
  ringInner: {
    position: 'absolute',
    width: 145,
    height: 145,
    borderRadius: 73,
    backgroundColor: 'rgba(225, 29, 116, 0.24)',
  },
  avatarImg: {
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 3,
    borderColor: MidnightColors.online,
  },
  avatarFallback: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: MidnightColors.surfaceElevated,
    borderWidth: 3,
    borderColor: MidnightColors.online,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {color: MidnightColors.textPrimary, fontSize: 32, fontWeight: '800'},
  detailsCol: {alignItems: 'center', gap: 8, width: '100%'},
  callerName: {color: MidnightColors.textPrimary, fontSize: 26, fontWeight: '800', textAlign: 'center'},
  earnText: {
    color: MidnightColors.accent,
    fontFamily: 'monospace',
    fontSize: 17,
    fontWeight: '700',
  },
  subText: {color: MidnightColors.textSecondary, fontSize: 13},
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    width: '100%',
    maxWidth: 320,
    marginTop: 28,
  },
  declineBtn: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: MidnightColors.error,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  acceptBtn: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: MidnightColors.online,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  actionLabel: {color: MidnightColors.onPrimary, fontSize: 10, fontWeight: '700'},
});
