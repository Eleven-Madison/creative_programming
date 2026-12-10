import { Image, StyleSheet, View } from 'react-native';
import { barrierDetailsTheme, radii } from '../theme';
import { barrierTypeIcons } from './travelModes';

// These 156 × 180 pin assets share a 96 × 96 circular head at (30, 18).
// Clip the head to reuse the type artwork without its pin tail.
const badgeSize = barrierDetailsTheme.sizes.badge;
const scale = badgeSize / 96;

export default function BarrierTypeBadge({ type }) {
  return (
    <View accessible={false} style={styles.badge}>
      <Image accessible={false} source={barrierTypeIcons[type] ?? barrierTypeIcons.warning} style={styles.icon} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { width: badgeSize, height: badgeSize, borderRadius: radii.pill, overflow: 'hidden' },
  icon: { position: 'absolute', width: 156 * scale, height: 180 * scale, left: -30 * scale, top: -18 * scale },
});
