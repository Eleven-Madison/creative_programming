import { useMemo } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, floatingShadow, radii, sizes, spacing, typography } from '../theme';
import BarrierBadge from './BarrierBadge';
import { barrierTypeIcons } from './travelModes';

const marker = require('../assets/Barrier.png');
const selectedMarker = require('../assets/GreenBarrier.png');

export default function BarrierMarker({
  name, barrierType, position, selected, large, highContrast, anchoredToMap, markerAreaShift, onPress,
}) {
  const typeMarker = barrierTypeIcons[barrierType];
  const pinSize = large
    ? (selected ? styles.largeSelectedPin : styles.largePin)
    : (selected ? styles.selectedPin : styles.pin);
  const translateY = useMemo(
    () => markerAreaShift && Animated.multiply(markerAreaShift, position.y / 100),
    [markerAreaShift, position.y],
  );
  const anchorHeight = large ? sizes.largeSelectedPinHeight : sizes.selectedPinHeight;

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.anchor,
        large && styles.largeAnchor,
        { left: `${position.x}%`, top: `${position.y}%` },
        anchoredToMap && { marginTop: -(anchorHeight + pinSize.height) / 2 },
        translateY && { transform: [{ translateY }] },
        selected && styles.selected,
      ]}
    >
      {selected && (
        <View
          pointerEvents="none"
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[
            styles.callout,
            position.y < 40 ? styles.calloutBelow : styles.calloutAbove,
            anchoredToMap && position.x < 18 && styles.calloutRight,
            anchoredToMap && position.x > 82 && styles.calloutLeft,
          ]}
        >
          <BarrierBadge />
          <Text numberOfLines={2} style={[typography.caption, styles.calloutText]}>{name}</Text>
        </View>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={name}
        aria-expanded={selected}
        onPress={onPress}
        style={styles.marker}
      >
        <Image
          accessible={false}
          source={typeMarker ?? (selected ? selectedMarker : marker)}
          resizeMode="contain"
          style={[
            typeMarker && (large ? styles.typedLargePin : styles.typedPin),
            !typeMarker && pinSize,
            !typeMarker && highContrast && (selected ? styles.selectedContrastPin : styles.contrastPin),
            typeMarker && selected && styles.selectedTypePin,
          ]}
        />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: 'absolute',
    width: sizes.touchTarget,
    height: sizes.selectedPinHeight,
    marginLeft: -sizes.touchTarget / 2,
    marginTop: -sizes.selectedPinHeight / 2,
  },
  largeAnchor: {
    height: sizes.largeSelectedPinHeight,
    marginTop: -sizes.largeSelectedPinHeight / 2,
  },
  selected: { zIndex: 1 },
  marker: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  callout: {
    ...floatingShadow,
    position: 'absolute',
    width: sizes.markerCalloutWidth,
    left: (sizes.touchTarget - sizes.markerCalloutWidth) / 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.control,
    backgroundColor: colors.surface,
  },
  calloutAbove: { bottom: '100%' },
  calloutBelow: { top: '100%' },
  calloutRight: { left: 0 },
  calloutLeft: { left: sizes.touchTarget - sizes.markerCalloutWidth },
  calloutText: { flex: 1 },
  pin: { width: sizes.barrierPinWidth, height: sizes.barrierPinHeight },
  selectedPin: { width: sizes.selectedPinWidth, height: sizes.selectedPinHeight },
  largePin: { width: sizes.largeBarrierPinWidth, height: sizes.largeBarrierPinHeight },
  largeSelectedPin: { width: sizes.largeSelectedPinWidth, height: sizes.largeSelectedPinHeight },
  typedPin: { width: sizes.barrierPinWidth + 7, height: sizes.barrierPinHeight },
  typedLargePin: { width: sizes.largeBarrierPinWidth + 8, height: sizes.largeBarrierPinHeight + 2 },
  selectedTypePin: { transform: [{ scale: 1.12 }] },
  contrastPin: { tintColor: colors.markerContrast },
  selectedContrastPin: { tintColor: colors.selectedMarkerContrast },
});
