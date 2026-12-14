import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Keychain from 'react-native-keychain';
import {IS_PROD} from '../config/env';

const KEYCHAIN_SERVICE = 'com.letsconnect.session.tokens';
const PHONE_KEY = '@letsconnect/phone_number';
const BASE_URL_KEY = '@letsconnect/api_base_url';

export interface StoredTokens {
  accessToken: string;
  refreshToken: string;
}

export const SessionStorage = {
  async saveTokens(accessToken: string, refreshToken: string): Promise<void> {
    await Keychain.setGenericPassword(
      'letsconnect_auth',
      JSON.stringify({accessToken, refreshToken}),
      {
        service: KEYCHAIN_SERVICE,
        accessible: Keychain.ACCESSIBLE.AFTER_FIRST_UNLOCK,
      },
    );
  },

  async getTokens(): Promise<StoredTokens | null> {
    try {
      const creds = await Keychain.getGenericPassword({service: KEYCHAIN_SERVICE});
      if (!creds || !creds.password) {
        return null;
      }
      const parsed = JSON.parse(creds.password) as Partial<StoredTokens>;
      if (!parsed.accessToken || !parsed.refreshToken) {
        return null;
      }
      return {
        accessToken: parsed.accessToken,
        refreshToken: parsed.refreshToken,
      };
    } catch {
      return null;
    }
  },

  async clearTokens(): Promise<void> {
    try {
      await Keychain.resetGenericPassword({service: KEYCHAIN_SERVICE});
    } catch {
      // Ignore if nothing stored
    }
  },

  async savePhoneNumber(phoneNumber: string): Promise<void> {
    await AsyncStorage.setItem(PHONE_KEY, phoneNumber);
  },

  async getPhoneNumber(): Promise<string | null> {
    return AsyncStorage.getItem(PHONE_KEY);
  },

  async saveApiBaseUrl(url: string): Promise<void> {
    if (IS_PROD) {
      return;
    }
    await AsyncStorage.setItem(BASE_URL_KEY, url);
  },

  async getApiBaseUrl(): Promise<string | null> {
    if (IS_PROD) {
      return null;
    }
    return AsyncStorage.getItem(BASE_URL_KEY);
  },

  async clearAll(): Promise<void> {
    await this.clearTokens();
    await AsyncStorage.removeItem(PHONE_KEY);
  },
};
