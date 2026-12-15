import React, {useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {extractApiError} from '../api/client';
import {CONSTELLATION_AVATARS, LETSCONNECT_LOGO} from '../assets/avatars';
import {ServerConfigDialog} from '../components/ServerConfigDialog';
import {IS_PROD} from '../config/env';
import {useApp} from '../state/AppContext';
import {MidnightColors, Radii} from '../theme/colors';
import {useResponsive} from '../theme/responsive';

const NODES = [
  {initials: 'AN', image: CONSTELLATION_AVATARS.ananya, top: 12, left: 22},
  {initials: 'KB', image: CONSTELLATION_AVATARS.kabir, top: 18, right: 22},
  {initials: 'MR', image: CONSTELLATION_AVATARS.meera, bottom: 16, left: 28},
  {initials: 'RN', image: CONSTELLATION_AVATARS.rohan, bottom: 12, right: 28},
];

export const LoginScreen: React.FC = () => {
  const {sendOtp, verifyOtp, runtimeConfig, apiBaseUrl} = useApp();
  const r = useResponsive();

  const [phoneDigits, setPhoneDigits] = useState('');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [otp, setOtp] = useState('');
  const [debugOtp, setDebugOtp] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [serverModal, setServerModal] = useState(false);

  const otpInputRef = useRef<TextInput>(null);
  const pulseAnim = useRef(new Animated.Value(0.96)).current;
  const floatAnim = useRef(new Animated.Value(-5)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {toValue: 1.08, duration: 1800, useNativeDriver: true}),
        Animated.timing(pulseAnim, {toValue: 0.96, duration: 1800, useNativeDriver: true}),
      ]),
    );
    const float = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {toValue: 5, duration: 2200, useNativeDriver: true}),
        Animated.timing(floatAnim, {toValue: -5, duration: 2200, useNativeDriver: true}),
      ]),
    );
    pulse.start();
    float.start();
    return () => {
      pulse.stop();
      float.stop();
    };
  }, [floatAnim, pulseAnim]);

  useEffect(() => {
    if (countdown <= 0) {
      return;
    }
    const t = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const handleSendOtp = async () => {
    const cleaned = phoneDigits.replace(/\D/g, '');
    if (cleaned.length !== 10) {
      setErrorMsg('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await sendOtp(`+91${cleaned}`);
      setStep('otp');
      setCountdown(30);
      if (!IS_PROD && runtimeConfig.sandboxMode && res.debugOtp) {
        setDebugOtp(res.debugOtp);
      } else {
        setDebugOtp(null);
      }
      setTimeout(() => otpInputRef.current?.focus(), 200);
    } catch (e) {
      setErrorMsg(extractApiError(e, 'Could not send OTP'));
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otp.length !== 6) {
      setErrorMsg('Enter the 6-digit verification code.');
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      await verifyOtp(`+91${phoneDigits.replace(/\D/g, '')}`, otp);
    } catch (e) {
      setErrorMsg(extractApiError(e, 'Invalid OTP code'));
    } finally {
      setBusy(false);
    }
  };

  const renderHero = () => (
    <View style={[styles.heroBox, r.useTwoPane && {flex: 1, justifyContent: 'center'}]}>
      <Pressable
        disabled={IS_PROD}
        onPress={() => setServerModal(true)}
        style={styles.brandPill}>
        <MaterialIcons name="headphones" size={16} color={MidnightColors.secondary} />
        <Text style={styles.brandText}>LetsConnect</Text>
        {!IS_PROD ? (
          <Text style={styles.envBadge}> · {apiBaseUrl.includes('10.0.2.2') ? 'EMU' : 'DEV'}</Text>
        ) : null}
      </Pressable>

      <View style={styles.constellationStage}>
        <Animated.View style={[styles.ringOuter, {transform: [{scale: pulseAnim}]}]} />
        <Animated.View style={[styles.ringInner, {transform: [{scale: pulseAnim}]}]} />
        <View style={styles.centerNode}>
          <Image source={LETSCONNECT_LOGO} style={styles.centerLogo} />
        </View>
        {NODES.map((node, idx) => (
          <Animated.View
            key={node.initials}
            style={[
              styles.floatingNode,
              {
                top: node.top,
                bottom: node.bottom,
                left: node.left,
                right: node.right,
                transform: [{translateY: idx % 2 === 0 ? floatAnim : Animated.multiply(floatAnim, -1)}],
              },
            ]}>
            <Image source={node.image} style={styles.floatingAvatar} />
            <View style={styles.nodeDot} />
          </Animated.View>
        ))}
      </View>

      <Text style={styles.headline}>
        Real Voices.{'\n'}
        <Text style={styles.headlineAccent}>Zero Judgment.</Text>
      </Text>
      <Text style={styles.subHeadline}>
        Anonymous 1-on-1 voice conversations with verified companions anytime.
      </Text>
    </View>
  );

  const renderAuthCard = () => (
    <View style={[styles.authCard, r.useTwoPane && {flex: 1, maxWidth: 460}]}>
      {step === 'phone' ? (
        <>
          <Text style={styles.cardTitle}>Sign in with Mobile</Text>
          <Text style={styles.cardSubtitle}>
            Your number stays private and is never shown to companions.
          </Text>
          <View style={styles.phoneRow}>
            <View style={styles.ccBox}>
              <Text style={styles.ccText}>+91</Text>
            </View>
            <TextInput
              testID="phone_number_input"
              value={phoneDigits}
              onChangeText={t => setPhoneDigits(t.replace(/\D/g, '').slice(0, 10))}
              keyboardType="number-pad"
              maxLength={10}
              placeholder="9876543210"
              placeholderTextColor={MidnightColors.textMuted}
              style={styles.phoneInput}
            />
          </View>
          {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
          <Pressable
            testID="send_otp_button"
            style={[styles.primaryBtnWrap, busy && styles.btnDisabled]}
            onPress={handleSendOtp}
            disabled={busy}>
            <LinearGradient
              colors={[MidnightColors.primary, MidnightColors.primaryContainer, MidnightColors.tertiary]}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 0}}
              style={styles.primaryBtn}>
              {busy ? (
                <ActivityIndicator color={MidnightColors.onPrimary} />
              ) : (
                <Text style={styles.primaryBtnText}>Get Verification Code</Text>
              )}
            </LinearGradient>
          </Pressable>
        </>
      ) : (
        <>
          <View style={styles.otpHeader}>
            <Text style={styles.cardTitle}>Verify +91 {phoneDigits}</Text>
            <Pressable
              onPress={() => {
                setStep('phone');
                setOtp('');
                setErrorMsg(null);
              }}>
              <Text style={styles.linkText}>Edit Number</Text>
            </Pressable>
          </View>

          {!IS_PROD && runtimeConfig.sandboxMode && debugOtp ? (
            <Pressable
              style={styles.sandboxBanner}
              onPress={() => setOtp(debugOtp)}>
              <MaterialIcons name="bolt" size={16} color={MidnightColors.secondary} />
              <Text style={styles.sandboxBannerText}>
                DEV/QA OTP: {debugOtp} (Tap to auto-fill)
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            style={styles.otpBoxesRow}
            onPress={() => otpInputRef.current?.focus()}>
            {[0, 1, 2, 3, 4, 5].map(idx => {
              const ch = otp[idx] || '';
              const active = otp.length === idx;
              return (
                <View
                  key={idx}
                  style={[styles.otpBox, active && styles.otpBoxActive]}>
                  <Text style={styles.otpDigit}>{ch}</Text>
                </View>
              );
            })}
          </Pressable>
          <TextInput
            ref={otpInputRef}
            testID="otp_input"
            value={otp}
            onChangeText={t => setOtp(t.replace(/\D/g, '').slice(0, 6))}
            keyboardType="number-pad"
            maxLength={6}
            style={styles.hiddenInput}
          />

          {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

          <Pressable
            testID="verify_otp_button"
            style={[styles.primaryBtnWrap, busy && styles.btnDisabled]}
            onPress={handleVerifyOtp}
            disabled={busy}>
            <LinearGradient
              colors={[MidnightColors.primary, MidnightColors.primaryContainer, MidnightColors.tertiary]}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 0}}
              style={styles.primaryBtn}>
              {busy ? (
                <ActivityIndicator color={MidnightColors.onPrimary} />
              ) : (
                <Text style={styles.primaryBtnText}>Verify & Continue</Text>
              )}
            </LinearGradient>
          </Pressable>

          <Pressable
            testID="resend_otp_button"
            disabled={countdown > 0 || busy}
            onPress={handleSendOtp}
            style={styles.resendWrap}>
            <Text style={[styles.linkText, countdown > 0 && {color: MidnightColors.textMuted}]}>
              {countdown > 0 ? `Resend code in ${countdown}s` : 'Resend Verification Code'}
            </Text>
          </Pressable>
        </>
      )}

      <View style={styles.trustRow}>
        {[
          {icon: 'mic', label: 'Audio Only'},
          {icon: 'lock', label: 'Anonymous'},
          {icon: 'shield', label: '100% Safe'},
        ].map(item => (
          <View key={item.label} style={styles.trustPill}>
            <MaterialIcons name={item.icon} size={13} color={MidnightColors.secondary} />
            <Text style={styles.trustText}>{item.label}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.privacyNote}>
        By continuing you agree to respectful, non-judgmental audio conversations.
      </Text>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.orbPrimary} />
      <View style={styles.orbSecondary} />
      <View style={styles.orbTertiary} />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {padding: r.padding},
          r.useTwoPane && styles.twoPaneContainer,
        ]}
        keyboardShouldPersistTaps="handled">
        {renderHero()}
        {renderAuthCard()}
      </ScrollView>

      <ServerConfigDialog visible={serverModal} onClose={() => setServerModal(false)} />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: MidnightColors.background,
  },
  orbPrimary: {
    position: 'absolute',
    top: -80,
    left: -60,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(225, 29, 116, 0.16)',
  },
  orbSecondary: {
    position: 'absolute',
    top: 120,
    right: -80,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(0, 212, 255, 0.12)',
  },
  orbTertiary: {
    position: 'absolute',
    bottom: -60,
    left: 40,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(124, 58, 237, 0.16)',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: 24,
  },
  twoPaneContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: 1040,
    alignSelf: 'center',
    width: '100%',
    gap: 32,
  },
  heroBox: {
    alignItems: 'center',
  },
  brandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: MidnightColors.surface,
    borderColor: MidnightColors.border,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    gap: 6,
  },
  brandText: {
    color: MidnightColors.textPrimary,
    fontWeight: '700',
    fontSize: 14,
  },
  envBadge: {
    color: MidnightColors.secondary,
    fontFamily: 'monospace',
    fontSize: 12,
    fontWeight: '700',
  },
  constellationStage: {
    width: 240,
    height: 170,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 14,
  },
  ringOuter: {
    position: 'absolute',
    width: 148,
    height: 148,
    borderRadius: 74,
    borderWidth: 1,
    borderColor: 'rgba(0, 212, 255, 0.3)',
  },
  ringInner: {
    position: 'absolute',
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 1,
    borderColor: 'rgba(225, 29, 116, 0.45)',
  },
  centerNode: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: MidnightColors.surface,
    borderWidth: 2,
    borderColor: MidnightColors.primary,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerLogo: {
    width: 64,
    height: 64,
  },
  floatingNode: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: MidnightColors.surfaceLight,
    borderWidth: 1.5,
    borderColor: MidnightColors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingAvatar: {
    width: 41,
    height: 41,
    borderRadius: 21,
  },
  floatingText: {
    color: MidnightColors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  nodeDot: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: MidnightColors.online,
    borderWidth: 1.5,
    borderColor: MidnightColors.background,
  },
  headline: {
    color: MidnightColors.textPrimary,
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 34,
  },
  headlineAccent: {
    color: MidnightColors.primary,
  },
  subHeadline: {
    color: MidnightColors.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
    maxWidth: 340,
  },
  authCard: {
    backgroundColor: MidnightColors.surface,
    borderRadius: Radii.authCard,
    borderWidth: 1,
    borderColor: MidnightColors.border,
    padding: 22,
  },
  cardTitle: {
    color: MidnightColors.textPrimary,
    fontSize: 20,
    fontWeight: '700',
  },
  cardSubtitle: {
    color: MidnightColors.textSecondary,
    fontSize: 13,
    marginTop: 4,
    marginBottom: 16,
  },
  phoneRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  ccBox: {
    backgroundColor: MidnightColors.surfaceLight,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: MidnightColors.border,
    paddingHorizontal: 14,
    height: 52,
    justifyContent: 'center',
  },
  ccText: {
    color: MidnightColors.textPrimary,
    fontFamily: 'monospace',
    fontSize: 16,
    fontWeight: '700',
  },
  phoneInput: {
    flex: 1,
    height: 52,
    backgroundColor: MidnightColors.surfaceLight,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: MidnightColors.border,
    color: MidnightColors.textPrimary,
    fontFamily: 'monospace',
    fontSize: 16,
    paddingHorizontal: 14,
  },
  otpHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  linkText: {
    color: MidnightColors.secondary,
    fontSize: 13,
    fontWeight: '600',
  },
  sandboxBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: MidnightColors.secondaryContainer,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: MidnightColors.secondary,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  sandboxBannerText: {
    color: MidnightColors.onSecondaryContainer,
    fontSize: 12,
    fontWeight: '700',
  },
  otpBoxesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginVertical: 8,
  },
  otpBox: {
    flex: 1,
    height: 50,
    borderRadius: Radii.md,
    backgroundColor: MidnightColors.surfaceLight,
    borderWidth: 1,
    borderColor: MidnightColors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpBoxActive: {
    borderColor: MidnightColors.secondary,
  },
  otpDigit: {
    color: MidnightColors.textPrimary,
    fontFamily: 'monospace',
    fontSize: 20,
    fontWeight: '700',
  },
  hiddenInput: {
    position: 'absolute',
    opacity: 0,
    width: 1,
    height: 1,
  },
  errorText: {
    color: MidnightColors.error,
    fontSize: 12,
    marginTop: 10,
  },
  primaryBtnWrap: {
    marginTop: 16,
    borderRadius: Radii.pill,
    overflow: 'hidden',
  },
  primaryBtn: {
    height: 52,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDisabled: {
    opacity: 0.7,
  },
  primaryBtnText: {
    color: MidnightColors.onPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  resendWrap: {
    marginTop: 14,
    alignItems: 'center',
    minHeight: 36,
    justifyContent: 'center',
  },
  trustRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 18,
  },
  trustPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: MidnightColors.surfaceLight,
    borderRadius: Radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  trustText: {
    color: MidnightColors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  privacyNote: {
    color: MidnightColors.textMuted,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 10,
  },
});
