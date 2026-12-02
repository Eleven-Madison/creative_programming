import { Image, StyleSheet, Text, View } from 'react-native';
import { colors, floatingShadow, radii, sizes, spacing, typography } from '../theme';

const barrierIcon = require('../assets/Barrier.png');

export default function BarrierSummary({ name, condition }) {
  return (
    <View style={styles.card}>
      <Image accessible={false} source={barrierIcon} resizeMode="contain" style={styles.icon} />
      <View style={styles.copy}>
        <Text style={typography.body}>{name}</Text>
        <Text style={typography.caption}>{condition}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...floatingShadow,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.control,
    backgroundColor: colors.surface,
  },
  icon: { width: sizes.searchIcon, height: sizes.searchIcon },
  copy: { flex: 1, gap: spacing.xs },
});
