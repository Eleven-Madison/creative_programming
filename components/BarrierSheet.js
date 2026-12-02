import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, floatingShadow, radii, sizes, spacing, typography } from '../theme';
import BarrierContent from './BarrierContent';

export default function BarrierSheet({ barrier, onClose, onDetails }) {
  return (
    <View style={styles.sheet}>
      <View style={styles.handle} />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Pressable accessibilityRole="button" onPress={onClose} style={styles.close}>
          <Text style={typography.button}>Close</Text>
        </Pressable>
        <BarrierContent barrier={barrier} />
        <Pressable
          accessibilityRole="button"
          onPress={onDetails}
          style={({ pressed }) => [styles.details, pressed && styles.pressed]}
        >
          <Text style={typography.button}>More details and reviews</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    ...floatingShadow,
    width: '100%',
    maxWidth: sizes.controlsMaxWidth,
    maxHeight: '72%',
    flexShrink: 1,
    alignSelf: 'center',
    borderRadius: radii.sheet,
    backgroundColor: colors.surface,
  },
  scroll: { flexGrow: 0, flexShrink: 1 },
  handle: {
    width: sizes.sheetHandleWidth,
    height: sizes.sheetHandleHeight,
    alignSelf: 'center',
    marginTop: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.sheetHandle,
  },
  content: { padding: spacing.xl, paddingTop: spacing.xs, gap: spacing.lg },
  close: {
    alignSelf: 'flex-end',
    minHeight: sizes.touchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  details: {
    minHeight: sizes.touchTarget,
    justifyContent: 'center',
    padding: spacing.md,
    borderRadius: radii.photo,
    backgroundColor: colors.selected,
  },
  pressed: { opacity: 0.7 },
});
