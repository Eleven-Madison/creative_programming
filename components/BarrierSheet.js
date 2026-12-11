import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, radii, sizes, spacing, typography } from '../theme';
import BarrierContent from './BarrierContent';
import ExpandableMapSheet from './ExpandableMapSheet';
import PointReviews from './PointReviews';

export default function BarrierSheet({
  barrier, onClose, ref, saved, onToggleSaved, savingDisabled, collectionError, reviews,
}) {
  return (
    <ExpandableMapSheet
      ref={ref}
      collapsedRatio={0.5}
      collapsedMax={360}
      handleLabel="location details"
      onClose={onClose}
      header={(
        <View pointerEvents="box-none" style={styles.closeArea}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close location details"
            onPress={() => ref.current?.close()} style={styles.close}>
            <Text accessible={false} style={typography.title}>×</Text>
          </Pressable>
        </View>
      )}
    >
      {({ expanded, expand }) => (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets>
          <BarrierContent
            barrier={barrier}
            compact={!expanded}
            saved={saved}
            onToggleSaved={onToggleSaved}
            savingDisabled={savingDisabled}
            collectionError={collectionError}
          />
          <PointReviews key={barrier.id} pointId={barrier.id} reviews={reviews} visible={expanded} />
          {!expanded && (
            <Pressable accessibilityRole="button" onPress={expand} style={styles.details}>
              <Text style={typography.button}>More details and reviews</Text>
            </Pressable>
          )}
        </ScrollView>
      )}
    </ExpandableMapSheet>
  );
}

const styles = StyleSheet.create({
  closeArea: { position: 'absolute', top: 0, right: spacing.md, zIndex: 1 },
  close: { width: sizes.touchTarget, height: sizes.touchTarget, alignItems: 'center', justifyContent: 'center' },
  scroll: { flex: 1, minHeight: 0 },
  content: { padding: spacing.xl, paddingTop: spacing.sm, gap: spacing.lg },
  details: {
    minHeight: sizes.touchTarget, justifyContent: 'center', padding: spacing.md,
    borderRadius: radii.photo, backgroundColor: colors.selected,
  },
});
