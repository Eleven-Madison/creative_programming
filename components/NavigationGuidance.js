import { Image, StyleSheet, Text, View } from 'react-native';
import { colors, floatingShadow, radii, sizes, spacing, typography } from '../theme';
import { travelModes } from './travelModes';

const whiteBicycle = require('../assets/WhiteBicycle.png');

export default function NavigationGuidance({ status, instruction, nextInstruction }) {
  const mode = travelModes.find(({ id }) => id === status) ?? travelModes[0];
  const isCycling = mode.id === 'cycling';

  return (
    <View style={styles.panel}>
      <View style={styles.badge}>
        <Image
          accessible
          accessibilityLabel={mode.label}
          source={isCycling ? whiteBicycle : mode.icon}
          resizeMode="contain"
          style={[styles.icon, !isCycling && styles.iconTint]}
        />
      </View>
      <View style={styles.copy} accessibilityLiveRegion="polite">
        <Text accessibilityRole="header" style={typography.navigationInstruction}>
          {instruction}
        </Text>
        {nextInstruction && <Text style={typography.navigationNext}>{nextInstruction}</Text>}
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
  icon: { width: sizes.navigationIcon, height: sizes.navigationIcon },
  iconTint: { tintColor: colors.navigationText },
  copy: { flex: 1, minWidth: 0, gap: spacing.xs },
});
