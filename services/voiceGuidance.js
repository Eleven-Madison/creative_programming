import { Platform } from 'react-native';

let androidVoices;
let stopCurrent;

export function playVoicePrompt(text, { volume, voiceLanguage }, onError) {
  stopCurrent?.();
  if (volume <= 0) return undefined;

  let speech;
  try {
    if (Platform.OS === 'web' && !globalThis.speechSynthesis) {
      throw new Error('Speech synthesis unavailable');
    }
    // Load on demand so the app still opens in clients without Expo Speech.
    speech = require('expo-speech');
  } catch {
    onError?.();
    return undefined;
  }

  let started = false;
  function stop() {
    if (stopCurrent !== stop) return;
    stopCurrent = undefined;
    if (started) speech.stop().catch(() => {});
  }
  function finished() {
    if (stopCurrent === stop) stopCurrent = undefined;
  }
  function failed() {
    if (stopCurrent !== stop) return;
    finished();
    onError?.();
  }
  function speak(voice) {
    if (stopCurrent !== stop) return;
    try {
      started = true;
      speech.speak(text, {
        language: voiceLanguage,
        ...(voice && { voice }),
        volume: volume / 100,
        useApplicationAudioSession: false,
        onDone: finished,
        onStopped: finished,
        onError: failed,
      });
    } catch {
      failed();
    }
  }

  stopCurrent = stop;
  if (Platform.OS === 'android') {
    // On Android, select an installed voice by ID for the requested locale.
    androidVoices ??= speech.getAvailableVoicesAsync().catch(() => []);
    androidVoices.then(voices => {
      const matches = voice => voice.language.replaceAll('_', '-').toLowerCase() === voiceLanguage.toLowerCase();
      const voice = voices.find(voice => matches(voice) && !voice.identifier.endsWith('-network'))
        ?? voices.find(matches);
      speak(voice?.identifier);
    }).catch(failed);
  } else {
    speak();
  }
  return stop;
}
