import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, sizes, spacing, typography } from '../theme';

export default function RouteActionBar({ navigating = false, disabled = false, onPress }) {
  return (
    <View style={styles.bar}>
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.button,
          navigating && styles.endButton,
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
  pressed: { opacity: 0.7 },
});
