import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { CollectionBackIcon, CollectionIconButton } from '../components/CollectionControls';
import CollectionLocationMap from '../components/CollectionLocationMap';
import CollectionPhotoGallery from '../components/CollectionPhotoGallery';
import PointReviews from '../components/PointReviews';
import { campusPoints } from '../data/campus-points';
import { mockCollection } from '../data/mockCollection';
import { getCollectionTrip } from '../services/collectionDestination.mjs';
import { collectionDetailTheme, collectionTheme, colors, floatingShadow, radii, sizes, spacing, typography } from '../theme';

const geojson = require('../data/milan_building_area_v2.geojson');

export default function CollectionDetailScreen({ route, navigation, collection, points = campusPoints, reviews }) {
  const point = points.find(({ id }) => id === route.params?.pointId);
  // Keep the page visible even if its star is toggled off while viewing it.
  const item = collection.items.find(entry => entry.pointId === point?.id)
    ?? mockCollection.find(entry => entry.pointId === point?.id);
  const name = item?.name ?? point?.name ?? 'Saved place';
  const address = item?.address ?? point?.condition;
  const saved = point ? collection.isSaved(point.id) : false;
  const trip = point ? getCollectionTrip(point, geojson.bbox) : null;
  const back = () => navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Collection');

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <View style={styles.header}>
        <CollectionIconButton label="Back to collection" onPress={back}><CollectionBackIcon /></CollectionIconButton>
        <Text accessibilityRole="header" numberOfLines={2} style={styles.headerTitle}>{name}</Text>
      </View>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <View style={styles.card}>
          {point ? (
            <>
              <View style={styles.mapFrame}><CollectionLocationMap point={point} /></View>
              <View style={styles.copy}>
                <Text accessibilityRole="header" style={collectionDetailTheme.typography.name}>{name}</Text>
                {!!address && <Text style={collectionDetailTheme.typography.body}>{address}</Text>}
              </View>
              <CollectionPhotoGallery key={point.id} point={point} />
              {!!point.description && <Text style={collectionDetailTheme.typography.body}>{point.description}</Text>}
              <PointReviews key={point.id} pointId={point.id} reviews={reviews} />
            </>
          ) : (
            <View style={styles.empty}>
              <Text style={typography.sectionTitle}>Place not found</Text>
              <Text style={typography.body}>This place is no longer available.</Text>
              <Pressable accessibilityRole="button" onPress={back} style={styles.returnButton}>
                <Text style={typography.button}>Back to Collection</Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
      {point && (
        <SafeAreaView edges={['bottom']} style={styles.footer}>
          {!!collection.error && <Text accessibilityRole="alert" style={styles.feedback}>{collection.error}</Text>}
          {!trip && <Text style={styles.feedback}>Routes are unavailable for this location on the campus map.</Text>}
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={saved ? 'Remove from collection' : 'Save to collection'}
              accessibilityState={{ selected: saved, disabled: collection.loading }}
              aria-pressed={saved}
              disabled={collection.loading}
              onPress={() => collection.toggleItem(point)}
              style={({ pressed }) => [styles.starButton, pressed && styles.pressed, collection.loading && styles.disabled]}
            >
              <Svg accessible={false} width={32} height={32} viewBox="0 0 32 32">
                <Path d="M16 2L20.3 10.7L30 12.1L23 18.9L24.7 28.5L16 24L7.3 28.5L9 18.9L2 12.1L11.7 10.7Z"
                  fill={saved ? collectionDetailTheme.colors.action : colors.surface}
                  stroke={colors.text} strokeWidth={2} strokeLinejoin="round" />
              </Svg>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={'Leave for ' + name}
              accessibilityState={{ disabled: !trip }}
              disabled={!trip}
              onPress={() => { if (trip) navigation.push('NavMap', trip); }}
              style={({ pressed }) => [styles.leaveButton, pressed && styles.pressed, !trip && styles.disabled]}
            >
              <Text style={collectionDetailTheme.typography.action}>Leave for</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: collectionTheme.colors.background },
  header: {
    width: '100%', maxWidth: sizes.controlsMaxWidth, alignSelf: 'center',
    minHeight: collectionTheme.sizes.header, flexDirection: 'row', alignItems: 'center',
    gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm,
  },
  headerTitle: { ...collectionDetailTheme.typography.title, flex: 1, minWidth: 0 },
  scrollContent: {
    width: '100%', maxWidth: sizes.controlsMaxWidth, alignSelf: 'center',
    paddingHorizontal: spacing.md, paddingBottom: spacing.lg,
  },
  card: {
    ...floatingShadow, backgroundColor: colors.surface, borderRadius: radii.control,
    padding: spacing.md, paddingTop: spacing.xl, paddingBottom: spacing.xl, gap: spacing.xl,
  },
  mapFrame: { width: '100%', aspectRatio: 1, borderRadius: radii.photo, overflow: 'hidden' },
  copy: { gap: spacing.lg },
  footer: { backgroundColor: colors.surface, borderTopWidth: StyleSheet.hairlineWidth, borderColor: collectionTheme.colors.separator },
  actions: {
    width: '100%', maxWidth: sizes.controlsMaxWidth, alignSelf: 'center',
    minHeight: collectionDetailTheme.sizes.bottomBar, padding: spacing.md,
    flexDirection: 'row', alignItems: 'center', gap: spacing.lg,
  },
  starButton: { width: 52, minHeight: sizes.touchTarget, alignItems: 'center', justifyContent: 'center', borderRadius: radii.control },
  leaveButton: {
    flex: 1, minHeight: sizes.touchTarget, alignItems: 'center', justifyContent: 'center',
    borderRadius: radii.pill, backgroundColor: collectionDetailTheme.colors.action,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
  },
  feedback: { ...typography.caption, textAlign: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.4 },
  empty: { minHeight: 260, justifyContent: 'center', alignItems: 'center', gap: spacing.lg },
  returnButton: { minHeight: sizes.touchTarget, justifyContent: 'center' },
});
