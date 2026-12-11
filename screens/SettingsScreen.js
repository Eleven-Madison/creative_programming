import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SettingLevel, SettingsCard } from '../components/SettingControls';
import ProfileSettings from '../components/ProfileSettings';
import BarrierServerSettings from '../components/BarrierServerSettings';
import { connectWatch, disconnectWatch, subscribeToWatch, watchStatus } from '../services/campusWatch';
import { playVoicePrompt } from '../services/voiceGuidance';
import { colors, radii, sizes, spacing, typography } from '../theme';

const voiceLanguages = [
  { value: 'en-US', label: 'English (US)' },
  { value: 'en-GB', label: 'English (UK)' },
];
const markerSizes = [
  { value: 'standard', label: 'Standard' },
  { value: 'large', label: 'Large' },
];
const markerContrastOptions = [
  { value: 'standard', label: 'Standard' },
  { value: 'high', label: 'High contrast' },
];
const wristbandStatusLabels = {
  connected: 'Connected',
  connecting: 'Connecting…',
  disconnected: 'Disconnected',
  disconnecting: 'Disconnecting…',
};

function SettingChoices({ label, options, value, onChange }) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.choices}>
      {options.map((option) => {
        const checked = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={`${label}: ${option.label}`}
            accessibilityState={{ checked }}
            onPress={() => onChange(option.value)}
            style={[styles.choice, checked && styles.checkedChoice]}
          >
            <Text style={typography.button}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function SettingsScreen({ preferences, onPreferenceChange, onBack, userProfile, barrierFeed, communityStatus }) {
  const [languageOpen, setLanguageOpen] = useState(false);
  const [previewError, setPreviewError] = useState(false);
  const cancelPreview = useRef(null);
  const [wristbandError, setWristbandError] = useState('');
  const wristbandStatus = useSyncExternalStore(subscribeToWatch, watchStatus);
  const wristbandConnected = wristbandStatus === 'connected';
  const wristbandBusy = wristbandStatus === 'connecting' || wristbandStatus === 'disconnecting';
  const { volume, voiceEnabled, voiceLanguage: language } = preferences;
  const voiceLanguage = voiceLanguages.find(({ value }) => value === preferences.voiceLanguage)
    ?? voiceLanguages[0];
  const canPreview = voiceEnabled && volume > 0;

  useFocusEffect(useCallback(() => () => { cancelPreview.current?.(); }, []));
  useEffect(() => {
    setPreviewError(false);
    return () => { cancelPreview.current?.(); };
  }, [language, voiceEnabled, volume]);

  function previewVoice() {
    setPreviewError(false);
    cancelPreview.current = playVoicePrompt('This is a preview of Ableway voice guidance.', {
      volume, voiceLanguage: language,
    }, () => setPreviewError(true));
  }

  async function toggleWristband() {
    const status = watchStatus();
    if (status !== 'connected' && status !== 'disconnected') return;
    setWristbandError('');
    try {
      if (status === 'connected') await disconnectWatch();
      else await connectWatch();
    } catch (error) {
      setWristbandError(error.message);
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} style={styles.back}>
          <Text style={typography.title}>‹</Text>
        </Pressable>
        <Text accessibilityRole="header" style={typography.title}>Settings</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        {userProfile.loading ? (
          <Text accessibilityLiveRegion="polite" style={typography.caption}>Loading profile…</Text>
        ) : (
          <ProfileSettings profile={userProfile.profile} onSave={userProfile.saveProfile} />
        )}
        <BarrierServerSettings feed={barrierFeed} communityStatus={communityStatus} />
        <SettingsCard>
          <View style={styles.voiceRow}>
            <View style={styles.inlineSetting}>
              <Text style={typography.button}>Voice guidance</Text>
              <Switch
                accessibilityLabel="Voice guidance"
                value={preferences.voiceEnabled}
                onValueChange={(value) => onPreferenceChange('voiceEnabled', value)}
                trackColor={{ false: colors.divider, true: colors.settingsTrack }}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Voice language: ${voiceLanguage.label}`}
              accessibilityState={{ expanded: languageOpen }}
              onPress={() => setLanguageOpen((open) => !open)}
              style={styles.choice}
            >
              <Text style={typography.button}>{voiceLanguage.label} {languageOpen ? '⌃' : '⌄'}</Text>
            </Pressable>
          </View>
          {languageOpen && (
            <SettingChoices
              label="Voice language"
              options={voiceLanguages}
              value={preferences.voiceLanguage}
              onChange={(value) => {
                onPreferenceChange('voiceLanguage', value);
                setLanguageOpen(false);
              }}
            />
          )}
          <SettingLevel
            label="Volume"
            value={preferences.volume}
            onChange={(value) => onPreferenceChange('volume', value)}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !canPreview }}
            disabled={!canPreview}
            onPress={previewVoice}
            style={[styles.choice, styles.preview, !canPreview && styles.disabled]}
          >
            <Text style={typography.button}>Test voice</Text>
          </Pressable>
          {previewError && (
            <Text accessibilityLiveRegion="polite" style={typography.caption}>
              Could not play a voice preview. Check that text-to-speech is available on this device.
            </Text>
          )}
        </SettingsCard>
        <SettingsCard title="Marker size">
          <SettingChoices
            label="Marker size"
            options={markerSizes}
            value={preferences.markerSize}
            onChange={(value) => onPreferenceChange('markerSize', value)}
          />
        </SettingsCard>
        <SettingsCard title="Marker contrast">
          <SettingChoices
            label="Marker contrast"
            options={markerContrastOptions}
            value={preferences.markerContrast}
            onChange={(value) => onPreferenceChange('markerContrast', value)}
          />
        </SettingsCard>
        <SettingsCard title="Smart wristband">
          <View style={styles.deviceRow}>
            <View style={styles.device}>
              <Text style={typography.button}>CampusWatch</Text>
              <Text accessibilityLiveRegion="polite" style={typography.caption}>
                {wristbandStatusLabels[wristbandStatus]}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              disabled={wristbandBusy}
              accessibilityState={{ busy: wristbandBusy, disabled: wristbandBusy }}
              onPress={toggleWristband}
              style={[styles.choice, wristbandConnected && styles.checkedChoice, wristbandBusy && styles.disabled]}
            >
              <Text style={typography.button}>
                {wristbandConnected || wristbandStatus === 'disconnecting' ? 'Disconnect' : 'Connect'}
              </Text>
            </Pressable>
          </View>
          {!!wristbandError && (
            <Text accessibilityLiveRegion="polite" style={typography.caption}>{wristbandError}</Text>
          )}
          <SettingLevel
            label="Vibration strength"
            value={preferences.vibrationStrength}
            onChange={(value) => onPreferenceChange('vibrationStrength', value)}
          />
          <SettingLevel
            label="Vibration frequency"
            value={preferences.vibrationFrequency}
            onChange={(value) => onPreferenceChange('vibrationFrequency', value)}
          />
        </SettingsCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.settingsBackground },
  header: {
    alignSelf: 'center', width: '100%', maxWidth: sizes.controlsMaxWidth,
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.sm,
  },
  back: {
    width: sizes.touchTarget, minHeight: sizes.touchTarget,
    justifyContent: 'center', alignItems: 'center',
  },
  content: {
    alignSelf: 'center', width: '100%', maxWidth: sizes.controlsMaxWidth,
    padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.lg,
  },
  voiceRow: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center',
    justifyContent: 'space-between', gap: spacing.sm,
  },
  inlineSetting: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  choice: {
    minHeight: sizes.touchTarget, justifyContent: 'center', paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm, borderRadius: radii.control, backgroundColor: colors.selected,
  },
  checkedChoice: { backgroundColor: colors.settingsSelection },
  preview: { alignSelf: 'flex-start' },
  disabled: { opacity: 0.45 },
  deviceRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  device: {
    flexGrow: 1, padding: spacing.md, gap: spacing.xs, borderRadius: radii.control,
    backgroundColor: colors.selected,
  },
});
