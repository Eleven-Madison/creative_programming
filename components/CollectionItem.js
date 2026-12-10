import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { CollectionIconButton, CollectionMoreIcon, CollectionSelectIcon } from './CollectionControls';
import { collectionTheme, colors, radii, spacing } from '../theme';
import { formatCollectionDate } from '../services/collectionFilter.mjs';

export default function CollectionItem({ item, selecting, selected, onPress, onSelect, onMore }) {
  return (
    <View style={styles.row}>
      {selecting && (
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={`Select ${item.name}`}
          accessibilityState={{ checked: selected }}
          onPress={onSelect}
          style={styles.select}
        >
          <CollectionSelectIcon checked={selected} />
        </Pressable>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={selecting ? `Toggle selection for ${item.name}` : `View ${item.name}`}
        onPress={selecting ? onSelect : onPress}
        style={({ pressed }) => [styles.content, pressed && styles.pressed]}
      >
        <View style={styles.thumbnail}>
          {item.imageSource && <Image accessible={false} source={item.imageSource} resizeMode="cover" style={styles.photo} />}
        </View>
        <View style={styles.details}>
          <Text numberOfLines={2} style={collectionTheme.typography.name}>{item.name}</Text>
          <Text numberOfLines={1} style={collectionTheme.typography.detail}>{item.address}</Text>
          <Text style={collectionTheme.typography.detail}>{formatCollectionDate(item.savedAt)}</Text>
        </View>
      </Pressable>
      <CollectionIconButton label={`More options for ${item.name}`} onPress={onMore}>
        <CollectionMoreIcon />
      </CollectionIconButton>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: collectionTheme.sizes.row, flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, borderBottomColor: collectionTheme.colors.separator, borderBottomWidth: 1 },
  content: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: spacing.lg, borderRadius: radii.photo },
  thumbnail: { width: collectionTheme.sizes.thumbnail, height: collectionTheme.sizes.thumbnail, borderRadius: radii.control, backgroundColor: collectionTheme.colors.thumbnail, overflow: 'hidden' },
  photo: { width: '100%', height: '100%' },
  details: { flex: 1, minWidth: 0, gap: spacing.xs },
  select: { width: 28, minHeight: collectionTheme.sizes.thumbnail, alignItems: 'flex-start', justifyContent: 'center' },
  pressed: { backgroundColor: colors.selected },
});
