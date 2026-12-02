import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, sizes, spacing, typography } from '../theme';
import BarrierBadge from './BarrierBadge';

const photoLabels = ['Approach photo', 'Barrier photo'];

export default function BarrierContent({ barrier }) {
  return (
    <View style={styles.content}>
      <View style={styles.heading}>
        <BarrierBadge />
        <View style={styles.title}>
          <Text accessibilityRole="header" style={typography.title}>{barrier.name}</Text>
          <Text style={typography.caption}>{barrier.condition}</Text>
        </View>
      </View>
      <View style={styles.photos}>
        {photoLabels.map((label) => (
          <View key={label} style={styles.photo}>
            <Text style={[typography.caption, styles.photoLabel]}>{label}</Text>
          </View>
        ))}
      </View>
      {barrier.description && <Text style={typography.body}>{barrier.description}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg },
  heading: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  title: { flex: 1, gap: spacing.xs },
  photos: { flexDirection: 'row', gap: spacing.md },
  photo: {
    flex: 1,
    aspectRatio: sizes.photoAspectRatio,
    padding: spacing.sm,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.photoPlaceholder,
    borderRadius: radii.photo,
  },
  photoLabel: { textAlign: 'center' },
});
