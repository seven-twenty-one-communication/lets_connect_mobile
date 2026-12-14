import React, {useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {type CoinPack, type WalletTransaction} from '../api/client';
import {Colors, Fonts, Radii} from '../theme/colors';
import {useResponsive} from '../theme/responsive';

interface WalletProfileScreenProps {
  nickname: string;
  languages: string[];
  role: 'USER' | 'LISTENER' | 'ADMIN';
  kycStatus?: 'NOT_SUBMITTED' | 'PENDING' | 'VERIFIED' | 'REJECTED' | null;
  isHostOnline: boolean;
  sandboxMode: boolean;
  mockPayments: boolean;
  coinBalance: number;
  earnedCoinsBalance: number;
  packages: CoinPack[];
  transactions: WalletTransaction[];
  onPurchasePack: (pack: CoinPack, method: string) => Promise<void>;
  onUpdateProfile: (nickname: string, languages: string[]) => Promise<void>;
  onOpenHostPortal: () => void;
  onSignOut: () => Promise<void>;
}

const HELPLINES = [
  {
    name: 'KIRAN Mental Health Helpline',
    phone: '1800-599-0019',
    hours: '24/7 Toll-Free',
  },
  {
    name: 'Tele-MANAS National Helpline',
    phone: '14416 / 1800-891-4416',
    hours: '24/7 Multilingual',
  },
  {
    name: 'AASRA Crisis Support',
    phone: '+91-9820466726',
    hours: '24/7 Confidential',
  },
];

const ALL_LANGUAGES = [
  'Hindi',
  'English',
  'Marathi',
  'Tamil',
  'Telugu',
  'Bengali',
];

const PAYMENT_METHODS = ['UPI Sandbox', 'Card Sandbox', 'Play Billing'];

export function WalletProfileScreen({
  nickname,
  languages,
  role,
  kycStatus,
  isHostOnline,
  sandboxMode,
  mockPayments,
  coinBalance,
  earnedCoinsBalance,
  packages,
  transactions,
  onPurchasePack,
  onUpdateProfile,
  onOpenHostPortal,
  onSignOut,
}: WalletProfileScreenProps): React.JSX.Element {
  const responsive = useResponsive();
  const [showRechargeModal, setShowRechargeModal] = useState(false);
  const [showHelplinesModal, setShowHelplinesModal] = useState(false);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);

  const [selectedPayMethod, setSelectedPayMethod] = useState(PAYMENT_METHODS[0]);
  const [purchasingProductId, setPurchasingProductId] = useState<string | null>(
    null,
  );

  // Edit profile form state
  const [editName, setEditName] = useState(nickname);
  const [editLangs, setEditLangs] = useState<string[]>(
    languages.length > 0 ? languages : ['Hindi', 'English'],
  );
  const [savingProfile, setSavingProfile] = useState(false);

  const initials =
    nickname
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(p => p[0]?.toUpperCase() ?? '')
      .join('') || 'LC';

  const handlePackBuy = async (pack: CoinPack) => {
    if (!mockPayments) {
      Alert.alert(
        'In-App Purchase',
        `Connect Google Play / Apple IAP for ${pack.productId} (₹${pack.priceInInr}).`,
      );
      return;
    }
    setPurchasingProductId(pack.productId);
    try {
      await onPurchasePack(pack, selectedPayMethod);
      setShowRechargeModal(false);
    } finally {
      setPurchasingProductId(null);
    }
  };

  const handleSaveProfile = async () => {
    const trimmed = editName.trim();
    if (trimmed.length < 2) {
      Alert.alert('Invalid Nickname', 'Please enter at least 2 characters.');
      return;
    }
    setSavingProfile(true);
    try {
      await onUpdateProfile(trimmed, editLangs);
      setShowEditProfileModal(false);
    } finally {
      setSavingProfile(false);
    }
  };

  const primaryCards = (
    <View style={styles.columnStack}>
      {/* User Identity Card */}
      <View style={[styles.identityCard, {padding: responsive.cardPadding}]}>
        <View style={styles.identityLeft}>
          <View
            style={[
              styles.avatarRing,
              responsive.isSmallPhone && styles.avatarRingSmall,
            ]}>
            <Text style={styles.avatarInitials}>{initials}</Text>
            <View style={styles.onlineIndicator} />
          </View>
          <View style={styles.identityMeta}>
            <Text style={styles.userName} numberOfLines={1}>
              {nickname}
            </Text>
            <Text style={styles.userLanguages} numberOfLines={2}>
              {languages.length > 0 ? languages.join(', ') : 'Hindi, English'}
            </Text>
            <Text style={styles.memberBadge}>
              {role === 'LISTENER' ? 'Companion Host' : 'Member since 2026'}
            </Text>
          </View>
          <TouchableOpacity
            testID="edit_profile_button"
            style={styles.editBtn}
            onPress={() => {
              setEditName(nickname);
              setEditLangs(
                languages.length > 0 ? languages : ['Hindi', 'English'],
              );
              setShowEditProfileModal(true);
            }}>
            <Text style={styles.editBtnText}>Edit</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Wallet Summary Card */}
      <View style={[styles.walletCard, {padding: responsive.cardPadding}]}>
        <View style={styles.walletHeader}>
          <Text style={styles.walletLabel}>🪙 My Wallet</Text>
          <Text style={styles.cyanMeta}>
            {mockPayments ? 'Sandbox Checkout Active' : 'Instant Top-up'}
          </Text>
        </View>

        <View style={styles.walletBalanceRow}>
          <View style={styles.flexGrowMin}>
            <Text
              style={[
                styles.walletBalance,
                responsive.isSmallPhone && styles.walletBalanceSmall,
              ]}>
              {coinBalance} Coins
            </Text>
            <Text style={styles.walletSubtext}>
              Available for 1-on-1 voice calls & gifts
            </Text>
          </View>
          <TouchableOpacity
            testID="wallet_recharge_button"
            style={styles.rechargeBtn}
            onPress={() => setShowRechargeModal(true)}>
            <Text style={styles.rechargeBtnText}>+ Recharge</Text>
          </TouchableOpacity>
        </View>

        {/* Host Earned Balance Sub-panel */}
        <View style={styles.earnedBox}>
          <View style={styles.flexGrowMin}>
            <Text style={styles.earnedLabel}>Host Earned Coins (60% Share)</Text>
            <Text style={styles.earnedValue}>
              {earnedCoinsBalance} Coins (≈ ₹{earnedCoinsBalance})
            </Text>
          </View>
          <TouchableOpacity
            style={styles.payoutBtn}
            onPress={() =>
              Alert.alert(
                'UPI Payout (MVP Sandbox)',
                earnedCoinsBalance >= 100
                  ? `Eligible balance: ₹${earnedCoinsBalance}. Payout settlement will connect to RazorpayX/UPI when production keys are added.`
                  : 'Earn at least 100 coins from calls or gifts to request a UPI payout.',
              )
            }>
            <Text style={styles.payoutBtnText}>UPI Payout</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Simple Host Portal Entry Card */}
      <TouchableOpacity
        testID="open_host_portal_card"
        style={styles.hostCard}
        activeOpacity={0.88}
        onPress={onOpenHostPortal}>
        <View style={[styles.hostBanner, {padding: responsive.cardPadding}]}>
          <View style={styles.hostBannerCopy}>
            <Text style={styles.hostEyebrow}>
              {kycStatus === 'VERIFIED'
                ? isHostOnline
                  ? '● ONLINE HOST'
                  : '✓ APPROVED HOST'
                : kycStatus === 'PENDING'
                  ? '⏳ APPLICATION UNDER REVIEW'
                  : 'EARN FROM HOME'}
            </Text>
            <Text style={styles.hostTitle}>
              {kycStatus === 'VERIFIED'
                ? 'Open Host Portal'
                : kycStatus === 'PENDING'
                  ? 'Host Application Pending'
                  : 'Become a LetsConnect Host'}
            </Text>
            <Text style={styles.hostSubtitle}>
              {kycStatus === 'VERIFIED'
                ? 'Manage availability & view your Admin-assigned rate.'
                : kycStatus === 'PENDING'
                  ? "We'll get back to you once Admin approves your profile."
                  : 'Simple 4-step registration · Admin sets your call rate.'}
            </Text>
          </View>
          <View style={styles.applyPill}>
            <Text style={styles.applyPillText}>
              {kycStatus === 'VERIFIED'
                ? 'Open →'
                : kycStatus === 'PENDING'
                  ? 'View →'
                  : 'Register →'}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    </View>
  );

  const secondaryColumn = (
    <View style={styles.columnStack}>
      {/* Coin Ledger */}
      <Text style={styles.sectionTitle}>Coin Ledger</Text>
      {transactions.length === 0 ? (
        <View style={styles.emptyLedgerCard}>
          <Text style={styles.emptyLedgerText}>
            Tap "+ Recharge" above to top up coins via Dummy Checkout or start a
            1-on-1 call to see real transactions appear here.
          </Text>
        </View>
      ) : (
        transactions.slice(0, 12).map(tx => (
          <View key={tx.id} style={styles.txRow}>
            <View style={styles.txInfo}>
              <Text style={styles.txTitle}>{tx.description || tx.type}</Text>
              <Text style={styles.txDate}>
                {tx.type} · Bal: {tx.balanceAfter}
              </Text>
            </View>
            <Text
              style={[
                styles.txAmount,
                {color: tx.amount >= 0 ? Colors.online : Colors.busy},
              ]}>
              {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
            </Text>
          </View>
        ))
      )}

      {/* Safety & Sign Out */}
      <TouchableOpacity
        testID="helplines_button"
        style={styles.helplineBtn}
        onPress={() => setShowHelplinesModal(true)}>
        <Text style={styles.helplineBtnText} numberOfLines={2}>
          🛡️ 24/7 National Support Helplines (India)
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        testID="sign_out_button"
        style={styles.signOutBtn}
        onPress={onSignOut}>
        <Text style={styles.signOutBtnText}>Sign Out</Text>
      </TouchableOpacity>
    </View>
  );

  const modalBackdropStyle = [
    styles.modalBackdrop,
    responsive.isTabletModal && styles.modalBackdropTablet,
  ];

  const modalSheetStyle = [
    styles.modalSheet,
    responsive.isTabletModal
      ? {
          width: responsive.modalMaxWidth,
          borderRadius: 24,
          borderWidth: 1,
        }
      : styles.modalSheetPhone,
  ];

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {paddingHorizontal: responsive.horizontalPadding},
        ]}
        showsVerticalScrollIndicator={false}>
        <View
          style={[
            styles.pageInner,
            {maxWidth: responsive.contentMaxWidth},
          ]}>
          <View style={styles.headerRow}>
            <Text
              style={[
                styles.screenTitle,
                responsive.isSmallPhone && styles.screenTitleSmall,
              ]}>
              My Profile & Wallet
            </Text>
            {sandboxMode ? (
              <View style={styles.sandboxBadge}>
                <Text style={styles.sandboxBadgeText}>🧪 Sandbox</Text>
              </View>
            ) : null}
          </View>

          {responsive.useTwoPane ? (
            <View style={styles.tabletDashboard}>
              <View style={styles.tabletColumn}>{primaryCards}</View>
              <View style={styles.tabletColumn}>{secondaryColumn}</View>
            </View>
          ) : (
            <View style={styles.singleColumn}>
              {primaryCards}
              {secondaryColumn}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Recharge Coin Packs Modal (Centered Card on Tablets, Scrollable Sheet on Phones) */}
      <Modal
        visible={showRechargeModal}
        transparent
        animationType={responsive.isTabletModal ? 'fade' : 'slide'}
        onRequestClose={() => setShowRechargeModal(false)}>
        <View style={modalBackdropStyle}>
          <View style={modalSheetStyle}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.modalScrollInner}>
              <Text style={styles.modalTitle}>Recharge Calling Coins</Text>
              <Text style={styles.modalSubtitle}>
                Current balance: {coinBalance} Coins
                {mockPayments
                  ? ' · Dummy Payment Sandbox (No real charge)'
                  : ''}
              </Text>

              {mockPayments ? (
                <View style={styles.payMethodRow}>
                  {PAYMENT_METHODS.map(method => {
                    const active = selectedPayMethod === method;
                    return (
                      <TouchableOpacity
                        key={method}
                        style={[
                          styles.payMethodPill,
                          active && styles.payMethodPillActive,
                        ]}
                        onPress={() => setSelectedPayMethod(method)}>
                        <Text
                          style={[
                            styles.payMethodText,
                            active && styles.payMethodTextActive,
                          ]}>
                          {method}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : null}

              {packages.length === 0 ? (
                <Text style={styles.emptyLedgerText}>
                  Coin packs load directly from /api/v1/me/wallet/packages once
                  connected to your backend.
                </Text>
              ) : (
                packages.map(pack => {
                  const isBusy = purchasingProductId === pack.productId;
                  return (
                    <View key={pack.id} style={styles.packCard}>
                      <View style={styles.packInfo}>
                        <Text style={styles.packTitle}>{pack.title}</Text>
                        <Text style={styles.packCoins}>
                          {pack.coinAmount + pack.bonusCoins} Coins
                          {pack.bonusCoins > 0
                            ? ` (+${pack.bonusCoins} bonus)`
                            : ''}
                        </Text>
                      </View>
                      <TouchableOpacity
                        testID={`buy_pack_${pack.productId}`}
                        style={styles.buyBtn}
                        disabled={purchasingProductId !== null}
                        onPress={() => handlePackBuy(pack)}>
                        {isBusy ? (
                          <ActivityIndicator
                            size="small"
                            color={Colors.onPrimary}
                          />
                        ) : (
                          <Text style={styles.buyBtnText}>
                            ₹{pack.priceInInr}
                          </Text>
                        )}
                      </TouchableOpacity>
                    </View>
                  );
                })
              )}

              <TouchableOpacity
                style={styles.closeModalBtn}
                onPress={() => setShowRechargeModal(false)}>
                <Text style={styles.closeModalText}>Close</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Edit Profile Modal */}
      <Modal
        visible={showEditProfileModal}
        transparent
        animationType={responsive.isTabletModal ? 'fade' : 'slide'}
        onRequestClose={() => setShowEditProfileModal(false)}>
        <View style={modalBackdropStyle}>
          <View style={modalSheetStyle}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.modalScrollInner}>
              <Text style={styles.modalTitle}>Edit Anonymous Profile</Text>
              <Text style={styles.inputLabel}>Display Nickname</Text>
              <TextInput
                testID="edit_nickname_input"
                style={styles.textInput}
                value={editName}
                onChangeText={setEditName}
                placeholder="Your anonymous nickname"
                placeholderTextColor={Colors.textMuted}
                maxLength={40}
              />

              <Text style={styles.inputLabel}>Preferred Languages</Text>
              <View style={styles.langGrid}>
                {ALL_LANGUAGES.map(lang => {
                  const selected = editLangs.includes(lang);
                  return (
                    <TouchableOpacity
                      key={lang}
                      style={[
                        styles.langChip,
                        selected && styles.langChipSelected,
                      ]}
                      onPress={() => {
                        setEditLangs(prev =>
                          prev.includes(lang)
                            ? prev.filter(l => l !== lang)
                            : [...prev, lang],
                        );
                      }}>
                      <Text
                        style={[
                          styles.langChipText,
                          selected && styles.langChipTextSelected,
                        ]}>
                        {lang}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TouchableOpacity
                testID="save_profile_button"
                style={styles.primaryModalBtn}
                disabled={savingProfile}
                onPress={handleSaveProfile}>
                {savingProfile ? (
                  <ActivityIndicator color={Colors.onPrimary} />
                ) : (
                  <Text style={styles.primaryModalBtnText}>Save Profile</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.closeModalBtn}
                onPress={() => setShowEditProfileModal(false)}>
                <Text style={styles.closeModalText}>Cancel</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Support Helplines Modal */}
      <Modal
        visible={showHelplinesModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowHelplinesModal(false)}>
        <View style={modalBackdropStyle}>
          <View style={modalSheetStyle}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.modalScrollInner}>
              <Text style={styles.modalTitle}>
                24/7 Support Helplines (India)
              </Text>
              <Text style={styles.modalSubtitle}>
                LetsConnect is for social friendship only. For professional
                crisis care, please contact:
              </Text>
              {HELPLINES.map(line => (
                <View key={line.name} style={styles.helplineCard}>
                  <Text style={styles.packTitle}>{line.name}</Text>
                  <Text style={styles.helplinePhone}>{line.phone}</Text>
                  <Text style={styles.txDate}>{line.hours}</Text>
                </View>
              ))}
              <TouchableOpacity
                style={styles.closeModalBtn}
                onPress={() => setShowHelplinesModal(false)}>
                <Text style={styles.closeModalText}>Close</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingTop: 16,
    paddingBottom: 32,
    flexGrow: 1,
  },
  pageInner: {
    width: '100%',
    alignSelf: 'center',
    gap: 16,
  },
  tabletDashboard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 20,
  },
  tabletColumn: {
    flex: 1,
    minWidth: 0,
  },
  singleColumn: {
    gap: 16,
  },
  columnStack: {
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  screenTitle: {
    flexShrink: 1,
    color: Colors.textPrimary,
    fontSize: 24,
    fontWeight: '800',
    fontFamily: Fonts.display,
  },
  screenTitleSmall: {
    fontSize: 21,
  },
  sandboxBadge: {
    backgroundColor: Colors.secondaryContainer,
    borderColor: Colors.secondary,
    borderWidth: 1,
    borderRadius: Radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  sandboxBadgeText: {
    color: Colors.onSecondaryContainer,
    fontSize: 11,
    fontWeight: '700',
  },
  identityCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: Radii.xl,
  },
  identityLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarRing: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: Colors.surfaceLight,
    borderWidth: 2.5,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarRingSmall: {
    width: 52,
    height: 52,
    borderRadius: 26,
  },
  avatarInitials: {
    color: Colors.textPrimary,
    fontSize: 20,
    fontWeight: '800',
    fontFamily: Fonts.display,
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: Colors.online,
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  identityMeta: {
    flex: 1,
    minWidth: 0,
  },
  userName: {
    color: Colors.textPrimary,
    fontSize: 17,
    fontWeight: '700',
    fontFamily: Fonts.display,
  },
  userLanguages: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  memberBadge: {
    color: Colors.secondary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  editBtn: {
    backgroundColor: Colors.surfaceLight,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: Radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 40,
    justifyContent: 'center',
    flexShrink: 0,
  },
  editBtnText: {
    color: Colors.secondary,
    fontSize: 12,
    fontWeight: '700',
  },
  walletCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: Radii.xl,
    gap: 14,
  },
  walletHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  walletLabel: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  cyanMeta: {
    color: Colors.secondary,
    fontSize: 12,
    fontWeight: '600',
  },
  walletBalanceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  flexGrowMin: {
    flex: 1,
    minWidth: 150,
  },
  walletBalance: {
    color: Colors.textPrimary,
    fontSize: 24,
    fontWeight: '800',
    fontFamily: Fonts.mono,
  },
  walletBalanceSmall: {
    fontSize: 21,
  },
  walletSubtext: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  rechargeBtn: {
    backgroundColor: Colors.accent,
    borderRadius: Radii.pill,
    paddingHorizontal: 16,
    paddingVertical: 11,
    minHeight: 44,
    justifyContent: 'center',
  },
  rechargeBtnText: {
    color: Colors.onAccent,
    fontSize: 13,
    fontWeight: '800',
  },
  earnedBox: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surfaceLight,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
  },
  earnedLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
  },
  earnedValue: {
    color: Colors.online,
    fontSize: 15,
    fontWeight: '700',
    fontFamily: Fonts.mono,
    marginTop: 2,
  },
  payoutBtn: {
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.secondary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 40,
    justifyContent: 'center',
  },
  payoutBtnText: {
    color: Colors.secondary,
    fontSize: 12,
    fontWeight: '700',
  },
  hostCard: {
    borderRadius: Radii.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  hostBanner: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.primary,
    gap: 12,
  },
  hostBannerCopy: {
    flex: 1,
    minWidth: 180,
  },
  hostEyebrow: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 11,
    fontWeight: '600',
  },
  hostTitle: {
    color: Colors.onPrimary,
    fontSize: 17,
    fontWeight: '800',
    fontFamily: Fonts.display,
    marginTop: 2,
  },
  hostSubtitle: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 12,
    marginTop: 3,
    lineHeight: 17,
  },
  applyPill: {
    backgroundColor: Colors.surfaceLowest,
    borderRadius: Radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 40,
    justifyContent: 'center',
  },
  applyPillText: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  sectionTitle: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    fontFamily: Fonts.display,
  },
  emptyLedgerCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 18,
  },
  emptyLedgerText: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  txRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  txInfo: {
    flex: 1,
    minWidth: 0,
  },
  txTitle: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  txDate: {
    color: Colors.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  txAmount: {
    flexShrink: 0,
    fontSize: 15,
    fontWeight: '700',
    fontFamily: Fonts.mono,
  },
  helplineBtn: {
    minHeight: 48,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.5)',
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  helplineBtnText: {
    color: Colors.onOnlineContainer,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  signOutBtn: {
    minHeight: 48,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.55)',
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  signOutBtnText: {
    color: Colors.busy,
    fontSize: 14,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(13, 8, 26, 0.8)',
    justifyContent: 'flex-end',
  },
  modalBackdropTablet: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalSheet: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    maxHeight: '88%',
    overflow: 'hidden',
  },
  modalSheetPhone: {
    width: '100%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
  },
  modalScrollInner: {
    padding: 20,
    gap: 12,
  },
  modalTitle: {
    color: Colors.textPrimary,
    fontSize: 20,
    fontWeight: '800',
    fontFamily: Fonts.display,
  },
  modalSubtitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  payMethodRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  payMethodPill: {
    flexGrow: 1,
    minWidth: 96,
    minHeight: 38,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceLight,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payMethodPillActive: {
    backgroundColor: Colors.secondaryContainer,
    borderColor: Colors.secondary,
  },
  payMethodText: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  payMethodTextActive: {
    color: Colors.onSecondaryContainer,
  },
  packCard: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surfaceLight,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
  },
  packInfo: {
    flex: 1,
    minWidth: 150,
  },
  packTitle: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  packCoins: {
    color: Colors.accent,
    fontSize: 13,
    fontFamily: Fonts.mono,
    marginTop: 2,
  },
  buyBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radii.pill,
    paddingHorizontal: 16,
    paddingVertical: 11,
    minWidth: 78,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buyBtnText: {
    color: Colors.onPrimary,
    fontSize: 14,
    fontWeight: '700',
    fontFamily: Fonts.mono,
  },
  inputLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  textInput: {
    minHeight: 46,
    backgroundColor: Colors.surfaceLight,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: Colors.textPrimary,
    fontSize: 14,
  },
  langGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  langChip: {
    minHeight: 38,
    justifyContent: 'center',
    backgroundColor: Colors.surfaceLight,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: Radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  langChipSelected: {
    backgroundColor: Colors.secondaryContainer,
    borderColor: Colors.secondary,
  },
  langChipText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  langChipTextSelected: {
    color: Colors.onSecondaryContainer,
  },
  primaryModalBtn: {
    minHeight: 48,
    borderRadius: Radii.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  primaryModalBtnText: {
    color: Colors.onPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  helplineCard: {
    backgroundColor: Colors.surfaceLight,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  helplinePhone: {
    color: Colors.online,
    fontSize: 14,
    fontWeight: '700',
    fontFamily: Fonts.mono,
    marginTop: 2,
  },
  closeModalBtn: {
    marginTop: 2,
    minHeight: 48,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeModalText: {
    color: Colors.secondary,
    fontSize: 14,
    fontWeight: '700',
  },
});
