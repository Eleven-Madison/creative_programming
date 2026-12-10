import { useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { radii, sizes, spacing } from '../theme';

export default function CollectionPhotoGallery({ point }) {
  const [width, setWidth] = useState(0);
  const sources = point.photoSources;
  const photos = (sources?.all ?? [sources?.approach, sources?.detail]).filter(Boolean);
  if (!photos.length) return null;
  const photoWidth = width > spacing.lg ? (width - spacing.lg) / 2 : sizes.photoGalleryWidth;
  return (
    <View onLayout={({ nativeEvent: { layout } }) => setWidth(current => current === layout.width ? current : layout.width)}>
      <ScrollView horizontal nestedScrollEnabled directionalLockEnabled
        accessibilityLabel="Saved place photos" contentContainerStyle={styles.photos}
      >
        {photos.map((source, index) => (
          <Image key={index} source={source} resizeMode="contain"
            accessibilityRole="image"
            accessibilityLabel={'Photo ' + (index + 1) + ' of ' + photos.length + ' of ' + point.name}
            style={[styles.photo, { width: photoWidth, height: photoWidth / sizes.photoAspectRatio }]}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  photos: { gap: spacing.lg },
  photo: { borderRadius: radii.photo },
});
