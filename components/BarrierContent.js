import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getCampusPointMarker } from '../data/campus-points';
import { barrierDetailsTheme, colors, radii, sizes, spacing, typography } from '../theme';
import BarrierTypeBadge from './BarrierTypeBadge';
import { barrierTypeIcons } from './travelModes';

const collectionIcon = require('../assets/CollectPoint.png');

export default function BarrierContent({
  barrier, barrierType, compact = false, saved = false, onToggleSaved, savingDisabled = false, collectionError,
}) {
  const [width, setWidth] = useState(0);
  const sources = barrier.photoSources;
  const photos = (sources?.all ?? [sources?.approach, sources?.detail]).filter(Boolean);

  const photoWidth = width > spacing.lg ? (width - spacing.lg) / 2 : sizes.photoGalleryWidth;
  const photoStyle = { width: photoWidth, height: photoWidth / sizes.photoAspectRatio };
  const type = barrierType ?? barrier.barrierType ?? (
    barrier.types && barrier.passability
      ? getCampusPointMarker(barrier, 'wheelchair', Object.keys(barrierTypeIcons))
      : null
  ) ?? 'warning';

  return (
    <View style={styles.content}
      onLayout={({ nativeEvent: { layout } }) => setWidth(current => current === layout.width ? current : layout.width)}
    >
      <View style={styles.heading}>
        <BarrierTypeBadge type={type} />
        <View style={styles.title}>
          <Text accessibilityRole="header" numberOfLines={compact ? 2 : undefined} style={barrierDetailsTheme.typography.title}>{barrier.name}</Text>
          {!compact && !!barrier.condition && <Text style={typography.caption}>{barrier.condition}</Text>}
        </View>
        {onToggleSaved && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={saved ? 'Remove from collection' : 'Save to collection'}
            accessibilityState={{ selected: saved, disabled: savingDisabled }}
            aria-pressed={saved}
            disabled={savingDisabled}
            onPress={onToggleSaved}
            style={({ pressed }) => [styles.bookmark, pressed && styles.pressed, savingDisabled && styles.disabled]}
          >
            <Image accessible={false} source={collectionIcon} resizeMode="contain"
              style={[styles.bookmarkIcon, !saved && styles.unsaved]} />
          </Pressable>
        )}
      </View>
      {!!collectionError && <Text accessibilityRole="alert" style={typography.caption}>{collectionError}</Text>}
      {photos.length === 1 && (
        <Image
          source={photos[0]}
          accessibilityRole="image"
          accessibilityLabel={`Photo of ${barrier.name}`}
          resizeMode="contain"
          style={[styles.galleryPhoto, photoStyle]}
        />
      )}
      {photos.length > 1 && (
        <ScrollView
          key={barrier.id}
          horizontal
          nestedScrollEnabled
          directionalLockEnabled
          accessibilityLabel="Location photos"
          style={styles.gallery}
          contentContainerStyle={styles.photos}
        >
          {photos.map((source, index) => (
            <Image
              key={index}
              source={source}
              accessibilityRole="image"
              accessibilityLabel={`Photo ${index + 1} of ${photos.length} of ${barrier.name}`}
              resizeMode="contain"
              style={[styles.galleryPhoto, photoStyle]}
            />
          ))}
        </ScrollView>
      )}
      {barrier.description && <Text style={barrierDetailsTheme.typography.description}>{barrier.description}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.xl },
  heading: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  title: { flex: 1, minWidth: 0, gap: spacing.xs },
  bookmark: {
    width: sizes.touchTarget, minHeight: sizes.touchTarget,
    alignItems: 'center', justifyContent: 'center', borderRadius: radii.control,
  },
  bookmarkIcon: { width: barrierDetailsTheme.sizes.bookmarkWidth, height: barrierDetailsTheme.sizes.bookmarkHeight },
  unsaved: { tintColor: colors.placeholder },
  pressed: { backgroundColor: colors.selected },
  disabled: { opacity: 0.4 },
  gallery: { flexGrow: 0 },
  photos: { gap: spacing.lg },
  galleryPhoto: { borderRadius: radii.photo },
});
