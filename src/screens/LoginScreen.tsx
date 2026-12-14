import React, {useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {Colors, Fonts, Radii} from '../theme/colors';
import {useResponsive} from '../theme/responsive';

interface LoginScreenProps {
  isLoading: boolean;
  otpSent: boolean;
  debugOtp: string | null;
  sandboxMode: boolean;
  error: string | null;
  onSendOtp: (formattedPhone: string) => Promise<void>;
  onVerifyOtp: (formattedPhone: string, otpCode: string) => Promise<void>;
  onEditPhone: () => void;
}

const AVATAR_BADGES = [
  {label: 'AN', color: Colors.primary, x: -102, y: -24, size: 54},
  {label: 'KB', color: Colors.secondary, x: 102, y: -18, size: 52},
  {label: 'MR', color: Colors.tertiary, x: -74, y: 46, size: 46},
  {label: 'RN', color: Colors.accent, x: 78, y: 44, size: 46},
];

export function LoginScreen({
  isLoading,
  otpSent,
  debugOtp,
  sandboxMode,
  error,
  onSendOtp,
  onVerifyOtp,
  onEditPhone,
}: LoginScreenProps): React.JSX.Element {
  const responsive = useResponsive();
  const [phoneDigits, setPhoneDigits] = useState('');
  const [otpDigits, setOtpDigits] = useState('');
  const [resendSeconds, setResendSeconds] = useState(0);
  const [localError, setLocalError] = useState<string | null>(null);

  const otpInputRef = useRef<TextInput>(null);
  const pulseAnim = useRef(new Animated.Value(0.96)).current;
  const floatAnim = useRef(new Animated.Value(-5)).current;

  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.08,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.96,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 5,
          duration: 2200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: -5,
          duration: 2200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    pulseLoop.start();
    floatLoop.start();
    return () => {
      pulseLoop.stop();
      floatLoop.stop();
    };
  }, [pulseAnim, floatAnim]);

  useEffect(() => {
    if (resendSeconds <= 0) {
      return;
    }
    const timer = setTimeout(
      () => setResendSeconds(s => Math.max(0, s - 1)),
      1000,
    );
    return () => clearTimeout(timer);
  }, [resendSeconds]);

  const handleRequestOtp = async () => {
    setLocalError(null);
    if (phoneDigits.length !== 10) {
      setLocalError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    await onSendOtp(`+91${phoneDigits}`);
    setResendSeconds(30);
  };

  const handleConfirmOtp = async () => {
    setLocalError(null);
    if (otpDigits.length !== 6) {
      setLocalError('Please enter the 6-digit verification code.');
      return;
    }
    await onVerifyOtp(`+91${phoneDigits}`, otpDigits);
  };

  const activeError = localError ?? error;

  // Dynamically scale constellation orbit so nodes never clip on small phones or landscape
  const heroAvailWidth = responsive.useTwoPane
    ? Math.min(responsive.width * 0.44, 360)
    : responsive.width - responsive.horizontalPadding * 2;
  const baseScale = Math.max(0.74, Math.min(1.06, heroAvailWidth / 330));
  const heroScale = responsive.isShortHeight
    ? Math.max(0.7, baseScale * 0.84)
    : baseScale;
  const maxOrbitX = Math.max(66, heroAvailWidth / 2 - 32);

  const headlineFontSize = responsive.isShortHeight
    ? 26
    : responsive.isSmallPhone
      ? 28
      : responsive.isExpanded
        ? 36
        : 32;

  const heroSection = (
    <View style={styles.heroColumn}>
      {/* Live Brand Pill */}
      <View style={styles.brandPill}>
        <View style={styles.liveDot} />
        <Text style={styles.brandPillText} numberOfLines={1}>
          {sandboxMode
            ? 'LetsConnect · MVP Sandbox Mode'
            : 'LetsConnect · Live Audio Companionship'}
        </Text>
      </View>

      {/* Animated Constellation Hero */}
      <View
        style={[
          styles.heroContainer,
          {
            height: Math.round(176 * heroScale),
            marginTop: responsive.isShortHeight ? 10 : 16,
            marginBottom: responsive.isShortHeight ? 8 : 12,
          },
        ]}>
        <Animated.View
          style={[
            styles.outerRing,
            {
              width: Math.round(152 * heroScale),
              height: Math.round(152 * heroScale),
              borderRadius: Math.round(76 * heroScale),
              transform: [{scale: pulseAnim}],
            },
          ]}
        />
        <View
          style={[
            styles.innerRing,
            {
              width: Math.round(112 * heroScale),
              height: Math.round(112 * heroScale),
              borderRadius: Math.round(56 * heroScale),
            },
          ]}
        />
        <View
          style={[
            styles.emblemCircle,
            {
              width: Math.round(72 * heroScale),
              height: Math.round(72 * heroScale),
              borderRadius: Math.round(36 * heroScale),
            },
          ]}>
          <Text
            style={[
              styles.emblemText,
              {fontSize: Math.round(22 * heroScale)},
            ]}>
            LC
          </Text>
        </View>

        {AVATAR_BADGES.map((node, idx) => {
          const scaledSize = Math.round(node.size * heroScale);
          const scaledX =
            Math.sign(node.x) *
            Math.min(Math.abs(node.x) * heroScale, maxOrbitX);
          const scaledY = node.y * heroScale;
          return (
            <Animated.View
              key={node.label}
              style={[
                styles.floatingNode,
                {
                  width: scaledSize,
                  height: scaledSize,
                  borderRadius: scaledSize / 2,
                  borderColor: node.color,
                  transform: [
                    {translateX: scaledX},
                    {translateY: scaledY},
                    {
                      translateY:
                        idx % 2 === 0
                          ? floatAnim
                          : Animated.multiply(floatAnim, -1),
                    },
                  ],
                },
              ]}>
              <Text
                style={[
                  styles.floatingNodeLabel,
                  {fontSize: Math.max(11, Math.round(14 * heroScale))},
                ]}>
                {node.label}
              </Text>
              <View style={styles.nodeOnlineDot} />
            </Animated.View>
          );
        })}
      </View>

      {/* Editorial Two-Tone Headline */}
      <Text style={[styles.headlinePrimary, {fontSize: headlineFontSize}]}>
        Real Voices.
      </Text>
      <Text style={[styles.headlineAccent, {fontSize: headlineFontSize}]}>
        Zero Judgment.
      </Text>
      <Text
        style={[
          styles.subtitle,
          responsive.useTwoPane && styles.subtitleTwoPane,
        ]}>
        Connect 1-on-1 over private audio with verified companions who listen in
        your language.
      </Text>

      {responsive.useTwoPane ? (
        <View style={styles.trustRowWrap}>
          {[
            {icon: '🎧', label: 'Audio Only'},
            {icon: '🎭', label: 'Anonymous'},
            {icon: '🛡️', label: '100% Safe'},
          ].map(item => (
            <View key={item.label} style={styles.trustPillCompact}>
              <Text style={styles.trustIcon}>{item.icon}</Text>
              <Text style={styles.trustLabel} numberOfLines={1}>
                {item.label}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );

  const authCardSection = (
    <View style={styles.authColumn}>
      <View
        style={[
          styles.authCard,
          {padding: responsive.isSmallPhone ? 16 : 20},
        ]}>
        {!otpSent ? (
          <>
            <Text style={styles.inputLabel}>Enter Mobile Number</Text>
            <View
              style={[
                styles.phoneFieldWrapper,
                phoneDigits.length === 10 && styles.phoneFieldFocused,
              ]}>
              <View style={styles.countryBadge}>
                <Text style={styles.countryCode}>🇮🇳 +91</Text>
              </View>
              <TextInput
                testID="phone_number_input"
                style={[
                  styles.phoneInput,
                  responsive.isSmallPhone && styles.phoneInputCompact,
                ]}
                value={phoneDigits}
                onChangeText={val =>
                  setPhoneDigits(val.replace(/[^0-9]/g, '').slice(0, 10))
                }
                placeholder="98765 43210"
                placeholderTextColor={Colors.textMuted}
                keyboardType="phone-pad"
                maxLength={10}
                editable={!isLoading}
              />
            </View>

            <TouchableOpacity
              testID="send_otp_button"
              style={[
                styles.primaryButton,
                isLoading && styles.buttonDisabled,
              ]}
              activeOpacity={0.85}
              disabled={isLoading}
              onPress={handleRequestOtp}>
              {isLoading ? (
                <ActivityIndicator color={Colors.onPrimary} />
              ) : (
                <Text style={styles.primaryButtonText} numberOfLines={1}>
                  Get Verification Code →
                </Text>
              )}
            </TouchableOpacity>
          </>
        ) : (
          <>
            <View style={styles.otpHeaderRow}>
              <View style={styles.otpHeaderText}>
                <Text style={styles.otpTitle} numberOfLines={1}>
                  Enter 6-Digit Code
                </Text>
                <Text style={styles.otpSubtitle} numberOfLines={1}>
                  Sent to +91 {phoneDigits}
                </Text>
              </View>
              <TouchableOpacity
                testID="edit_phone_button"
                hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
                onPress={() => {
                  setOtpDigits('');
                  setLocalError(null);
                  onEditPhone();
                }}>
                <Text style={styles.cyanLink}>Edit Number</Text>
              </TouchableOpacity>
            </View>

            {debugOtp ? (
              <View style={styles.sandboxOtpBanner}>
                <View style={styles.otpHeaderText}>
                  <Text style={styles.sandboxOtpLabel}>
                    MVP Sandbox · Dummy OTP
                  </Text>
                  <Text style={styles.sandboxOtpCode}>{debugOtp}</Text>
                </View>
                <TouchableOpacity
                  testID="autofill_sandbox_otp_button"
                  style={styles.autofillPill}
                  onPress={() => {
                    setOtpDigits(debugOtp);
                    setLocalError(null);
                  }}>
                  <Text style={styles.autofillPillText}>Auto-fill</Text>
                </TouchableOpacity>
              </View>
            ) : null}

            {/* Hidden TextInput synced to 6 visual tiles */}
            <TouchableOpacity
              activeOpacity={1}
              onPress={() => otpInputRef.current?.focus()}>
              <TextInput
                ref={otpInputRef}
                testID="otp_input"
                value={otpDigits}
                onChangeText={val =>
                  setOtpDigits(val.replace(/[^0-9]/g, '').slice(0, 6))
                }
                keyboardType="number-pad"
                maxLength={6}
                style={styles.hiddenOtpInput}
                autoFocus
              />
              <View
                style={[
                  styles.otpBoxesRow,
                  {gap: responsive.isSmallPhone ? 6 : 8},
                ]}>
                {Array.from({length: 6}).map((_, index) => {
                  const digit = otpDigits[index] ?? '';
                  const isFocused = otpDigits.length === index;
                  return (
                    <View
                      key={index}
                      style={[
                        styles.otpBox,
                        {height: responsive.isSmallPhone ? 48 : 54},
                        digit ? styles.otpBoxFilled : null,
                        isFocused ? styles.otpBoxActive : null,
                      ]}>
                      <Text
                        style={[
                          styles.otpBoxText,
                          responsive.isSmallPhone && styles.otpBoxTextSmall,
                          !digit && styles.otpBoxPlaceholder,
                        ]}>
                        {digit || '•'}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </TouchableOpacity>

            <View style={styles.resendRow}>
              <Text style={styles.resendPrompt}>Didn't receive code?</Text>
              {resendSeconds > 0 ? (
                <Text style={styles.resendCountdown}>
                  Resend in {resendSeconds}s
                </Text>
              ) : (
                <TouchableOpacity
                  testID="resend_otp_button"
                  hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
                  onPress={handleRequestOtp}>
                  <Text style={styles.cyanLink}>Resend OTP</Text>
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              testID="verify_otp_button"
              style={[
                styles.primaryButton,
                isLoading && styles.buttonDisabled,
              ]}
              activeOpacity={0.85}
              disabled={isLoading}
              onPress={handleConfirmOtp}>
              {isLoading ? (
                <ActivityIndicator color={Colors.onPrimary} />
              ) : (
                <Text style={styles.primaryButtonText} numberOfLines={1}>
                  Verify & Continue →
                </Text>
              )}
            </TouchableOpacity>
          </>
        )}

        {activeError ? (
          <Text style={styles.errorText}>{activeError}</Text>
        ) : null}
      </View>

      {!responsive.useTwoPane ? (
        <View style={styles.trustRowWrap}>
          {[
            {icon: '🎧', label: 'Audio Only'},
            {icon: '🎭', label: 'Anonymous'},
            {icon: '🛡️', label: '100% Safe'},
          ].map(item => (
            <View
              key={item.label}
              style={[
                styles.trustPill,
                responsive.isSmallPhone && styles.trustPillCompact,
              ]}>
              <Text style={styles.trustIcon}>{item.icon}</Text>
              <Text style={styles.trustLabel} numberOfLines={1}>
                {item.label}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      <Text style={styles.termsNote}>
        🔒 Private & encrypted · Your phone number is never shared with anyone.
      </Text>
    </View>
  );

  return (
    <View style={styles.root}>
      {/* Ambient Midnight Neon Glow Orbs */}
      <View style={styles.glowPink} pointerEvents="none" />
      <View style={styles.glowCyan} pointerEvents="none" />
      <View style={styles.glowViolet} pointerEvents="none" />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: responsive.isSmallPhone
                ? 14
                : responsive.horizontalPadding,
              paddingTop: responsive.isShortHeight ? 14 : 24,
              paddingBottom: responsive.isShortHeight ? 20 : 36,
            },
            responsive.useTwoPane && styles.scrollContentCentered,
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {responsive.useTwoPane ? (
            <View style={styles.twoPaneRow}>
              <View style={styles.twoPaneLeft}>{heroSection}</View>
              <View style={styles.twoPaneRight}>{authCardSection}</View>
            </View>
          ) : (
            <View style={styles.singleColumnWrap}>
              {heroSection}
              {authCardSection}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  flex: {
    flex: 1,
  },
  glowPink: {
    position: 'absolute',
    top: -60,
    alignSelf: 'center',
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: Colors.primary,
    opacity: 0.2,
  },
  glowCyan: {
    position: 'absolute',
    top: 180,
    right: -80,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: Colors.secondary,
    opacity: 0.12,
  },
  glowViolet: {
    position: 'absolute',
    bottom: 80,
    left: -90,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: Colors.tertiary,
    opacity: 0.16,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
  },
  scrollContentCentered: {
    justifyContent: 'center',
  },
  singleColumnWrap: {
    width: '100%',
    maxWidth: 480,
    alignItems: 'center',
  },
  twoPaneRow: {
    width: '100%',
    maxWidth: 1020,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 32,
  },
  twoPaneLeft: {
    flex: 1,
    alignItems: 'center',
  },
  twoPaneRight: {
    flex: 1,
    maxWidth: 460,
    alignItems: 'center',
  },
  heroColumn: {
    width: '100%',
    alignItems: 'center',
  },
  authColumn: {
    width: '100%',
    alignItems: 'center',
  },
  brandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: Radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
    maxWidth: '100%',
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.online,
    marginRight: 8,
  },
  brandPillText: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: '600',
    fontFamily: Fonts.body,
    flexShrink: 1,
  },
  heroContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerRing: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: 'rgba(0, 212, 255, 0.35)',
  },
  innerRing: {
    position: 'absolute',
    backgroundColor: 'rgba(225, 29, 116, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(225, 29, 116, 0.45)',
  },
  emblemCircle: {
    backgroundColor: Colors.surfaceLight,
    borderWidth: 2.5,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
    shadowColor: Colors.primary,
    shadowOpacity: 0.45,
    shadowRadius: 12,
  },
  emblemText: {
    color: Colors.textPrimary,
    fontWeight: '800',
    fontFamily: Fonts.display,
    letterSpacing: 1,
  },
  floatingNode: {
    position: 'absolute',
    backgroundColor: Colors.surface,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingNodeLabel: {
    color: Colors.textPrimary,
    fontWeight: '700',
    fontFamily: Fonts.display,
  },
  nodeOnlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: Colors.online,
    borderWidth: 2,
    borderColor: Colors.background,
  },
  headlinePrimary: {
    fontWeight: '800',
    color: Colors.textPrimary,
    fontFamily: Fonts.display,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  headlineAccent: {
    fontWeight: '800',
    color: Colors.primary,
    fontFamily: Fonts.display,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 8,
    marginBottom: 20,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 10,
    fontFamily: Fonts.body,
  },
  subtitleTwoPane: {
    marginBottom: 14,
  },
  authCard: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xxl,
    borderWidth: 1.2,
    borderColor: Colors.border,
    shadowColor: Colors.surfaceLowest,
    shadowOpacity: 0.4,
    shadowRadius: 14,
    elevation: 8,
  },
  inputLabel: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 10,
    fontFamily: Fonts.body,
  },
  phoneFieldWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceLight,
    borderRadius: 18,
    borderWidth: 1.2,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 18,
  },
  phoneFieldFocused: {
    borderColor: Colors.secondary,
  },
  countryBadge: {
    backgroundColor: Colors.surface,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginRight: 10,
  },
  countryCode: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  phoneInput: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 1.4,
    fontFamily: Fonts.mono,
    paddingVertical: 4,
  },
  phoneInputCompact: {
    fontSize: 16,
    letterSpacing: 1,
  },
  primaryButton: {
    minHeight: 54,
    borderRadius: Radii.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    shadowColor: Colors.primary,
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 4,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  primaryButtonText: {
    color: Colors.onPrimary,
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Fonts.display,
  },
  otpHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    gap: 10,
  },
  otpHeaderText: {
    flex: 1,
  },
  otpTitle: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Fonts.display,
  },
  otpSubtitle: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  cyanLink: {
    color: Colors.secondary,
    fontSize: 13,
    fontWeight: '700',
  },
  sandboxOtpBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.secondaryContainer,
    borderColor: Colors.secondary,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
    gap: 10,
  },
  sandboxOtpLabel: {
    color: Colors.onSecondaryContainer,
    fontSize: 11,
    fontWeight: '600',
  },
  sandboxOtpCode: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '800',
    fontFamily: Fonts.mono,
    letterSpacing: 2,
    marginTop: 2,
  },
  autofillPill: {
    backgroundColor: Colors.secondary,
    borderRadius: Radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  autofillPillText: {
    color: Colors.onSecondary,
    fontSize: 12,
    fontWeight: '800',
  },
  hiddenOtpInput: {
    position: 'absolute',
    opacity: 0,
    height: 1,
    width: 1,
  },
  otpBoxesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  otpBox: {
    flex: 1,
    borderRadius: 14,
    backgroundColor: Colors.surfaceLight,
    borderWidth: 1.2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpBoxFilled: {
    borderColor: Colors.primary,
  },
  otpBoxActive: {
    borderColor: Colors.secondary,
  },
  otpBoxText: {
    color: Colors.textPrimary,
    fontSize: 20,
    fontWeight: '700',
    fontFamily: Fonts.mono,
  },
  otpBoxTextSmall: {
    fontSize: 17,
  },
  otpBoxPlaceholder: {
    color: Colors.textMuted,
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  resendPrompt: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  resendCountdown: {
    color: Colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  errorText: {
    color: Colors.error,
    fontSize: 13,
    marginTop: 12,
    textAlign: 'center',
    fontWeight: '600',
  },
  trustRowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    width: '100%',
    maxWidth: 460,
    gap: 8,
    marginTop: 16,
  },
  trustPill: {
    flex: 1,
    minWidth: 100,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  trustPillCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 9,
    paddingHorizontal: 11,
  },
  trustIcon: {
    fontSize: 13,
    marginRight: 4,
  },
  trustLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  termsNote: {
    marginTop: 16,
    color: Colors.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    paddingHorizontal: 12,
    lineHeight: 18,
  },
});
