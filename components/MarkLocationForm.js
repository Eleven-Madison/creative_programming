import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { barrierTypeIcons } from './travelModes';
import { colors, markLocationTheme, radii, sizes, spacing, typography } from '../theme';

const typeRows = [
  [
    { id: 'steps', label: 'Steps' },
    { id: 'steep-slope', label: 'Steep slope' },
    { id: 'narrow-path', label: 'Narrow passage' },
    { id: 'uneven-road', label: 'Uneven surface' },
    { id: 'warning', label: 'Other obstacle' },
  ],
  [
    { id: 'accessibility', label: 'Accessible ramp' },
    { id: 'bicycle-lane', label: 'Bicycle lane' },
    { id: 'tactile-paving', label: 'Tactile paving' },
  ],
];

export default function MarkLocationForm({
  draft, onChange, onCancel, onSubmit, pending = false, error,
  onAddPhoto, photoSupported = true, onRemovePhoto, sharing,
}) {
  const [photoHint, setPhotoHint] = useState(false);
  const photos = draft.photos ?? [];

  function addPhoto() {
    setPhotoHint(!photoSupported);
    onAddPhoto?.();
  }

  return (
    <View style={styles.form}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <TextInput
          accessibilityLabel="Marker name"
          placeholder="Set name"
          placeholderTextColor={colors.placeholder}
          value={draft.name}
          onChangeText={name => onChange({ name })}
          editable={!pending}
          maxLength={100}
          returnKeyType="done"
          style={styles.name}
        />
        <View accessibilityRole="radiogroup" accessibilityLabel="Marker type" style={styles.types}>
          {typeRows.map((row, rowIndex) => (
            <View key={rowIndex} style={styles.typeRow}>
              {row.map(type => (
                <View key={type.id} style={styles.typeCell}>
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityLabel={type.label}
                    accessibilityState={{ checked: draft.type === type.id, disabled: pending }}
                    disabled={pending}
                    onPress={() => onChange({ type: type.id })}
                    style={({ pressed }) => [
                      styles.typeButton,
                      draft.type === type.id && styles.selectedType,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Image accessible={false} source={barrierTypeIcons[type.id]} resizeMode="contain" style={styles.typeIcon} />
                  </Pressable>
                </View>
              ))}
            </View>
          ))}
        </View>
        <TextInput
          accessibilityLabel="Marker description"
          placeholder="Enter the description"
          placeholderTextColor={colors.placeholder}
          value={draft.description}
          onChangeText={description => onChange({ description })}
          editable={!pending}
          multiline
          textAlignVertical="top"
          maxLength={1500}
          style={styles.description}
        />
        <View style={styles.photoRow}>
          {photos.map((photo, index) => (
            <View key={index} style={styles.photoTile}>
              <Image source={{ uri: photo.uri }} resizeMode="cover" accessibilityRole="image"
                accessibilityLabel={'Attached photo ' + (index + 1)} style={styles.photo}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={'Remove photo ' + (index + 1)}
                accessibilityState={{ disabled: pending }}
                disabled={pending}
                onPress={() => onRemovePhoto?.(index)}
                style={styles.removePhoto}
              >
                <Text style={styles.removeText}>×</Text>
              </Pressable>
            </View>
          ))}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add photo"
            accessibilityState={{ disabled: pending }}
            disabled={pending}
            onPress={addPhoto}
            style={({ pressed }) => [styles.addPhoto, pressed && styles.pressed]}
          >
            <View pointerEvents="none" style={styles.plusHorizontal} />
            <View pointerEvents="none" style={styles.plusVertical} />
          </Pressable>
        </View>
        {sharing && <Text style={typography.caption}>People on this campus server can see the location and details. Photos stay on this device.</Text>}
        {photoHint && <Text accessibilityLiveRegion="polite" style={typography.caption}>Photo selection is unavailable in this preview.</Text>}
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
      </ScrollView>
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" accessibilityLabel="Cancel marker"
          accessibilityState={{ disabled: pending }} disabled={pending} onPress={onCancel}
          style={({ pressed }) => [styles.action, pressed && styles.pressed, pending && styles.disabled]}
        >
          <Text style={styles.actionText}>Cancel</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={sharing ? 'Share marker' : 'Save marker on this device'}
          accessibilityState={{ disabled: pending, busy: pending }} disabled={pending} onPress={onSubmit}
          style={({ pressed }) => [styles.action, styles.confirm, pressed && styles.pressed, pending && styles.disabled]}
        >
          {pending ? <ActivityIndicator color={colors.text} accessibilityLabel="Saving marker" />
            : <Text style={styles.actionText}>{sharing ? 'Share marker' : 'Save marker'}</Text>}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    flex: 1, minHeight: 0, backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  scroll: { flex: 1, minHeight: 0 },
  content: { padding: spacing.xl, paddingTop: spacing.sm, gap: spacing.xl },
  name: {
    ...typography.body, minHeight: sizes.touchTarget, backgroundColor: colors.selected,
    borderRadius: radii.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
  },
  types: { gap: spacing.xs },
  typeRow: { flexDirection: 'row' },
  typeCell: { width: '20%', alignItems: 'center' },
  typeButton: {
    width: sizes.touchTarget, height: sizes.touchTarget, alignItems: 'center', justifyContent: 'center',
    borderRadius: radii.pill, borderWidth: 2, borderColor: 'transparent',
  },
  selectedType: { backgroundColor: colors.selected, borderColor: colors.divider },
  typeIcon: { width: 36, height: 42 },
  description: {
    ...typography.body, minHeight: 104, borderRadius: radii.photo,
    backgroundColor: colors.selected, padding: spacing.md,
  },
  photoRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  photoTile: { width: 96, height: 96, borderRadius: radii.photo, overflow: 'hidden' },
  photo: { width: '100%', height: '100%' },
  addPhoto: {
    width: 96, height: 96, alignItems: 'center', justifyContent: 'center',
    borderRadius: radii.photo, backgroundColor: colors.selected,
  },
  plusHorizontal: { position: 'absolute', width: 40, height: 2, borderRadius: 1, backgroundColor: colors.placeholder },
  plusVertical: { position: 'absolute', height: 40, width: 2, borderRadius: 1, backgroundColor: colors.placeholder },
  removePhoto: {
    position: 'absolute', top: 0, right: 0, width: sizes.touchTarget, height: sizes.touchTarget,
    backgroundColor: 'rgba(255,255,255,0.9)', borderBottomLeftRadius: radii.control, alignItems: 'center', justifyContent: 'center',
  },
  removeText: { fontSize: 26, lineHeight: 30, color: colors.text },
  actions: {
    flexShrink: 0, flexDirection: 'row', gap: spacing.lg,
    paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.md,
  },
  action: { flex: 1, minHeight: sizes.touchTarget, justifyContent: 'center', alignItems: 'center', borderRadius: radii.pill },
  confirm: { backgroundColor: markLocationTheme.action },
  actionText: { ...typography.body, fontSize: 17 },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.45 },
  error: { ...typography.caption, color: '#A63636' },
});
