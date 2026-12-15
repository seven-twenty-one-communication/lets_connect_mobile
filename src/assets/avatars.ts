import {ImageSourcePropType} from 'react-native';

export const LETSCONNECT_LOGO: ImageSourcePropType = require('./logo.jpg');

export const CONSTELLATION_AVATARS = {
  ananya: require('./avatar_ananya.jpg') as ImageSourcePropType,
  kabir: require('./avatar_kabir.jpg') as ImageSourcePropType,
  meera: require('./avatar_meera.jpg') as ImageSourcePropType,
  rohan: require('./avatar_rohan.jpg') as ImageSourcePropType,
};

export function avatarSourceFor(
  nickname?: string | null,
  avatarUrl?: string | null,
): ImageSourcePropType | null {
  if (avatarUrl && /^https?:\/\//i.test(avatarUrl)) {
    return {uri: avatarUrl};
  }
  const key = (nickname || '').trim().toLowerCase();
  if (key.includes('ananya')) {
    return CONSTELLATION_AVATARS.ananya;
  }
  if (key.includes('kabir')) {
    return CONSTELLATION_AVATARS.kabir;
  }
  if (key.includes('meera')) {
    return CONSTELLATION_AVATARS.meera;
  }
  if (key.includes('rohan')) {
    return CONSTELLATION_AVATARS.rohan;
  }
  return null;
}
