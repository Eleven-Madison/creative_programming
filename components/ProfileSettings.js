import { useRef, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { Image, Keyboard, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, radii, sizes, spacing, typography } from '../theme';
import { SettingsCard } from './SettingControls';

const defaultAvatar = require('../assets/Personalise.png');
const maxAvatarCharacters = 1400000;

export default function ProfileSettings({ profile, onSave }) {
  const [name, setName] = useState(profile.name);
  const [avatarUri, setAvatarUri] = useState(profile.avatarUri);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const busy = useRef(false);
  const dirty = name.trim() !== profile.name || avatarUri !== profile.avatarUri;

  async function chooseAvatar() {
    if (busy.current) return;
    busy.current = true;
    setMessage('');
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: Platform.OS !== 'web',
        aspect: [1, 1],
        base64: true,
        quality: 0.35,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset?.base64) {
        setMessage('Could not read this picture. Try another one.');
        return;
      }
      const mime = Platform.OS === 'web' ? asset.mimeType || 'image/jpeg' : 'image/jpeg';
      const uri = asset.base64.startsWith('data:') ? asset.base64 : 'data:' + mime + ';base64,' + asset.base64;
      if (uri.length > maxAvatarCharacters) {
        setMessage('This picture is too large. Choose a smaller one.');
        return;
      }
      setAvatarUri(uri);
    } catch {
      setMessage('Could not open the photo library. Try again.');
    } finally {
      busy.current = false;
    }
  }

  async function save() {
    if (busy.current || !dirty) return;
    const trimmedName = name.trim();
    if (!trimmedName) {
      setMessage('Enter a username.');
      return;
    }
    busy.current = true;
    setSaving(true);
    setMessage('');
    Keyboard.dismiss();
    try {
      await onSave({ name: trimmedName, avatarUri });
      setName(trimmedName);
      setMessage('Profile saved.');
    } catch {
      setMessage('Could not save your profile. Try again.');
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return (
    <SettingsCard title="Profile">
      <View style={styles.row}>
        <Image accessible={false} source={avatarUri ? { uri: avatarUri } : defaultAvatar}
          resizeMode={avatarUri ? 'cover' : 'contain'} style={styles.avatar} />
        <Pressable accessibilityRole="button" onPress={chooseAvatar} disabled={saving} style={styles.button}>
          <Text style={typography.button}>{avatarUri ? 'Change avatar' : 'Choose avatar'}</Text>
        </Pressable>
        {avatarUri && (
          <Pressable accessibilityRole="button" accessibilityLabel="Remove avatar" disabled={saving}
            onPress={() => { setAvatarUri(null); setMessage(''); }} style={styles.button}>
            <Text style={typography.button}>Remove</Text>
          </Pressable>
        )}
      </View>
      <Text style={typography.button}>Username</Text>
      <TextInput accessibilityLabel="Username" autoCorrect={false} editable={!saving}
        maxLength={40} value={name} onChangeText={value => { setName(value); setMessage(''); }}
        placeholder="Enter username" placeholderTextColor={colors.placeholder}
        returnKeyType="done" onSubmitEditing={save} style={styles.input} />
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: !dirty || saving, busy: saving }}
        disabled={!dirty || saving} onPress={save}
        style={[styles.button, styles.save, (!dirty || saving) && styles.disabled]}>
        <Text style={typography.button}>{saving ? 'Saving…' : 'Save profile'}</Text>
      </Pressable>
      {!!message && <Text accessibilityLiveRegion="polite" style={typography.caption}>{message}</Text>}
    </SettingsCard>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  avatar: { width: sizes.settingsAvatar, height: sizes.settingsAvatar, borderRadius: sizes.settingsAvatar / 2 },
  input: {
    ...typography.body, minHeight: sizes.touchTarget, paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    borderRadius: radii.control, backgroundColor: colors.selected,
  },
  button: {
    minHeight: sizes.touchTarget, justifyContent: 'center', alignItems: 'center', paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm, borderRadius: radii.control, backgroundColor: colors.selected,
  },
  save: { alignSelf: 'flex-start', backgroundColor: colors.settingsSelection },
  disabled: { opacity: 0.5 },
});
