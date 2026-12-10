import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SettingLevel, SettingsCard } from '../components/SettingControls';
import { mockSettingsProfile } from '../data/mock';
import { colors, radii, sizes, spacing, typography } from '../theme';

const profileIcon = require('../assets/Personalise.png');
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

export default function SettingsScreen({ preferences, onPreferenceChange, onBack }) {
  const [languageOpen, setLanguageOpen] = useState(false);
  const voiceLanguage = voiceLanguages.find(({ value }) => value === preferences.voiceLanguage)
    ?? voiceLanguages[0];

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} style={styles.back}>
          <Text style={typography.title}>‹</Text>
        </Pressable>
        <Text accessibilityRole="header" style={typography.title}>Settings</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.profileBlock}>
          <View style={styles.profile}>
            <Image accessible={false} source={profileIcon} resizeMode="contain" style={styles.avatar} />
            <Text style={typography.title}>{mockSettingsProfile.name}</Text>
          </View>
          <Text style={styles.greeting}>
            Good morning, {mockSettingsProfile.name}! Ableway is here to make your day easier.
          </Text>
        </View>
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
              <Text style={typography.button}>{mockSettingsProfile.wristband}</Text>
              <Text style={typography.caption}>
                {preferences.wristbandConnected ? 'Demo device connected' : 'Demo device disconnected'}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => onPreferenceChange('wristbandConnected', !preferences.wristbandConnected)}
              style={[styles.choice, preferences.wristbandConnected && styles.checkedChoice]}
            >
              <Text style={typography.button}>{preferences.wristbandConnected ? 'Disconnect' : 'Connect'}</Text>
            </Pressable>
          </View>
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
  profile: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.sm,
  },
  profileBlock: { gap: spacing.xs },
  greeting: {
    ...typography.body,
    color: colors.placeholder,
    marginLeft: spacing.xl,
  },
  avatar: { width: sizes.settingsAvatar, height: sizes.settingsAvatar },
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
  deviceRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  device: {
    flexGrow: 1, padding: spacing.md, gap: spacing.xs, borderRadius: radii.control,
    backgroundColor: colors.selected,
  },
});
