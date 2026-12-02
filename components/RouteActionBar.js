import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, sizes, spacing, typography } from '../theme';

export default function RouteActionBar({ navigating, onPress }) {
  return (
    <View style={styles.bar}>
      {navigating && (
        <Text accessibilityLiveRegion="polite" style={[typography.caption, styles.status]}>
          Demo navigation is active
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <Text style={typography.button}>{navigating ? 'End navigation' : 'Start navigation'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.selected,
  },
  button: {
    width: '100%',
    maxWidth: sizes.controlsMaxWidth,
    minHeight: sizes.touchTarget,
    alignSelf: 'center',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.routeAction,
  },
  status: { textAlign: 'center', marginBottom: spacing.sm },
  pressed: { opacity: 0.7 },
});
