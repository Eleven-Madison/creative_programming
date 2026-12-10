import { Image, StyleSheet, Text, View } from 'react-native';
import { colors, floatingShadow, radii, sizes, spacing, typography } from '../theme';
import { travelModes } from './travelModes';

const whiteBicycle = require('../assets/WhiteBicycle.png');
const turnLabels = { left: 'Turn left', right: 'Turn right', u_turn: 'Make a U-turn' };

export default function NavigationGuidance({
  destination, distanceMeters, modeLabel, travelPreference, hasLocation, locating, locationMessage, guidance,
}) {
  const mode = travelModes.find(({ id }) => id === travelPreference) ?? travelModes[0];
  const isCycling = mode.id === 'cycling';
  let status = 'Route preview · Tap the location button';
  if (hasLocation) status = 'Location on · Follow the route on the map';
  else if (locating) status = 'Finding your location…';
  else if (locationMessage) status = 'Route preview · Location unavailable';
  if (guidance?.instruction) status = guidance.instruction;
  else if (guidance?.status === 'arrived') status = 'You have arrived';
  else if (guidance?.status === 'off_route') status = 'Off route · Return to the marked path';
  else if (guidance?.nextTurn) {
    const { direction, distanceMeters: untilTurn } = guidance.nextTurn;
    status = untilTurn <= 5 ? turnLabels[direction] : `${turnLabels[direction]} in ${untilTurn} m`;
  }
  const routeDistance = guidance
    ? `${guidance.remainingDistanceMeters} m remaining`
    : `${distanceMeters} m total`;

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
        <Text style={typography.navigationNext}>{modeLabel} · {routeDistance}</Text>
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
