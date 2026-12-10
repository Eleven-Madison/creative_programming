import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, radii, sizes, spacing, typography } from '../theme';
import BarrierBadge from './BarrierBadge';

export default function BarrierContent({ barrier }) {
  const sources = barrier.photoSources;
  const photos = (sources?.all ?? [sources?.approach, sources?.detail]).filter(Boolean);

  return (
    <View style={styles.content}>
      <View style={styles.heading}>
        <BarrierBadge />
        <View style={styles.title}>
          <Text accessibilityRole="header" style={typography.title}>{barrier.name}</Text>
          <Text style={typography.caption}>{barrier.condition}</Text>
        </View>
      </View>
      {photos.length === 1 && (
        <Image
          source={photos[0]}
          accessibilityRole="image"
          accessibilityLabel={`Photo of ${barrier.name}`}
          resizeMode="contain"
          style={[styles.galleryPhoto, styles.singlePhoto]}
        />
      )}
      {photos.length > 1 && (
        <ScrollView
          key={barrier.id}
          horizontal
          nestedScrollEnabled
          directionalLockEnabled
          accessibilityLabel="Location photos"
          contentContainerStyle={styles.photos}
        >
          {photos.map((source, index) => (
            <Image
              key={index}
              source={source}
              accessibilityRole="image"
              accessibilityLabel={`Photo ${index + 1} of ${photos.length} of ${barrier.name}`}
              resizeMode="contain"
              style={styles.galleryPhoto}
            />
          ))}
        </ScrollView>
      )}
      {barrier.description && <Text style={typography.body}>{barrier.description}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg },
  heading: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  title: { flex: 1, gap: spacing.xs },
  photos: { gap: spacing.md },
  singlePhoto: {
    maxWidth: '100%',
  },
  galleryPhoto: {
    width: sizes.photoGalleryWidth,
    height: sizes.photoGalleryWidth / sizes.photoAspectRatio,
    borderRadius: radii.photo,
  },
});
