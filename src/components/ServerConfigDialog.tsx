import React, {useState} from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {extractApiError} from '../api/client';
import {IS_PROD} from '../config/env';
import {useApp} from '../state/AppContext';
import {MidnightColors, Radii} from '../theme/colors';

interface Props {
  visible: boolean;
  onClose: () => void;
}

const PRESETS = [
  {label: 'Android Emulator', url: 'http://10.0.2.2:8080/api/v1'},
  {label: 'USB ADB Reverse', url: 'http://localhost:8080/api/v1'},
  {label: 'Physical Phone LAN', url: 'http://192.168.1.100:8080/api/v1'},
];

export const ServerConfigDialog: React.FC<Props> = ({visible, onClose}) => {
  const {apiBaseUrl, testAndSaveServerUrl} = useApp();
  const [draftUrl, setDraftUrl] = useState(apiBaseUrl);
  const [testing, setTesting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  if (IS_PROD) {
    return null;
  }

  const handleTestAndSave = async () => {
    setTesting(true);
    setStatusMsg(null);
    setIsError(false);
    try {
      await testAndSaveServerUrl(draftUrl);
      setStatusMsg('Connected! /auth/config succeeded and saved.');
      setTimeout(onClose, 700);
    } catch (e) {
      setIsError(true);
      setStatusMsg(extractApiError(e, 'Unable to reach backend server'));
    } finally {
      setTesting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>DEV / QA Backend Server</Text>
          <Text style={styles.subtitle}>
            Switch runtime API_BASE_URL and test GET /auth/config
          </Text>

          <View style={styles.presets}>
            {PRESETS.map(p => (
              <Pressable
                key={p.label}
                style={styles.presetChip}
                onPress={() => setDraftUrl(p.url)}>
                <Text style={styles.presetText}>{p.label}</Text>
              </Pressable>
            ))}
          </View>

          <TextInput
            value={draftUrl}
            onChangeText={setDraftUrl}
            placeholder="http://10.0.2.2:8080/api/v1"
            placeholderTextColor={MidnightColors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.input}
          />

          {statusMsg ? (
            <Text style={[styles.status, isError ? styles.statusErr : styles.statusOk]}>
              {statusMsg}
            </Text>
          ) : null}

          <View style={styles.actions}>
            <Pressable style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>Close</Text>
            </Pressable>
            <Pressable
              style={styles.saveBtn}
              onPress={handleTestAndSave}
              disabled={testing}>
              {testing ? (
                <ActivityIndicator color={MidnightColors.onPrimary} size="small" />
              ) : (
                <Text style={styles.saveText}>Test & Save</Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(13, 8, 26, 0.85)',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: MidnightColors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: MidnightColors.border,
    padding: 20,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  title: {
    color: MidnightColors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  subtitle: {
    color: MidnightColors.textSecondary,
    fontSize: 13,
    marginTop: 4,
    marginBottom: 14,
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  presetChip: {
    backgroundColor: MidnightColors.secondaryContainer,
    borderRadius: Radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: MidnightColors.secondary,
  },
  presetText: {
    color: MidnightColors.onSecondaryContainer,
    fontSize: 12,
    fontWeight: '600',
  },
  input: {
    backgroundColor: MidnightColors.surfaceLight,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: MidnightColors.border,
    color: MidnightColors.textPrimary,
    fontFamily: 'monospace',
    fontSize: 13,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  status: {
    fontSize: 12,
    marginTop: 10,
  },
  statusOk: {color: MidnightColors.online},
  statusErr: {color: MidnightColors.error},
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 16,
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: Radii.pill,
    backgroundColor: MidnightColors.surfaceLight,
  },
  cancelText: {
    color: MidnightColors.textSecondary,
    fontWeight: '600',
  },
  saveBtn: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: Radii.pill,
    backgroundColor: MidnightColors.primary,
    minWidth: 110,
    alignItems: 'center',
  },
  saveText: {
    color: MidnightColors.onPrimary,
    fontWeight: '700',
  },
});
