import { useMemo } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors, floatingShadow, radii, sizes, spacing, typography } from '../theme';
import BarrierBadge from './BarrierBadge';
import { barrierTypeIcons } from './travelModes';

const marker = require('../assets/Barrier.png');
const selectedMarker = require('../assets/GreenBarrier.png');

export default function BarrierMarker({
  name, condition, barrierType, position, selected, large, highContrast, anchoredToMap, markerAreaShift, onPress,
  interactive = true,
}) {
  const contrastWarning = highContrast && barrierType === 'warning';
  const typeMarker = contrastWarning ? null : barrierTypeIcons[barrierType];
  const pinSize = large
    ? (selected ? styles.largeSelectedPin : styles.largePin)
    : (selected ? styles.selectedPin : styles.pin);
  const translateY = useMemo(
    () => markerAreaShift && Animated.multiply(markerAreaShift, position.y / 100),
    [markerAreaShift, position.y],
  );
  const anchorHeight = large ? sizes.largeSelectedPinHeight : sizes.selectedPinHeight;
  const typedSize = large ? styles.typedLargePin : styles.typedPin;
  const tipOffset = typeMarker
    ? typedSize.height * 48 / 180 * (selected ? 1.12 : 1)
    : contrastWarning ? pinSize.height * 0.45 : pinSize.height / 2;

  return (
    <Animated.View
      pointerEvents={interactive ? 'box-none' : 'none'}
      accessibilityElementsHidden={!interactive}
      importantForAccessibility={interactive ? 'auto' : 'no-hide-descendants'}
      aria-hidden={!interactive}
      style={[
        styles.anchor,
        large && styles.largeAnchor,
        { left: `${position.x}%`, top: `${position.y}%` },
        anchoredToMap && { marginTop: -anchorHeight / 2 - tipOffset },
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
          <View style={styles.calloutCopy}>
            <Text numberOfLines={1} style={[typography.caption, styles.calloutText]}>{name}</Text>
            {condition && <Text numberOfLines={2} style={[typography.caption, styles.calloutCondition]}>{condition}</Text>}
          </View>
        </View>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={condition ? `${name}. ${condition}` : name}
        aria-expanded={selected}
        onPress={onPress}
        style={styles.marker}
      >
        {contrastWarning ? (
          <Svg pointerEvents="none" width={pinSize.width} height={pinSize.height} viewBox="0 0 32 40">
            <Path d="M16 39C10 32 1 24 1 16a15 15 0 0 1 30 0c0 8-9 16-15 23Z" fill={colors.markerContrast} />
            <Path d="M16 8v11" stroke="#FFF" strokeWidth={3} strokeLinecap="round" />
            <Circle cx={16} cy={24} r={1.7} fill="#FFF" />
          </Svg>
        ) : (
          <Image
            accessible={false}
            source={typeMarker ?? (selected ? selectedMarker : marker)}
            resizeMode="contain"
            style={[
              typeMarker ? typedSize : pinSize,
              !typeMarker && highContrast && (selected ? styles.selectedContrastPin : styles.contrastPin),
              typeMarker && selected && styles.selectedTypePin,
            ]}
          />
        )}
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
  calloutCopy: { flex: 1, gap: spacing.xs },
  calloutCondition: { fontSize: 11, lineHeight: 14 },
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
