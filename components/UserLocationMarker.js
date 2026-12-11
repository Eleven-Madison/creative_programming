import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors, floatingShadow, radii, sizes, spacing, typography } from '../theme';

const userIcon = require('../assets/User.png');
export const userLocationMarkerRadius = sizes.userLocationMarker / 2;

export default function UserLocationMarker({ point, heading = null, trackHeading = false }) {
  if (!point) return null;
  const position = { left: point.x - userLocationMarkerRadius, top: point.y - userLocationMarkerRadius };
  if (trackHeading && heading === null) {
    return (
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel="Your location"
        pointerEvents="none"
        style={[styles.marker, position, styles.dotContainer]}
      >
        <View style={styles.dot} />
      </View>
    );
  }
  // The circle in User.png is below the image midpoint. Pin it to the GPS
  // position and rotate around it so turning the phone doesn't move the dot.
  const arrowAnchorY = sizes.userLocationMarker * 0.63;
  const arrowPosition = heading === null
    ? position
    : { left: position.left, top: point.y - arrowAnchorY };
  return (
    <Image
      source={userIcon}
      accessibilityRole="image"
      accessibilityLabel="Your location"
      pointerEvents="none"
      resizeMode="contain"
      style={[
        styles.marker,
        arrowPosition,
        heading !== null && { transformOrigin: '50% 63%', transform: [{ rotate: heading + 'deg' }] },
      ]}
    />
  );
}

export function UserLocationButton({ onPress, locating, size = sizes.touchTarget }) {
  const iconSize = size >= 64 ? 24 : 20;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Show my location"
      accessibilityState={{ disabled: locating, busy: locating }}
      onPress={onPress}
      disabled={locating}
      style={({ pressed }) => [styles.button, { width: size, height: size }, pressed && styles.pressed]}
    >
      {locating ? <ActivityIndicator color={colors.text} /> : (
        <Svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={1.6}>
          <Circle cx={12} cy={12} r={8} />
          <Circle cx={12} cy={12} r={2.3} fill={colors.text} stroke="none" />
          <Path d="M12 2v3m0 14v3M2 12h3m14 0h3" strokeLinecap="round" />
        </Svg>
      )}
    </Pressable>
  );
}

export function UserLocationFeedback({ message, style }) {
  if (!message) return null;
  return (
    <View pointerEvents="none" style={[styles.feedbackArea, style]}>
      <Text accessibilityLiveRegion="polite" role="status" style={styles.feedback}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  marker: {
    position: 'absolute',
    width: sizes.userLocationMarker,
    height: sizes.userLocationMarker,
  },
  dotContainer: { alignItems: 'center', justifyContent: 'center' },
  dot: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#3274F9', borderColor: '#FFF', borderWidth: 3 },
  button: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pressed: { backgroundColor: colors.selected },
  feedbackArea: {
    position: 'absolute',
    left: spacing.lg,
    right: sizes.touchTarget + spacing.xl,
    bottom: 28,
    alignItems: 'flex-start',
  },
  feedback: {
    ...typography.caption,
    ...floatingShadow,
    color: colors.text,
    backgroundColor: colors.surface,
    borderRadius: radii.control,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
});
