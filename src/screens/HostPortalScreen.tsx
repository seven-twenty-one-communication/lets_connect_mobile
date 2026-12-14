import React, {useState} from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {extractApiError} from '../api/client';
import {IS_PROD} from '../config/env';
import {useApp} from '../state/AppContext';
import {MidnightColors, Radii} from '../theme/colors';
import {useResponsive} from '../theme/responsive';

const GENDERS = ['Female', 'Male', 'Other'];
const HOST_LANGUAGES = [
  'Hindi',
  'English',
  'Marathi',
  'Tamil',
  'Telugu',
  'Bengali',
  'Kannada',
  'Gujarati',
];
const TIME_SLOTS = [
  {id: 'Morning', label: 'Morning', sub: '6 AM – 12 PM'},
  {id: 'Afternoon', label: 'Afternoon', sub: '12 PM – 5 PM'},
  {id: 'Evening', label: 'Evening', sub: '5 PM – 10 PM'},
  {id: 'Late Night', label: 'Late Night', sub: '10 PM – 4 AM'},
];

export const HostPortalScreen: React.FC = () => {
  const {
    me,
    wallet,
    runtimeConfig,
    setShowHostPortal,
    applyHost,
    devApproveHost,
    toggleHostOnline,
    showAlert,
  } = useApp();
  const r = useResponsive();

  const [fullName, setFullName] = useState(me?.nickname || '');
  const [gender, setGender] = useState('Female');
  const [languages, setLanguages] = useState<string[]>(me?.preferredLanguages?.length ? me.preferredLanguages : ['Hindi']);
  const [slots, setSlots] = useState<string[]>(['Evening', 'Late Night']);
  const [submitting, setSubmitting] = useState(false);

  const toggleItem = (arr: string[], setArr: (v: string[]) => void, val: string) => {
    setArr(arr.includes(val) ? arr.filter(x => x !== val) : [...arr, val]);
  };

  const kyc = me?.kycStatus || 'NOT_SUBMITTED';
  const statusPillLabel =
    kyc === 'VERIFIED' ? '✓ Approved' : kyc === 'PENDING' ? '⏳ Pending' : 'Register';

  const handleSubmit = async () => {
    if (fullName.trim().length < 2) {
      showAlert('Please enter your full name (at least 2 characters).');
      return;
    }
    if (languages.length === 0 || slots.length === 0) {
      showAlert('Select at least one language and one time slot.');
      return;
    }
    setSubmitting(true);
    try {
      await applyHost({
        fullName: fullName.trim(),
        gender,
        languages,
        preferredTimeSlots: slots,
      });
    } catch (e) {
      showAlert(extractApiError(e, 'Unable to submit host application'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.root}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Pressable
          testID="host_portal_back_button"
          onPress={() => setShowHostPortal(false)}
          style={styles.backBtn}>
          <MaterialIcons name="arrow-back" size={22} color={MidnightColors.textPrimary} />
        </Pressable>
        <View style={{flex: 1}}>
          <Text style={styles.topTitle}>Host Portal</Text>
          <Text style={styles.topSub}>
            {kyc === 'VERIFIED'
              ? 'Manage your availability & earnings'
              : kyc === 'PENDING'
              ? 'Application under admin review'
              : 'Apply to become a paid listener'}
          </Text>
        </View>
        <View style={[styles.statusBadge, kyc === 'VERIFIED' && styles.statusBadgeOk]}>
          <Text style={[styles.statusBadgeText, kyc === 'VERIFIED' && {color: MidnightColors.onOnlineContainer}]}>
            {statusPillLabel}
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.body,
          {padding: r.padding, maxWidth: r.formMaxWidth, alignSelf: 'center', width: '100%'},
        ]}>
        {(kyc === 'NOT_SUBMITTED' || kyc === 'REJECTED') ? (
          <>
            {kyc === 'REJECTED' ? (
              <View style={styles.rejectedBanner}>
                <Text style={styles.rejectedText}>
                  Your previous application was declined. Update your details and re-apply.
                </Text>
              </View>
            ) : (
              <View style={styles.welcomeBanner}>
                <MaterialIcons name="headphones" size={22} color={MidnightColors.secondary} />
                <Text style={styles.welcomeText}>
                  Listen with empathy, set your schedule, and earn for every connected minute.
                </Text>
              </View>
            )}

            <View style={[styles.formGrid, r.useTwoPane && {flexDirection: 'row', gap: 16}]}>
              <View style={[styles.card, r.useTwoPane && {flex: 1}]}>
                <Text style={styles.label}>Full Name</Text>
                <TextInput
                  testID="host_reg_name_input"
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Your display or full name"
                  placeholderTextColor={MidnightColors.textMuted}
                  style={styles.input}
                />

                <Text style={[styles.label, {marginTop: 14}]}>Verified Mobile</Text>
                <View style={styles.verifiedBox}>
                  <MaterialIcons name="verified" size={16} color={MidnightColors.online} />
                  <Text style={styles.verifiedText}>{me?.phoneNumber || '+91 —'}</Text>
                </View>

                <Text style={[styles.label, {marginTop: 14}]}>Gender</Text>
                <View style={styles.rowWrap}>
                  {GENDERS.map(g => (
                    <Pressable
                      key={g}
                      testID={`host_gender_${g}`}
                      onPress={() => setGender(g)}
                      style={[styles.pill, gender === g && styles.pillActive]}>
                      <Text style={[styles.pillText, gender === g && styles.pillActiveText]}>{g}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={[styles.card, r.useTwoPane && {flex: 1}]}>
                <Text style={styles.label}>Languages Spoken</Text>
                <View style={styles.rowWrap}>
                  {HOST_LANGUAGES.map(l => {
                    const active = languages.includes(l);
                    return (
                      <Pressable
                        key={l}
                        testID={`host_lang_${l}`}
                        onPress={() => toggleItem(languages, setLanguages, l)}
                        style={[styles.pill, active && styles.pillCyan]}>
                        <Text style={[styles.pillText, active && {color: MidnightColors.onSecondaryContainer}]}>
                          {l}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={[styles.label, {marginTop: 14}]}>Preferred Time Slots</Text>
                <View style={styles.slotGrid}>
                  {TIME_SLOTS.map(slot => {
                    const active = slots.includes(slot.id);
                    return (
                      <Pressable
                        key={slot.id}
                        testID={`host_slot_${slot.id}`}
                        onPress={() => toggleItem(slots, setSlots, slot.id)}
                        style={[styles.slotCard, active && styles.slotCardActive]}>
                        <Text style={styles.slotTitle}>{slot.label}</Text>
                        <Text style={styles.slotSub}>{slot.sub}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>

            <View style={styles.pricingNote}>
              <MaterialIcons name="monetization-on" size={16} color={MidnightColors.accent} />
              <Text style={styles.pricingNoteText}>
                Call rate & host payout percentage are assigned by the Admin team after review.
              </Text>
            </View>

            <Pressable
              testID="host_reg_submit_button"
              onPress={handleSubmit}
              disabled={submitting}
              style={styles.submitBtn}>
              {submitting ? (
                <ActivityIndicator color={MidnightColors.onPrimary} />
              ) : (
                <Text style={styles.submitBtnText}>Submit Host Application</Text>
              )}
            </Pressable>
          </>
        ) : kyc === 'PENDING' ? (
          <View style={styles.pendingWrap}>
            <View style={styles.pendingHero}>
              <MaterialIcons name="hourglass-empty" size={38} color={MidnightColors.accent} />
              <Text style={styles.pendingTitle}>Application Under Review</Text>
              <Text style={styles.pendingSub}>
                Our moderation team is verifying your host profile. You will be notified once approved.
              </Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.label}>Submitted Details</Text>
              <Text style={styles.detailRow}>Languages: {(me?.preferredLanguages || []).join(', ')}</Text>
              <Text style={styles.detailRow}>
                Slots: {(me?.preferredTimeSlots || ['Evening', 'Late Night']).join(', ')}
              </Text>
            </View>

            <Pressable onPress={() => setShowHostPortal(false)} style={styles.secondaryBtn}>
              <Text style={styles.secondaryBtnText}>Back to App</Text>
            </Pressable>

            {!IS_PROD && runtimeConfig.sandboxMode ? (
              <Pressable
                testID="sandbox_approve_host_button"
                onPress={devApproveHost}
                style={styles.devApproveBtn}>
                <Text style={styles.devApproveText}>Simulate Admin Approval (DEV/QA)</Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <View style={styles.pendingWrap}>
            <View style={styles.onlineCard}>
              <View style={{flex: 1}}>
                <Text style={styles.onlineTitle}>
                  {me?.isHostOnline ? 'You are Online' : 'You are Offline'}
                </Text>
                <Text style={styles.onlineSub}>
                  {me?.isHostOnline
                    ? 'Callers can discover and call you right now.'
                    : 'Toggle on to start receiving paid voice calls.'}
                </Text>
              </View>
              <Switch
                testID="host_portal_online_switch"
                value={Boolean(me?.isHostOnline)}
                onValueChange={toggleHostOnline}
                trackColor={{false: MidnightColors.surfaceLowest, true: MidnightColors.online}}
                thumbColor={MidnightColors.onPrimary}
              />
            </View>

            <View style={[styles.formGrid, r.useTwoPane && {flexDirection: 'row', gap: 16}]}>
              <View style={[styles.card, r.useTwoPane && {flex: 1}]}>
                <Text style={styles.label}>Admin-Assigned Rate & Share</Text>
                <Text style={styles.metricValue}>
                  {me?.hostRatePerMinuteCoins ?? 20} coins/min
                </Text>
                <Text style={styles.detailRow}>
                  Host Payout Share: {me?.hostPayoutPercentage ?? 60}%
                </Text>
              </View>

              <View style={[styles.card, r.useTwoPane && {flex: 1}]}>
                <Text style={styles.label}>Host Earnings</Text>
                <Text style={[styles.metricValue, {color: MidnightColors.online}]}>
                  {wallet.earnedCoinsBalance} coins (≈ ₹{wallet.earnedCoinsBalance})
                </Text>
                <Text style={styles.detailRow}>Withdraw anytime from the Me tab.</Text>
              </View>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: MidnightColors.background},
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: MidnightColors.surface,
    borderBottomWidth: 1,
    borderBottomColor: MidnightColors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  backBtn: {width: 40, height: 40, alignItems: 'center', justifyContent: 'center'},
  topTitle: {color: MidnightColors.textPrimary, fontSize: 18, fontWeight: '800'},
  topSub: {color: MidnightColors.textSecondary, fontSize: 12},
  statusBadge: {
    backgroundColor: MidnightColors.surfaceLight,
    borderRadius: Radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  statusBadgeOk: {backgroundColor: MidnightColors.onlineContainer},
  statusBadgeText: {color: MidnightColors.accent, fontSize: 11, fontWeight: '700'},
  body: {gap: 16, paddingBottom: 36},
  welcomeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: MidnightColors.secondaryContainer,
    borderWidth: 1,
    borderColor: MidnightColors.secondary,
    borderRadius: Radii.lg,
    padding: 14,
  },
  welcomeText: {flex: 1, color: MidnightColors.onSecondaryContainer, fontSize: 13, fontWeight: '600'},
  rejectedBanner: {
    backgroundColor: MidnightColors.errorContainer,
    borderRadius: Radii.lg,
    padding: 14,
  },
  rejectedText: {color: MidnightColors.onErrorContainer, fontSize: 13, fontWeight: '600'},
  formGrid: {gap: 14},
  card: {
    backgroundColor: MidnightColors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: MidnightColors.border,
    padding: 16,
  },
  label: {color: MidnightColors.textSecondary, fontSize: 12, fontWeight: '700', marginBottom: 8},
  input: {
    backgroundColor: MidnightColors.surfaceLight,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: MidnightColors.border,
    color: MidnightColors.textPrimary,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 14,
  },
  verifiedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: MidnightColors.surfaceLowest,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: MidnightColors.online,
    paddingHorizontal: 14,
    height: 46,
  },
  verifiedText: {color: MidnightColors.textPrimary, fontFamily: 'monospace', fontSize: 14},
  rowWrap: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  pill: {
    backgroundColor: MidnightColors.surfaceLight,
    borderWidth: 1,
    borderColor: MidnightColors.border,
    borderRadius: Radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  pillActive: {backgroundColor: MidnightColors.primary, borderColor: MidnightColors.primary},
  pillCyan: {backgroundColor: MidnightColors.secondaryContainer, borderColor: MidnightColors.secondary},
  pillText: {color: MidnightColors.textSecondary, fontSize: 12, fontWeight: '600'},
  pillActiveText: {color: MidnightColors.onPrimary},
  slotGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  slotCard: {
    width: '48%',
    backgroundColor: MidnightColors.surfaceLight,
    borderWidth: 1,
    borderColor: MidnightColors.border,
    borderRadius: Radii.md,
    padding: 10,
  },
  slotCardActive: {
    backgroundColor: MidnightColors.secondaryContainer,
    borderColor: MidnightColors.secondary,
  },
  slotTitle: {color: MidnightColors.textPrimary, fontSize: 13, fontWeight: '700'},
  slotSub: {color: MidnightColors.textSecondary, fontSize: 11, marginTop: 2},
  pricingNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: MidnightColors.accentContainer,
    borderRadius: Radii.md,
    padding: 12,
  },
  pricingNoteText: {flex: 1, color: MidnightColors.onAccentContainer, fontSize: 12},
  submitBtn: {
    backgroundColor: MidnightColors.primary,
    borderRadius: Radii.pill,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: {color: MidnightColors.onPrimary, fontSize: 15, fontWeight: '700'},
  pendingWrap: {gap: 14},
  pendingHero: {
    backgroundColor: MidnightColors.surface,
    borderWidth: 1,
    borderColor: MidnightColors.accent,
    borderRadius: Radii.xl,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  pendingTitle: {color: MidnightColors.textPrimary, fontSize: 19, fontWeight: '800'},
  pendingSub: {color: MidnightColors.textSecondary, fontSize: 13, textAlign: 'center'},
  detailRow: {color: MidnightColors.textPrimary, fontSize: 13, marginTop: 4},
  secondaryBtn: {
    backgroundColor: MidnightColors.surfaceLight,
    borderRadius: Radii.pill,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {color: MidnightColors.textPrimary, fontWeight: '700'},
  devApproveBtn: {
    backgroundColor: MidnightColors.secondaryContainer,
    borderColor: MidnightColors.secondary,
    borderWidth: 1,
    borderRadius: Radii.pill,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  devApproveText: {color: MidnightColors.onSecondaryContainer, fontWeight: '700'},
  onlineCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: MidnightColors.surface,
    borderWidth: 1,
    borderColor: MidnightColors.online,
    borderRadius: Radii.xl,
    padding: 18,
  },
  onlineTitle: {color: MidnightColors.textPrimary, fontSize: 17, fontWeight: '800'},
  onlineSub: {color: MidnightColors.textSecondary, fontSize: 12, marginTop: 2},
  metricValue: {
    color: MidnightColors.accent,
    fontFamily: 'monospace',
    fontSize: 20,
    fontWeight: '800',
    marginTop: 4,
  },
});
