import { Image, StyleSheet, Text, View } from 'react-native';
import { colors, floatingShadow, radii, sizes, spacing, typography } from '../theme';
import { travelModes } from './travelModes';

const whiteBicycle = require('../assets/WhiteBicycle.png');

export default function NavigationGuidance({
  destination, distanceMeters, modeLabel, travelPreference, hasLocation, locating, locationMessage,
}) {
  const mode = travelModes.find(({ id }) => id === travelPreference) ?? travelModes[0];
  const isCycling = mode.id === 'cycling';
  let status = 'Route preview · Tap the location button';
  if (hasLocation) status = 'Location on · Follow the route on the map';
  else if (locating) status = 'Finding your location…';
  else if (locationMessage) status = 'Route preview · Location unavailable';

  return (
    <View style={styles.panel}>
      <View style={styles.badge}>
        <Image
          accessible
          accessibilityLabel={`Selected travel preference: ${mode.label}`}
          source={isCycling ? whiteBicycle : mode.icon}
          resizeMode="contain"
          style={[styles.icon, !isCycling && styles.iconTint]}
        />
      </View>
      <View style={styles.copy} accessibilityLiveRegion="polite">
        <Text accessibilityRole="header" style={typography.navigationInstruction}>
          {destination || 'Campus route'}
        </Text>
        <Text style={typography.navigationNext}>{modeLabel} · {distanceMeters} m total</Text>
        <Text style={styles.status} role="status">{status}</Text>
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
  status: { ...typography.caption, color: colors.navigationText },
});
