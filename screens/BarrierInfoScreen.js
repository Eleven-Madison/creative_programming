import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BarrierContent from '../components/BarrierContent';
import PointReviews from '../components/PointReviews';
import { campusPoints } from '../data/campus-points';
import { mockBarriers } from '../data/mock';
import { colors, sizes, spacing, typography } from '../theme';

export default function BarrierInfoScreen({ navigation, route, collection, localMarkers = [], points = campusPoints, reviews }) {
  const id = route.params?.locationId;
  const point = points.find(point => point.id === id);
  const barrier = point ?? localMarkers.find(marker => marker.id === id) ?? mockBarriers.find(marker => marker.id === id);

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        {barrier ? (
          <>
            <BarrierContent
              barrier={barrier}
              barrierType={route.params?.barrierType}
              saved={collection?.isSaved(id) ?? false}
              onToggleSaved={point && collection ? () => collection.toggleItem(point) : undefined}
              savingDisabled={collection?.loading}
              collectionError={collection?.error}
            />
            <PointReviews key={barrier.id} pointId={barrier.id} reviews={reviews} />
          </>
        ) : (
          <>
            <Text accessibilityRole="header" style={typography.sectionTitle}>Barrier not found</Text>
            <Pressable accessibilityRole="button" onPress={() => navigation.popTo('Home')} style={styles.back}>
              <Text style={typography.button}>Back to home</Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: {
    width: '100%',
    maxWidth: sizes.controlsMaxWidth,
    alignSelf: 'center',
    padding: spacing.xl,
    gap: spacing.lg,
  },
  back: { minHeight: sizes.touchTarget, justifyContent: 'center' },
});
