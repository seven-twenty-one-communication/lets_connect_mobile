import Config from 'react-native-config';
import {Platform} from 'react-native';

export type AppEnvironment = 'dev' | 'qa' | 'prod';

const rawEnv = (Config.APP_ENV || 'dev').toLowerCase();
export const APP_ENV: AppEnvironment =
  rawEnv === 'prod' ? 'prod' : rawEnv === 'qa' ? 'qa' : 'dev';

export const IS_PROD = APP_ENV === 'prod';

export const DEFAULT_API_BASE_URL =
  Config.API_BASE_URL ||
  (Platform.OS === 'android'
    ? 'http://10.0.2.2:8080/api/v1'
    : 'http://localhost:8080/api/v1');

export const ENABLE_SANDBOX_FALLBACK =
  !IS_PROD && (Config.ENABLE_SANDBOX_FALLBACK || 'true').toLowerCase() === 'true';

export function deriveRootApiUrl(apiBaseUrl: string): string {
  return apiBaseUrl.replace(/\/api\/v1\/?$/, '/api');
}
