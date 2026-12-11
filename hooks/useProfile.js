import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { mockSettingsProfile } from '../data/mock';

const storageKey = '@ableway/profile/v1';
const defaultProfile = { name: mockSettingsProfile.name, avatarUri: null };

export default function useProfile() {
  const [profile, setProfile] = useState(defaultProfile);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(storageKey).then(value => {
      if (!value || !active) return;
      const parsed = JSON.parse(value);
      setProfile({
        name: typeof parsed?.name === 'string' && parsed.name.trim() ? parsed.name.trim() : defaultProfile.name,
        avatarUri: typeof parsed?.avatarUri === 'string' && parsed.avatarUri.startsWith('data:image/')
          ? parsed.avatarUri : null,
      });
    }).catch(() => {}).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  async function saveProfile(nextProfile) {
    await AsyncStorage.setItem(storageKey, JSON.stringify(nextProfile));
    setProfile(nextProfile);
  }

  return { profile, loading, saveProfile };
}
