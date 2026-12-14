import React, {useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {Colors, Fonts, Radii} from '../theme/colors';
import {useResponsive} from '../theme/responsive';

export interface HostRegistrationPayload {
  fullName: string;
  gender: string;
  languages: string[];
  preferredTimeSlots: string;
}

interface HostPortalScreenProps {
  nickname: string;
  phoneNumber: string;
  gender?: string;
  languages: string[];
  preferredTimeSlots?: string | null;
  kycStatus?: 'NOT_SUBMITTED' | 'PENDING' | 'VERIFIED' | 'REJECTED' | null;
  isHostOnline: boolean;
  hostRatePerMinuteCoins?: number | null;
  hostPayoutPercentage?: number | null;
  earnedCoinsBalance: number;
  sandboxMode: boolean;
  onBack: () => void;
  onSubmitRegistration: (payload: HostRegistrationPayload) => Promise<void>;
  onToggleHostOnline: () => Promise<void>;
  onSandboxApproveHost: () => Promise<void>;
}

const GENDERS = ['Female', 'Male', 'Other'];

const LANGUAGES = [
  'Hindi',
  'English',
  'Marathi',
  'Tamil',
  'Telugu',
  'Bengali',
  'Punjabi',
  'Kannada',
];

const TIME_SLOTS = [
  {
    id: 'Morning (8 AM - 12 PM)',
    emoji: '🌅',
    title: 'Morning',
    hours: '8 AM – 12 PM',
  },
  {
    id: 'Afternoon (12 PM - 5 PM)',
    emoji: '☀️',
    title: 'Afternoon',
    hours: '12 PM – 5 PM',
  },
  {
    id: 'Evening (5 PM - 9 PM)',
    emoji: '🌆',
    title: 'Evening',
    hours: '5 PM – 9 PM',
  },
  {
    id: 'Late Night (9 PM - 1 AM)',
    emoji: '🌙',
    title: 'Late Night',
    hours: '9 PM – 1 AM',
  },
];

export function HostPortalScreen({
  nickname,
  phoneNumber,
  gender,
  languages,
  preferredTimeSlots,
  kycStatus,
  isHostOnline,
  hostRatePerMinuteCoins,
  hostPayoutPercentage,
  earnedCoinsBalance,
  sandboxMode,
  onBack,
  onSubmitRegistration,
  onToggleHostOnline,
  onSandboxApproveHost,
}: HostPortalScreenProps): React.JSX.Element {
  const responsive = useResponsive();
  const [fullName, setFullName] = useState(nickname || '');
  const [selectedGender, setSelectedGender] = useState(gender || '');
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(
    languages.length > 0 ? languages : ['Hindi'],
  );
  const [selectedSlots, setSelectedSlots] = useState<string[]>(() => {
    if (!preferredTimeSlots) {
      return [];
    }
    return preferredTimeSlots
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
  });
  const [submitting, setSubmitting] = useState(false);
  const [approvingDemo, setApprovingDemo] = useState(false);

  const isPending = kycStatus === 'PENDING';
  const isApproved = kycStatus === 'VERIFIED';

  const toggleLanguage = (lang: string) => {
    setSelectedLanguages(prev =>
      prev.includes(lang) ? prev.filter(item => item !== lang) : [...prev, lang],
    );
  };

  const toggleSlot = (slotId: string) => {
    setSelectedSlots(prev =>
      prev.includes(slotId)
        ? prev.filter(item => item !== slotId)
        : [...prev, slotId],
    );
  };

  const handleSubmit = async () => {
    const cleanName = fullName.trim();
    if (cleanName.length < 2) {
      Alert.alert(
        'Enter Your Name',
        'Please enter your name (at least 2 characters).',
      );
      return;
    }
    if (!selectedGender) {
      Alert.alert('Select Gender', 'Please select your gender to continue.');
      return;
    }
    if (selectedLanguages.length === 0) {
      Alert.alert(
        'Select Language',
        'Please pick at least one language you speak.',
      );
      return;
    }
    if (selectedSlots.length === 0) {
      Alert.alert(
        'Select Time Slot',
        'Please pick at least one time slot when you are available.',
      );
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitRegistration({
        fullName: cleanName,
        gender: selectedGender,
        languages: selectedLanguages,
        preferredTimeSlots: selectedSlots.join(', '),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoApprove = async () => {
    setApprovingDemo(true);
    try {
      await onSandboxApproveHost();
    } finally {
      setApprovingDemo(false);
    }
  };

  const slotRows =
    responsive.width < 340
      ? TIME_SLOTS.map(slot => [slot])
      : [TIME_SLOTS.slice(0, 2), TIME_SLOTS.slice(2, 4)];

  const personalFormFields = (
    <View style={styles.fieldGroup}>
      {/* 1. Name */}
      <Text style={styles.fieldLabel}>1. Your Name</Text>
      <TextInput
        testID="host_reg_name_input"
        style={styles.textInput}
        value={fullName}
        onChangeText={setFullName}
        placeholder="Enter your name"
        placeholderTextColor={Colors.textMuted}
        maxLength={50}
      />

      {/* 2. Verified Mobile Number (Read-only, wraps cleanly on narrow phones) */}
      <Text style={styles.fieldLabel}>2. Mobile Number</Text>
      <View style={styles.verifiedPhoneBox}>
        <Text style={styles.verifiedPhoneText} numberOfLines={1}>
          {phoneNumber || 'Logged-in Mobile Number'}
        </Text>
        <View style={styles.verifiedPill}>
          <Text style={styles.verifiedPillText}>✓ Already Verified</Text>
        </View>
      </View>

      {/* 3. Gender */}
      <Text style={styles.fieldLabel}>3. Gender</Text>
      <View style={styles.pillRow}>
        {GENDERS.map(option => {
          const active = selectedGender === option;
          return (
            <TouchableOpacity
              key={option}
              testID={`host_gender_${option.toLowerCase()}`}
              style={[styles.genderPill, active && styles.chipSelected]}
              onPress={() => setSelectedGender(option)}>
              <Text
                style={[styles.chipText, active && styles.chipTextSelected]}
                numberOfLines={1}>
                {option}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  const scheduleAndSubmitFields = (
    <View style={styles.fieldGroup}>
      {/* 4. Languages */}
      <Text style={styles.fieldLabel}>4. Languages You Speak</Text>
      <View style={styles.wrapGrid}>
        {LANGUAGES.map(lang => {
          const active = selectedLanguages.includes(lang);
          return (
            <TouchableOpacity
              key={lang}
              testID={`host_lang_${lang.toLowerCase()}`}
              style={[styles.langChip, active && styles.chipSelected]}
              onPress={() => toggleLanguage(lang)}>
              <Text
                style={[styles.chipText, active && styles.chipTextSelected]}>
                {lang}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* 5. Preferred Time Slot */}
      <Text style={styles.fieldLabel}>5. Preferred Time Slot</Text>
      <View style={styles.slotsStack}>
        {slotRows.map((row, rowIdx) => (
          <View key={rowIdx} style={styles.slotsRow}>
            {row.map(slot => {
              const active = selectedSlots.includes(slot.id);
              return (
                <TouchableOpacity
                  key={slot.id}
                  testID={`host_slot_${slot.title.toLowerCase().replace(/\s+/g, '_')}`}
                  style={[styles.slotCard, active && styles.slotCardSelected]}
                  onPress={() => toggleSlot(slot.id)}>
                  <Text style={styles.slotEmoji}>{slot.emoji}</Text>
                  <Text
                    style={[
                      styles.slotTitle,
                      active && styles.slotTitleSelected,
                    ]}
                    numberOfLines={1}>
                    {slot.title}
                  </Text>
                  <Text style={styles.slotHours} numberOfLines={1}>
                    {slot.hours}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </View>

      {/* Admin Pricing Info */}
      <View style={styles.adminPriceNote}>
        <Text style={styles.adminPriceTitle}>💰 Call Price & Host Payout</Text>
        <Text style={styles.adminPriceText}>
          No need to set a price — our Admin team decides your per-minute rate
          and payout when approving your host profile.
        </Text>
      </View>

      <TouchableOpacity
        testID="host_reg_submit_button"
        style={[styles.primaryBtn, submitting && styles.disabledBtn]}
        disabled={submitting}
        onPress={handleSubmit}>
        {submitting ? (
          <ActivityIndicator color={Colors.onPrimary} />
        ) : (
          <Text style={styles.primaryBtnText}>Submit Host Registration</Text>
        )}
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.root}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          testID="host_portal_back_button"
          style={styles.backBtn}
          onPress={onBack}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <View style={styles.topTitleWrap}>
          <Text style={styles.topTitle} numberOfLines={1}>
            Host Portal
          </Text>
          <Text style={styles.topSubtitle} numberOfLines={1}>
            {isApproved
              ? 'Approved Host Dashboard'
              : isPending
                ? 'Application Under Review'
                : 'Simple Host Registration'}
          </Text>
        </View>
        <View
          style={[
            styles.statusPill,
            isApproved
              ? styles.statusPillApproved
              : isPending
                ? styles.statusPillPending
                : styles.statusPillNew,
          ]}>
          <Text
            style={[
              styles.statusPillText,
              isApproved && styles.statusPillTextApproved,
            ]}
            numberOfLines={1}>
            {isApproved ? '✓ Approved' : isPending ? '⏳ Pending' : 'Register'}
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          {paddingHorizontal: responsive.horizontalPadding},
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        <View
          style={[
            styles.centeredContainer,
            {maxWidth: responsive.formMaxWidth, gap: responsive.sectionGap},
          ]}>
          {isPending ? (
            /* STATE B: SUBMITTED — WE WILL GET BACK TO YOU */
            <View
              style={
                responsive.useTwoPane ? styles.twoColLayout : styles.singleCol
              }>
              <View
                style={
                  responsive.useTwoPane ? styles.colHalf : styles.singleCol
                }>
                <View style={styles.pendingHeroCard}>
                  <View style={styles.pendingIconCircle}>
                    <Text style={styles.pendingIconText}>⏳</Text>
                  </View>
                  <Text style={styles.pendingTitle}>
                    We'll Get Back to You Soon!
                  </Text>
                  <Text style={styles.pendingSubtitle}>
                    Thank you for registering as a LetsConnect Host. Our Admin
                    team is reviewing your profile and will approve your account
                    & set your per-minute earning rate shortly.
                  </Text>
                </View>

                <TouchableOpacity
                  testID="pending_back_to_app_button"
                  style={styles.primaryBtn}
                  onPress={onBack}>
                  <Text style={styles.primaryBtnText}>Back to App</Text>
                </TouchableOpacity>

                {sandboxMode ? (
                  <View style={styles.sandboxAdminBox}>
                    <Text style={styles.sandboxAdminTitle}>
                      🧪 Sandbox Preview · Admin Action
                    </Text>
                    <Text style={styles.sandboxAdminSub}>
                      In production, Admin approves hosts from the Admin Panel
                      and assigns their rate. Tap below to preview the approved
                      Host Portal now.
                    </Text>
                    <TouchableOpacity
                      testID="sandbox_approve_host_button"
                      style={styles.sandboxApproveBtn}
                      disabled={approvingDemo}
                      onPress={handleDemoApprove}>
                      {approvingDemo ? (
                        <ActivityIndicator
                          size="small"
                          color={Colors.onSecondary}
                        />
                      ) : (
                        <Text style={styles.sandboxApproveBtnText}>
                          Simulate Admin Approval
                        </Text>
                      )}
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>

              <View
                style={
                  responsive.useTwoPane ? styles.colHalf : styles.singleCol
                }>
                <View
                  style={[
                    styles.summaryCard,
                    {padding: responsive.cardPadding},
                  ]}>
                  <Text style={styles.cardHeading}>Your Submitted Details</Text>
                  <SummaryRow label="Name" value={nickname || fullName} />
                  <SummaryRow
                    label="Mobile Number"
                    value={phoneNumber || 'Verified via OTP'}
                    badge="✓ Verified"
                  />
                  <SummaryRow
                    label="Gender"
                    value={gender || selectedGender || '—'}
                  />
                  <SummaryRow
                    label="Languages"
                    value={(languages.length > 0
                      ? languages
                      : selectedLanguages
                    ).join(', ')}
                  />
                  <SummaryRow
                    label="Time Slots"
                    value={preferredTimeSlots || selectedSlots.join(', ') || '—'}
                  />
                  <SummaryRow
                    label="Host Rate"
                    value="Decided by Admin on approval"
                  />
                </View>
              </View>
            </View>
          ) : isApproved ? (
            /* STATE C: APPROVED HOST DASHBOARD (ADMIN-MANAGED RATE) */
            <View
              style={
                responsive.useTwoPane ? styles.twoColLayout : styles.singleCol
              }>
              <View
                style={
                  responsive.useTwoPane ? styles.colHalf : styles.singleCol
                }>
                <View
                  style={[
                    styles.approvedHeroCard,
                    {padding: responsive.cardPadding},
                  ]}>
                  <View style={styles.approvedRow}>
                    <View style={styles.approvedCopy}>
                      <Text style={styles.approvedEyebrow}>
                        ✓ APPROVED HOST
                      </Text>
                      <Text style={styles.approvedTitle}>
                        {isHostOnline
                          ? 'You are Online for Calls'
                          : 'You are Currently Offline'}
                      </Text>
                      <Text style={styles.approvedSub}>
                        {isHostOnline
                          ? 'Callers can now see your profile and call you 1-on-1.'
                          : 'Turn on the switch whenever you are ready to receive calls.'}
                      </Text>
                    </View>
                    <Switch
                      testID="host_portal_online_switch"
                      value={isHostOnline}
                      onValueChange={onToggleHostOnline}
                      trackColor={{
                        false: Colors.surfaceLowest,
                        true: Colors.online,
                      }}
                      thumbColor={Colors.onPrimary}
                    />
                  </View>
                </View>

                <View
                  style={[
                    styles.rateInfoCard,
                    {padding: responsive.cardPadding},
                  ]}>
                  <Text style={styles.rateInfoLabel}>
                    ADMIN-ASSIGNED CALL RATE
                  </Text>
                  <Text style={styles.rateInfoValue}>
                    🪙 {hostRatePerMinuteCoins ?? 10} Coins / min ·{' '}
                    {Math.round(Number(hostPayoutPercentage ?? 60))}% Host Share
                  </Text>
                  <Text style={styles.rateInfoNote}>
                    Your call price and payout share are managed directly by the
                    LetsConnect Admin team.
                  </Text>
                </View>
              </View>

              <View
                style={
                  responsive.useTwoPane ? styles.colHalf : styles.singleCol
                }>
                <View
                  style={[
                    styles.summaryCard,
                    {padding: responsive.cardPadding},
                  ]}>
                  <Text style={styles.cardHeading}>Your Host Earnings</Text>
                  <Text style={styles.earningsBig}>
                    {earnedCoinsBalance} Coins (≈ ₹{earnedCoinsBalance})
                  </Text>
                  <Text style={styles.helperText}>
                    Earnings are credited automatically for every completed call
                    minute and virtual gift.
                  </Text>
                </View>

                <View
                  style={[
                    styles.summaryCard,
                    {padding: responsive.cardPadding},
                  ]}>
                  <Text style={styles.cardHeading}>Your Host Details</Text>
                  <SummaryRow label="Name" value={nickname} />
                  <SummaryRow
                    label="Mobile Number"
                    value={phoneNumber || 'Verified via OTP'}
                    badge="✓ Verified"
                  />
                  {gender ? <SummaryRow label="Gender" value={gender} /> : null}
                  <SummaryRow
                    label="Languages"
                    value={
                      languages.length > 0
                        ? languages.join(', ')
                        : 'Hindi, English'
                    }
                  />
                  {preferredTimeSlots ? (
                    <SummaryRow label="Time Slots" value={preferredTimeSlots} />
                  ) : null}
                </View>
              </View>
            </View>
          ) : (
            /* STATE A: SIMPLE HOST REGISTRATION FORM */
            <>
              <View
                style={[
                  styles.welcomeBanner,
                  {padding: responsive.cardPadding},
                ]}>
                <Text style={styles.welcomeTitle}>
                  Become a LetsConnect Host
                </Text>
                <Text style={styles.welcomeSubtitle}>
                  Register in 30 seconds. After you submit, our Admin team will
                  review your details, set your payout rate, and activate your
                  Host Portal.
                </Text>
              </View>

              {kycStatus === 'REJECTED' ? (
                <View style={styles.rejectedBanner}>
                  <Text style={styles.rejectedText}>
                    Your previous application was not approved. You can update
                    your details below and submit again.
                  </Text>
                </View>
              ) : null}

              {responsive.useTwoPane ? (
                <View style={styles.twoColLayout}>
                  <View
                    style={[
                      styles.formCard,
                      styles.colHalf,
                      {padding: responsive.cardPadding},
                    ]}>
                    {personalFormFields}
                  </View>
                  <View
                    style={[
                      styles.formCard,
                      styles.colHalf,
                      {padding: responsive.cardPadding},
                    ]}>
                    {scheduleAndSubmitFields}
                  </View>
                </View>
              ) : (
                <View
                  style={[styles.formCard, {padding: responsive.cardPadding}]}>
                  {personalFormFields}
                  {scheduleAndSubmitFields}
                </View>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function SummaryRow({
  label,
  value,
  badge,
}: {
  label: string;
  value: string;
  badge?: string;
}) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <View style={styles.summaryValueWrap}>
        <Text style={styles.summaryValue}>{value}</Text>
        {badge ? (
          <View style={styles.miniVerifiedBadge}>
            <Text style={styles.miniVerifiedText}>{badge}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surfaceLight,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  topTitleWrap: {
    flex: 1,
  },
  topTitle: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
    fontFamily: Fonts.display,
  },
  topSubtitle: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 1,
  },
  statusPill: {
    borderRadius: Radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
  },
  statusPillNew: {
    backgroundColor: Colors.secondaryContainer,
    borderColor: Colors.secondary,
  },
  statusPillPending: {
    backgroundColor: Colors.accentContainer,
    borderColor: Colors.accent,
  },
  statusPillApproved: {
    backgroundColor: Colors.onlineContainer,
    borderColor: Colors.online,
  },
  statusPillText: {
    color: Colors.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
  statusPillTextApproved: {
    color: Colors.onOnlineContainer,
  },
  content: {
    paddingTop: 16,
    paddingBottom: 36,
    alignItems: 'center',
  },
  centeredContainer: {
    width: '100%',
  },
  twoColLayout: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 18,
  },
  singleCol: {
    gap: 16,
  },
  colHalf: {
    flex: 1,
    gap: 16,
  },
  welcomeBanner: {
    backgroundColor: Colors.primary,
    borderRadius: Radii.xl,
    gap: 6,
  },
  welcomeTitle: {
    color: Colors.onPrimary,
    fontSize: 20,
    fontWeight: '800',
    fontFamily: Fonts.display,
  },
  welcomeSubtitle: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
    lineHeight: 19,
  },
  rejectedBanner: {
    backgroundColor: Colors.errorContainer,
    borderColor: Colors.busy,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  rejectedText: {
    color: Colors.onErrorContainer,
    fontSize: 12,
    lineHeight: 18,
  },
  formCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: Radii.xl,
    gap: 14,
  },
  fieldGroup: {
    gap: 12,
  },
  fieldLabel: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  textInput: {
    backgroundColor: Colors.surfaceLight,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: Colors.textPrimary,
    fontSize: 15,
    minHeight: 48,
  },
  verifiedPhoneBox: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceLight,
    borderColor: 'rgba(16, 185, 129, 0.5)',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  verifiedPhoneText: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    fontFamily: Fonts.mono,
    flexShrink: 1,
  },
  verifiedPill: {
    backgroundColor: Colors.onlineContainer,
    borderRadius: Radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  verifiedPillText: {
    color: Colors.onOnlineContainer,
    fontSize: 11,
    fontWeight: '800',
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  genderPill: {
    flex: 1,
    minHeight: 46,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceLight,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  wrapGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  langChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceLight,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipSelected: {
    backgroundColor: Colors.secondaryContainer,
    borderColor: Colors.secondary,
  },
  chipText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  chipTextSelected: {
    color: Colors.onSecondaryContainer,
    fontWeight: '700',
  },
  slotsStack: {
    gap: 10,
  },
  slotsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  slotCard: {
    flex: 1,
    backgroundColor: Colors.surfaceLight,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    gap: 3,
  },
  slotCardSelected: {
    backgroundColor: Colors.secondaryContainer,
    borderColor: Colors.secondary,
  },
  slotEmoji: {
    fontSize: 18,
  },
  slotTitle: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  slotTitleSelected: {
    color: Colors.onSecondaryContainer,
  },
  slotHours: {
    color: Colors.textSecondary,
    fontSize: 11,
  },
  adminPriceNote: {
    backgroundColor: Colors.surfaceLight,
    borderColor: Colors.accent,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 4,
    marginTop: 4,
  },
  adminPriceTitle: {
    color: Colors.accent,
    fontSize: 13,
    fontWeight: '700',
  },
  adminPriceText: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  primaryBtn: {
    minHeight: 52,
    borderRadius: Radii.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    marginTop: 4,
  },
  disabledBtn: {
    opacity: 0.6,
  },
  primaryBtnText: {
    color: Colors.onPrimary,
    fontSize: 15,
    fontWeight: '800',
  },
  pendingHeroCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.accent,
    borderWidth: 1.2,
    borderRadius: Radii.xl,
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  pendingIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Colors.accentContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingIconText: {
    fontSize: 30,
  },
  pendingTitle: {
    color: Colors.textPrimary,
    fontSize: 22,
    fontWeight: '800',
    fontFamily: Fonts.display,
    textAlign: 'center',
  },
  pendingSubtitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
  summaryCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: Radii.xl,
    gap: 10,
  },
  cardHeading: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Fonts.display,
    marginBottom: 2,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
    gap: 12,
  },
  summaryLabel: {
    color: Colors.textSecondary,
    fontSize: 13,
    width: '38%',
  },
  summaryValueWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    justifyContent: 'flex-end',
  },
  summaryValue: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'right',
    flexShrink: 1,
  },
  miniVerifiedBadge: {
    backgroundColor: Colors.onlineContainer,
    borderRadius: Radii.pill,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  miniVerifiedText: {
    color: Colors.onOnlineContainer,
    fontSize: 10,
    fontWeight: '800',
  },
  sandboxAdminBox: {
    backgroundColor: Colors.surface,
    borderColor: Colors.secondary,
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 8,
  },
  sandboxAdminTitle: {
    color: Colors.secondary,
    fontSize: 13,
    fontWeight: '700',
  },
  sandboxAdminSub: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  sandboxApproveBtn: {
    minHeight: 46,
    borderRadius: Radii.pill,
    backgroundColor: Colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  sandboxApproveBtnText: {
    color: Colors.onSecondary,
    fontSize: 13,
    fontWeight: '800',
  },
  approvedHeroCard: {
    backgroundColor: Colors.primary,
    borderRadius: Radii.xl,
  },
  approvedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  approvedCopy: {
    flex: 1,
    gap: 4,
  },
  approvedEyebrow: {
    color: Colors.onPrimary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  approvedTitle: {
    color: Colors.onPrimary,
    fontSize: 19,
    fontWeight: '800',
    fontFamily: Fonts.display,
  },
  approvedSub: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 12,
    lineHeight: 18,
  },
  rateInfoCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.accent,
    borderWidth: 1,
    borderRadius: Radii.xl,
    gap: 6,
  },
  rateInfoLabel: {
    color: Colors.accent,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  rateInfoValue: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
    fontFamily: Fonts.mono,
  },
  rateInfoNote: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  earningsBig: {
    color: Colors.online,
    fontSize: 22,
    fontWeight: '800',
    fontFamily: Fonts.mono,
  },
  helperText: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
});
