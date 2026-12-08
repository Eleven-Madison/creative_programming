import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, sizes, spacing, typography } from '../theme';

export default function RouteActionBar({ navigating = false, disabled = false, hint, onPress }) {
  return (
    <View style={styles.bar}>
      {!!hint && <Text accessibilityLiveRegion="polite" style={styles.hint}>{hint}</Text>}
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        accessibilityState={{ disabled }}
        onPress={onPress}
        style={({ pressed }) => [
          styles.button,
          navigating && styles.endButton,
          disabled && styles.disabled,
          pressed && styles.pressed,
        ]}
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
  endButton: {
    minHeight: sizes.navigationActionHeight,
    backgroundColor: colors.navigationEndAction,
  },
  hint: { ...typography.caption, textAlign: 'center', marginBottom: spacing.xs },
  disabled: { opacity: 0.55 },
  pressed: { opacity: 0.7 },
});
