import { StyleSheet, Text, View } from 'react-native';
import { colors, floatingShadow, radii, sizes, spacing, typography } from '../theme';

export default function NavigationGuidance({ destination, distanceMeters, modeLabel }) {
  return (
    <View style={styles.panel}>
      <View aria-hidden style={styles.badge}>
        <View style={styles.destinationDot} />
      </View>
      <View style={styles.copy} accessibilityLiveRegion="polite">
        <Text accessibilityRole="header" style={typography.navigationInstruction}>
          {destination || 'Campus route'}
        </Text>
        <Text style={typography.navigationNext}>{modeLabel} · {distanceMeters} m</Text>
        <Text style={styles.preview}>Route preview · No live GPS</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    ...floatingShadow,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    padding: spacing.xl,
    backgroundColor: colors.navigationPanel,
    borderRadius: radii.navigationPanel,
  },
  badge: {
    width: sizes.navigationBadge,
    height: sizes.navigationBadge,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: colors.navigationText,
  },
  destinationDot: {
    width: sizes.navigationBadge / 4,
    height: sizes.navigationBadge / 4,
    borderRadius: radii.pill,
    backgroundColor: colors.navigationText,
  },
  copy: { flex: 1, minWidth: 0, gap: spacing.xs },
  preview: { ...typography.caption, color: colors.navigationText },
});
