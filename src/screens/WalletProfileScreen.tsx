import React, {useState} from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {extractApiError} from '../api/client';
import {ServerConfigDialog} from '../components/ServerConfigDialog';
import {IS_PROD} from '../config/env';
import {useApp} from '../state/AppContext';
import {MidnightColors, Radii} from '../theme/colors';
import {useResponsive} from '../theme/responsive';
import {CoinPack, initialsFor} from '../types';

const PROFILE_LANGUAGES = ['Hindi', 'English', 'Marathi', 'Tamil', 'Telugu', 'Bengali'];
const PAY_METHODS = ['UPI', 'Card', 'NetBanking'];

export const WalletProfileScreen: React.FC = () => {
  const {
    me,
    wallet,
    coinPacks,
    transactions,
    runtimeConfig,
    setShowHostPortal,
    updateProfile,
    buyCoinPack,
    signOut,
    showAlert,
  } = useApp();
  const r = useResponsive();

  const [editModal, setEditModal] = useState(false);
  const [nicknameDraft, setNicknameDraft] = useState(me?.nickname || '');
  const [langDraft, setLangDraft] = useState<string[]>(me?.preferredLanguages || ['Hindi']);

  const [rechargeModal, setRechargeModal] = useState(false);
  const [payMethod, setPayMethod] = useState('UPI');
  const [helplineModal, setHelplineModal] = useState(false);
  const [serverModal, setServerModal] = useState(false);

  const openEditProfile = () => {
    setNicknameDraft(me?.nickname || '');
    setLangDraft(me?.preferredLanguages || ['Hindi']);
    setEditModal(true);
  };

  const handleSaveProfile = async () => {
    if (nicknameDraft.trim().length < 2) {
      showAlert('Nickname must be at least 2 characters.');
      return;
    }
    try {
      await updateProfile(nicknameDraft.trim(), langDraft);
      setEditModal(false);
    } catch (e) {
      showAlert(extractApiError(e, 'Unable to update profile'));
    }
  };

  const handleBuyPack = async (pack: CoinPack) => {
    try {
      await buyCoinPack(pack, payMethod);
      setRechargeModal(false);
    } catch (e) {
      showAlert(extractApiError(e, 'Unable to complete purchase'));
    }
  };

  const handleUpiPayout = () => {
    if (wallet.earnedCoinsBalance < 100) {
      Alert.alert(
        'Minimum Withdrawal',
        'You need at least 100 earned coins to request a UPI payout.',
      );
      return;
    }
    Alert.alert(
      'UPI Payout Ready',
      `Your ${wallet.earnedCoinsBalance} earned coins (≈ ₹${wallet.earnedCoinsBalance}) are eligible for UPI settlement via the Host Payout flow.`,
    );
  };

  const toggleLang = (l: string) => {
    setLangDraft(prev => (prev.includes(l) ? prev.filter(x => x !== l) : [...prev, l]));
  };

  const renderLeftColumn = () => (
    <View style={[styles.col, r.useTwoPane && {flex: 1}]}>
      {/* Identity Card */}
      <View style={styles.card}>
        <View style={styles.identityRow}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{initialsFor(me?.nickname)}</Text>
            <View style={styles.onlineDot} />
          </View>
          <View style={{flex: 1}}>
            <Text style={styles.nickText}>{me?.nickname || 'Guest'}</Text>
            <Text style={styles.roleText}>
              {me?.role === 'LISTENER' ? 'Verified Host · Caller' : 'Member · Caller'}
            </Text>
            <Text style={styles.langSub}>
              {(me?.preferredLanguages || []).join(' · ') || 'No languages set'}
            </Text>
          </View>
          <Pressable
            testID="edit_profile_button"
            onPress={openEditProfile}
            style={styles.editBtn}>
            <Text style={styles.editBtnText}>Edit</Text>
          </Pressable>
        </View>
      </View>

      {/* Wallet Card */}
      <View style={styles.card}>
        <View style={styles.walletTop}>
          <View>
            <Text style={styles.mutedLabel}>Calling Wallet Balance</Text>
            <Text style={styles.coinBig}>{wallet.coinBalance} Coins</Text>
          </View>
          <Pressable
            testID="wallet_recharge_button"
            onPress={() => setRechargeModal(true)}
            style={styles.rechargeBtn}>
            <Text style={styles.rechargeBtnText}>+ Recharge</Text>
          </Pressable>
        </View>

        <View style={styles.earnedSubPanel}>
          <View>
            <Text style={styles.mutedLabel}>Host Earned Coins</Text>
            <Text style={styles.earnedBig}>{wallet.earnedCoinsBalance} Coins</Text>
          </View>
          <Pressable onPress={handleUpiPayout} style={styles.payoutBtn}>
            <Text style={styles.payoutBtnText}>UPI Payout</Text>
          </Pressable>
        </View>
      </View>

      {/* Host Portal Entry */}
      <Pressable onPress={() => setShowHostPortal(true)} style={styles.hostCard}>
        <MaterialIcons name="headphones" size={22} color={MidnightColors.secondary} />
        <View style={{flex: 1}}>
          <Text style={styles.hostCardTitle}>Host Portal</Text>
          <Text style={styles.hostCardSub}>
            Status: {me?.kycStatus || 'NOT_SUBMITTED'}
            {me?.kycStatus === 'VERIFIED'
              ? me.isHostOnline
                ? ' · Online'
                : ' · Offline'
              : ''}
          </Text>
        </View>
        <MaterialIcons name="arrow-forward" size={20} color={MidnightColors.textSecondary} />
      </Pressable>
    </View>
  );

  const renderRightColumn = () => (
    <View style={[styles.col, r.useTwoPane && {flex: 1}]}>
      {/* Coin Ledger */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Coin Ledger</Text>
        {transactions.length === 0 ? (
          <Text style={styles.emptyTx}>No coin transactions yet.</Text>
        ) : (
          transactions.slice(0, 12).map(tx => {
            const positive = tx.amount >= 0;
            return (
              <View key={tx.id} style={styles.txRow}>
                <View style={{flex: 1}}>
                  <Text style={styles.txDesc} numberOfLines={1}>
                    {tx.description || tx.type}
                  </Text>
                  <Text style={styles.txBal}>Bal: {tx.balanceAfter} coins</Text>
                </View>
                <Text
                  style={[
                    styles.txAmount,
                    {color: positive ? MidnightColors.online : MidnightColors.error},
                  ]}>
                  {positive ? `+${tx.amount}` : tx.amount}
                </Text>
              </View>
            );
          })
        )}
      </View>

      {/* Support & Actions */}
      <Pressable
        testID="helplines_button"
        onPress={() => setHelplineModal(true)}
        style={styles.helplineBtn}>
        <MaterialIcons name="shield" size={18} color={MidnightColors.onOnlineContainer} />
        <Text style={styles.helplineBtnText}>24/7 National Support Helplines (India)</Text>
      </Pressable>

      {!IS_PROD ? (
        <Pressable onPress={() => setServerModal(true)} style={styles.serverBtn}>
          <Text style={styles.serverBtnText}>Server URL (DEV/QA)</Text>
        </Pressable>
      ) : null}

      <Pressable testID="sign_out_button" onPress={signOut} style={styles.signOutBtn}>
        <Text style={styles.signOutText}>Sign Out</Text>
      </Pressable>
    </View>
  );

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.content,
        {padding: r.padding},
        r.contentMaxWidth ? {maxWidth: r.contentMaxWidth, alignSelf: 'center', width: '100%'} : null,
      ]}>
      <Text style={styles.screenTitle}>Wallet & Profile</Text>
      <View style={[styles.dashboard, r.useTwoPane && {flexDirection: 'row', alignItems: 'flex-start'}]}>
        {renderLeftColumn()}
        {renderRightColumn()}
      </View>

      {/* Edit Profile Modal */}
      <Modal visible={editModal} transparent animationType="fade" onRequestClose={() => setEditModal(false)}>
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit Anonymous Profile</Text>
            <TextInput
              testID="edit_nickname_input"
              value={nicknameDraft}
              onChangeText={setNicknameDraft}
              placeholder="Anonymous nickname"
              placeholderTextColor={MidnightColors.textMuted}
              style={styles.input}
            />
            <View style={styles.chipWrap}>
              {PROFILE_LANGUAGES.map(l => {
                const active = langDraft.includes(l);
                return (
                  <Pressable
                    key={l}
                    onPress={() => toggleLang(l)}
                    style={[styles.chip, active && styles.chipActive]}>
                    <Text style={[styles.chipText, active && {color: MidnightColors.onSecondaryContainer}]}>
                      {l}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.modalActions}>
              <Pressable onPress={() => setEditModal(false)} style={styles.cancelBtn}>
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable testID="save_profile_button" onPress={handleSaveProfile} style={styles.saveBtn}>
                <Text style={styles.saveText}>Save</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Recharge Modal */}
      <Modal visible={rechargeModal} transparent animationType="fade" onRequestClose={() => setRechargeModal(false)}>
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Recharge Calling Coins</Text>
            {!IS_PROD && runtimeConfig.mockPayments ? (
              <View style={styles.chipWrap}>
                {PAY_METHODS.map(m => (
                  <Pressable
                    key={m}
                    onPress={() => setPayMethod(m)}
                    style={[styles.chip, payMethod === m && styles.chipActive]}>
                    <Text style={[styles.chipText, payMethod === m && {color: MidnightColors.onSecondaryContainer}]}>
                      {m}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}

            <View style={{gap: 10, marginTop: 12}}>
              {coinPacks.map(pack => (
                <Pressable
                  key={pack.id}
                  testID={`buy_pack_${pack.productId}`}
                  onPress={() => handleBuyPack(pack)}
                  style={styles.packRow}>
                  <View style={{flex: 1}}>
                    <Text style={styles.packTitle}>
                      {pack.title} · {pack.coinAmount}
                      {pack.bonusCoins > 0 ? ` + ${pack.bonusCoins} Bonus` : ''} Coins
                    </Text>
                    {pack.offerBadge ? (
                      <Text style={styles.packBadge}>{pack.offerBadge}</Text>
                    ) : null}
                  </View>
                  <Text style={styles.packPrice}>₹{pack.priceInInr}</Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.modalActions}>
              <Pressable onPress={() => setRechargeModal(false)} style={styles.cancelBtn}>
                <Text style={styles.cancelText}>Close</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* 24/7 India Helplines Modal */}
      <Modal visible={helplineModal} transparent animationType="fade" onRequestClose={() => setHelplineModal(false)}>
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>24/7 Support Helplines (India)</Text>
            <View style={{gap: 10, marginTop: 10}}>
              <View style={styles.helplineRow}>
                <Text style={styles.helplineName}>KIRAN Mental Health</Text>
                <Text style={styles.helplineNum}>1800-599-0019</Text>
              </View>
              <View style={styles.helplineRow}>
                <Text style={styles.helplineName}>Tele-MANAS</Text>
                <Text style={styles.helplineNum}>14416 / 1800-891-4416</Text>
              </View>
              <View style={styles.helplineRow}>
                <Text style={styles.helplineName}>AASRA</Text>
                <Text style={styles.helplineNum}>+91-9820466726</Text>
              </View>
            </View>
            <View style={styles.modalActions}>
              <Pressable onPress={() => setHelplineModal(false)} style={styles.saveBtn}>
                <Text style={styles.saveText}>Close</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <ServerConfigDialog visible={serverModal} onClose={() => setServerModal(false)} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: MidnightColors.background},
  content: {paddingBottom: 40, gap: 14},
  screenTitle: {color: MidnightColors.textPrimary, fontSize: 22, fontWeight: '800'},
  dashboard: {gap: 16},
  col: {gap: 14, width: '100%'},
  card: {
    backgroundColor: MidnightColors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: MidnightColors.border,
    padding: 16,
  },
  identityRow: {flexDirection: 'row', alignItems: 'center', gap: 12},
  avatarCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: MidnightColors.surfaceLight,
    borderWidth: 2,
    borderColor: MidnightColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {color: MidnightColors.textPrimary, fontSize: 17, fontWeight: '800'},
  onlineDot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: MidnightColors.online,
    borderWidth: 2,
    borderColor: MidnightColors.surface,
  },
  nickText: {color: MidnightColors.textPrimary, fontSize: 17, fontWeight: '800'},
  roleText: {color: MidnightColors.secondary, fontSize: 12, fontWeight: '600', marginTop: 2},
  langSub: {color: MidnightColors.textMuted, fontSize: 11, marginTop: 2},
  editBtn: {
    backgroundColor: MidnightColors.surfaceLight,
    borderRadius: Radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  editBtnText: {color: MidnightColors.textPrimary, fontSize: 12, fontWeight: '700'},
  walletTop: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  mutedLabel: {color: MidnightColors.textSecondary, fontSize: 12},
  coinBig: {
    color: MidnightColors.accent,
    fontFamily: 'monospace',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 2,
  },
  rechargeBtn: {
    backgroundColor: MidnightColors.accent,
    borderRadius: Radii.pill,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  rechargeBtnText: {color: MidnightColors.onAccent, fontWeight: '800', fontSize: 13},
  earnedSubPanel: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: MidnightColors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  earnedBig: {
    color: MidnightColors.online,
    fontFamily: 'monospace',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 2,
  },
  payoutBtn: {
    backgroundColor: MidnightColors.onlineContainer,
    borderWidth: 1,
    borderColor: MidnightColors.online,
    borderRadius: Radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  payoutBtnText: {color: MidnightColors.onOnlineContainer, fontSize: 12, fontWeight: '700'},
  hostCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: MidnightColors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: MidnightColors.border,
    padding: 16,
  },
  hostCardTitle: {color: MidnightColors.textPrimary, fontSize: 15, fontWeight: '700'},
  hostCardSub: {color: MidnightColors.textSecondary, fontSize: 12, marginTop: 2},
  sectionTitle: {color: MidnightColors.textPrimary, fontSize: 16, fontWeight: '700', marginBottom: 10},
  emptyTx: {color: MidnightColors.textMuted, fontSize: 13},
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: MidnightColors.border,
    gap: 8,
  },
  txDesc: {color: MidnightColors.textPrimary, fontSize: 13, fontWeight: '600'},
  txBal: {color: MidnightColors.textMuted, fontSize: 11, fontFamily: 'monospace', marginTop: 2},
  txAmount: {fontFamily: 'monospace', fontSize: 14, fontWeight: '800'},
  helplineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: MidnightColors.onlineContainer,
    borderRadius: Radii.pill,
    paddingVertical: 13,
    paddingHorizontal: 16,
  },
  helplineBtnText: {color: MidnightColors.onOnlineContainer, fontWeight: '700', fontSize: 13},
  serverBtn: {
    backgroundColor: MidnightColors.surfaceLight,
    borderRadius: Radii.pill,
    paddingVertical: 12,
    alignItems: 'center',
  },
  serverBtnText: {color: MidnightColors.secondary, fontWeight: '700', fontSize: 13},
  signOutBtn: {
    backgroundColor: MidnightColors.errorContainer,
    borderRadius: Radii.pill,
    paddingVertical: 13,
    alignItems: 'center',
  },
  signOutText: {color: MidnightColors.onErrorContainer, fontWeight: '800', fontSize: 14},
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(13, 8, 26, 0.85)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: MidnightColors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: MidnightColors.border,
    padding: 20,
    maxWidth: 460,
    width: '100%',
    alignSelf: 'center',
  },
  modalTitle: {color: MidnightColors.textPrimary, fontSize: 18, fontWeight: '800', marginBottom: 12},
  input: {
    backgroundColor: MidnightColors.surfaceLight,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: MidnightColors.border,
    color: MidnightColors.textPrimary,
    paddingHorizontal: 14,
    height: 48,
    marginBottom: 12,
  },
  chipWrap: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  chip: {
    backgroundColor: MidnightColors.surfaceLight,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: MidnightColors.border,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipActive: {backgroundColor: MidnightColors.secondaryContainer, borderColor: MidnightColors.secondary},
  chipText: {color: MidnightColors.textSecondary, fontSize: 12, fontWeight: '600'},
  packRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: MidnightColors.surfaceLight,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: MidnightColors.border,
    padding: 14,
  },
  packTitle: {color: MidnightColors.textPrimary, fontSize: 14, fontWeight: '700'},
  packBadge: {color: MidnightColors.accent, fontSize: 11, fontWeight: '700', marginTop: 2},
  packPrice: {color: MidnightColors.accent, fontFamily: 'monospace', fontSize: 16, fontWeight: '800'},
  helplineRow: {
    backgroundColor: MidnightColors.surfaceLight,
    borderRadius: Radii.md,
    padding: 12,
  },
  helplineName: {color: MidnightColors.textPrimary, fontWeight: '700', fontSize: 13},
  helplineNum: {color: MidnightColors.online, fontFamily: 'monospace', fontWeight: '700', marginTop: 2},
  modalActions: {flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 16},
  cancelBtn: {
    backgroundColor: MidnightColors.surfaceLight,
    borderRadius: Radii.pill,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  cancelText: {color: MidnightColors.textSecondary, fontWeight: '700'},
  saveBtn: {
    backgroundColor: MidnightColors.primary,
    borderRadius: Radii.pill,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  saveText: {color: MidnightColors.onPrimary, fontWeight: '700'},
});
