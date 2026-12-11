import { useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SettingsCard } from './SettingControls';
import { colors, radii, sizes, spacing, typography } from '../theme';

const sharingMessages = {
  local: 'Comments and markers are saved on this device.',
  connecting: 'Checking community sync…',
  connected: 'Sharing comments and markers with people on this server.',
  unavailable: 'Community sync is unavailable. Check your connection and the Node-RED community flow.',
};

export default function BarrierServerSettings({ feed, communityStatus }) {
  const [address, setAddress] = useState(feed.address);
  const [error, setError] = useState('');
  useEffect(() => setAddress(feed.address), [feed.address]);

  async function connect(value) {
    Keyboard.dismiss();
    setError('');
    try { await feed.connect(value); } catch (problem) { setError(problem.message); }
  }

  return (
    <SettingsCard title="Campus data">
      <Text style={typography.caption}>Connect to your team's campus data server.</Text>
      <TextInput accessibilityLabel="Campus data server address" placeholder="http://192.168.1.10:1880"
        placeholderTextColor={colors.placeholder} autoCapitalize="none" autoCorrect={false}
        keyboardType="url" value={address} editable={!feed.loading}
        onChangeText={setAddress} onSubmitEditing={() => connect(address)}
        style={styles.input} />
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" accessibilityLabel="Connect and refresh campus data"
          disabled={feed.loading} accessibilityState={{ disabled: feed.loading, busy: feed.loading }}
          onPress={() => connect(address)}
          style={[styles.button, styles.connect, feed.loading && styles.disabled]}>
          <Text style={typography.button}>{feed.loading ? 'Loading…' : 'Connect / refresh'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" disabled={feed.loading}
          onPress={() => connect('')} style={[styles.button, feed.loading && styles.disabled]}>
          <Text style={typography.button}>Use offline data</Text>
        </Pressable>
      </View>
      <Text accessibilityLiveRegion="polite" style={typography.caption}>{error || feed.message}</Text>
      <Text accessibilityLiveRegion="polite" style={typography.caption}>{sharingMessages[communityStatus]}</Text>
    </SettingsCard>
  );
}

const styles = StyleSheet.create({
  input: {
    ...typography.body, minHeight: sizes.touchTarget, padding: spacing.md,
    backgroundColor: colors.selected, borderRadius: radii.control,
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  button: {
    minHeight: sizes.touchTarget, paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    justifyContent: 'center', borderRadius: radii.control, backgroundColor: colors.selected,
  },
  connect: { backgroundColor: colors.settingsSelection },
  disabled: { opacity: 0.5 },
});
