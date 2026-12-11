import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';

const storageKey = '@ableway/voice-preferences/v1';
const defaults = { voiceEnabled: true, voiceLanguage: 'en-US', volume: 30 };

export default function useVoicePreferences() {
  const [preferences, setPreferences] = useState(defaults);
  const [loaded, setLoaded] = useState(false);
  const edited = useRef(new Set());

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(storageKey).then(value => {
      if (!active || !value) return;
      const saved = JSON.parse(value);
      setPreferences(previous => ({
        voiceEnabled: !edited.current.has('voiceEnabled') && typeof saved?.voiceEnabled === 'boolean'
          ? saved.voiceEnabled : previous.voiceEnabled,
        voiceLanguage: !edited.current.has('voiceLanguage') && ['en-US', 'en-GB'].includes(saved?.voiceLanguage)
          ? saved.voiceLanguage : previous.voiceLanguage,
        volume: !edited.current.has('volume') && Number.isInteger(saved?.volume) && saved.volume >= 0 && saved.volume <= 100
          ? saved.volume : previous.volume,
      }));
    }).catch(() => {}).finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (loaded && edited.current.size) {
      AsyncStorage.setItem(storageKey, JSON.stringify(preferences)).catch(() => {});
    }
  }, [loaded, preferences]);

  function updateVoicePreference(key, value) {
    edited.current.add(key);
    setPreferences(previous => ({ ...previous, [key]: value }));
  }

  return { voicePreferences: preferences, updateVoicePreference };
}
