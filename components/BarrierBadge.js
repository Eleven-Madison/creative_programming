import { Image, StyleSheet, View } from 'react-native';
import { colors, radii, sizes } from '../theme';

const barrierIcon = require('../assets/BarrierLogo.png');

export default function BarrierBadge() {
  return (
    <View style={styles.badge}>
      <Image accessible={false} source={barrierIcon} resizeMode="contain" style={styles.icon} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    width: sizes.barrierBadge,
    height: sizes.barrierBadge,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.barrierBadge,
  },
  icon: { width: sizes.barrierIcon, height: sizes.barrierIcon },
});
