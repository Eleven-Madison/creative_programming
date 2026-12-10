import { useEffect, useMemo, useRef } from 'react';
import { useIsFocused } from '@react-navigation/native';
import * as Speech from 'expo-speech';
import { createVoiceSession } from '../services/voiceSession.mjs';

export default function useRouteSpeech(tracker, guidance, preferences, ending) {
  const focused = useIsFocused();
  const enabled = focused && !ending && preferences?.voiceEnabled && preferences.volume > 0;
  const nextMessage = useMemo(createVoiceSession, [tracker, enabled]);
  const generation = useRef(0);

  useEffect(() => {
    if (!enabled || !tracker) return;
    return () => {
      generation.current += 1;
      Speech.stop().catch(() => {});
    };
  }, [enabled, tracker]);

  useEffect(() => {
    if (!enabled || !tracker) return;
    const message = nextMessage(guidance);
    if (!message) return;
    const token = ++generation.current;
    // Replace stale directions when a more recent navigation event arrives.
    Speech.stop().then(() => {
      if (token === generation.current) {
        Speech.speak(message, { language: preferences.voiceLanguage, volume: preferences.volume / 100 });
      }
    }).catch(() => {});
  }, [enabled, tracker, guidance, nextMessage, preferences]);
}
