import { useCallback, useRef, useState, useSyncExternalStore } from 'react';
import { Alert, BackHandler, Image, Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import BarrierMarker from '../components/BarrierMarker';
import BarrierSheet from '../components/BarrierSheet';
import FloatingMapToolbar from '../components/FloatingMapToolbar';
import SearchBar from '../components/SearchBar';
import MarkLocationOverlay, { MarkLocationPin } from '../components/MarkLocationOverlay';
import TravelModePicker from '../components/TravelModePicker';
import { getBarrierTypesForMode } from '../components/travelModes';
import { getCampusPointMarker } from '../data/campus-points';
import { connectWatch, subscribeToWatch, testWatch, watchStatus } from '../services/campusWatch';
import useCampusLocation, { useNavigationHeading } from '../hooks/useCampusLocation';
import { colors, floatingShadow, radii, sizes, spacing, typography } from '../theme';

const profileIcon = require('../assets/Personalise.png');

export default function HomeScreen({
  renderMap, barriers = [], profile, reviews, onVoicePress, onProfilePress, onRouteRequest,
  markerSize, markerContrast, onCollectionPress, collection, localMarkers = [], onSaveMarker, shareMarkers,
}) {
  const wristbandStatus = useSyncExternalStore(subscribeToWatch, watchStatus);

  async function onWristbandPress() {
    const status = watchStatus();
    try {
      if (status === 'connected') {
        await testWatch();
        return;
      }
      if (status !== 'disconnected') return;
      await connectWatch();
      if (watchStatus() !== 'connected') return;
      Alert.alert('CampusWatch connected', 'Try the left and right vibration patterns before navigating.', [
        { text: 'Done' },
        { text: 'Test vibration', onPress: () => testWatch()?.catch(error => Alert.alert('Wristband', error.message)) },
      ]);
    } catch (error) {
      Alert.alert('Wristband', error.message);
    }
  }

  const [travelMode, setTravelMode] = useState('cycling');
  const [previewId, setPreviewId] = useState(null);
  const sheet = useRef(null);
  const [markStage, setMarkStage] = useState(null);
  const [centerCoordinate, setCenterCoordinate] = useState(null);
  const marking = markStage !== null;
  const focused = useIsFocused();
  const { coordinate } = useCampusLocation();
  const heading = useNavigationHeading(focused && Boolean(coordinate));
  const closeMarking = useCallback(() => setMarkStage(null), []);
  const visibleBarrierTypes = getBarrierTypesForMode(travelMode);
  const visibleBarriers = barriers.filter(point => point.mapStatus === 'ready').flatMap(point => {
    const barrierType = getCampusPointMarker(point, travelMode, visibleBarrierTypes);
    return barrierType ? [{ ...point, barrierType }] : [];
  });
  const mapBarriers = [...visibleBarriers, ...localMarkers];
  const selectedBarrier = mapBarriers.find(({ id }) => id === previewId);
  const selectedId = selectedBarrier?.id;

  useFocusEffect(useCallback(() => {
    if (!selectedId) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      sheet.current?.close();
      return true;
    });
    return () => subscription.remove();
  }, [selectedId]));

  function startMarking() {
    Keyboard.dismiss();
    setPreviewId(null);
    setCenterCoordinate(null);
    setMarkStage('position');
  }

  function selectBarrier(id) {
    if (previewId === id) {
      sheet.current?.close();
    } else {
      setPreviewId(id);
    }
  }

  function renderMarkers(projectCoordinate) {
    return mapBarriers.map(({ id, name, condition, barrierType, mapCoordinate }) => {
      const position = projectCoordinate(mapCoordinate);
      if (!position || position.x < 0 || position.x > 100 || position.y < 0 || position.y > 100) {
        return null;
      }
      return (
        <BarrierMarker
          interactive={!marking}
          key={id}
          name={name}
          condition={condition}
          barrierType={barrierType}
          position={position}
          anchoredToMap
          large={markerSize === 'large'}
          highContrast={markerContrast === 'high'}
          selected={id === selectedBarrier?.id}
          onPress={marking ? undefined : () => selectBarrier(id)}
        />
      );
    });
  }

  return (
    <View style={styles.screen}>
      <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
        {renderMap({
          renderMarkers,
          heading,
          trackHeading: true,
          markerCoordinates: mapBarriers.map(({ mapCoordinate }) => mapCoordinate),
          onBackgroundPress: () => {
            Keyboard.dismiss();
            sheet.current?.close();
          },
          controlsHidden: marking || Boolean(selectedBarrier),
          onCenterCoordinateChange: markStage === 'position' ? setCenterCoordinate : undefined,
        })}
        {markStage === 'position' && <MarkLocationPin />}
      </View>
      <SafeAreaView pointerEvents="box-none" style={styles.overlay}>
        <View pointerEvents="box-none" style={styles.overlayContent}>
        {marking ? <View pointerEvents="none" style={styles.headerSpace} /> : (
        <View pointerEvents="box-none" style={[styles.controls, styles.inset]}>
          <SearchBar
            onVoicePress={onVoicePress}
            onSearch={(destination) => onRouteRequest?.({
              origin: 'Current location',
              destination,
              status: travelMode,
            })}
          />
        </View>
        )}
        <View pointerEvents="box-none" style={styles.mapArea}>
          <FloatingMapToolbar
            wristbandStatus={wristbandStatus}
            onWristbandPress={onWristbandPress}
            onCollectionPress={marking ? undefined : onCollectionPress}
            onMarkPress={onSaveMarker && !marking ? startMarking : undefined}
            marking={marking}
            onCloseMarking={closeMarking}
          />
          {!marking && (
          <View
            pointerEvents={selectedBarrier ? 'none' : 'box-none'}
            aria-hidden={Boolean(selectedBarrier)}
            accessibilityElementsHidden={Boolean(selectedBarrier)}
            importantForAccessibility={selectedBarrier ? 'no-hide-descendants' : 'auto'}
            style={[styles.controls, styles.inset, styles.toolbarArea]}
          >
            <View pointerEvents="box-none" style={styles.toolbar}>
              <TravelModePicker value={travelMode} onChange={setTravelMode} />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Personalization settings"
                accessibilityHint={profile.name}
                onPress={onProfilePress}
                style={({ pressed }) => [styles.profileButton, pressed && styles.profilePressed]}
              >
                <View style={styles.profile}>
                  <Image accessible={false}
                    source={profile.avatarUri ? { uri: profile.avatarUri } : profileIcon}
                    resizeMode={profile.avatarUri ? 'cover' : 'contain'}
                    style={profile.avatarUri ? styles.avatar : styles.defaultAvatar} />
                </View>
                <Text numberOfLines={2} style={styles.username}>{profile.name}</Text>
              </Pressable>
            </View>
          </View>
          )}
        </View>
        </View>
      </SafeAreaView>
      {selectedBarrier && (
        <View pointerEvents="box-none" style={styles.sheetLayer}>
          <BarrierSheet
            key={selectedId}
            ref={sheet}
            barrier={selectedBarrier}
            reviews={reviews}
            saved={collection?.isSaved(selectedId) ?? false}
            onToggleSaved={collection && !localMarkers.includes(selectedBarrier) ? () => collection.toggleItem(selectedBarrier) : undefined}
            savingDisabled={collection?.loading}
            collectionError={collection?.error}
            onClose={() => setPreviewId(current => current === selectedId ? null : current)}
          />
        </View>
      )}
      {marking && (
        <MarkLocationOverlay
          coordinate={centerCoordinate}
          stage={markStage}
          onStageChange={setMarkStage}
          onClose={closeMarking}
          onSave={onSaveMarker}
          sharing={shareMarkers}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.mapBackground },
  overlay: {
    flex: 1,
    paddingTop: spacing.xl,
  },
  overlayContent: { flex: 1, minHeight: 0 },
  headerSpace: { height: sizes.searchHeight },
  mapArea: { flex: 1, minHeight: 0 },
  controls: {
    width: '100%',
    maxWidth: sizes.controlsMaxWidth,
    alignSelf: 'center',
  },
  inset: { paddingHorizontal: spacing.lg },
  toolbarArea: { marginTop: 'auto', marginBottom: spacing.xl },
  sheetLayer: {
    ...StyleSheet.absoluteFill,
    zIndex: 2,
  },
  toolbar: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  profileButton: { width: 80, alignItems: 'center', gap: spacing.xs },
  profilePressed: { opacity: 0.65 },
  avatar: { width: '100%', height: '100%', borderRadius: sizes.bottomControl / 2 },
  defaultAvatar: { width: sizes.profileIcon, height: sizes.profileIcon },
  username: {
    ...typography.caption, color: colors.text, fontWeight: '600', textAlign: 'center',
    maxWidth: '100%', paddingHorizontal: spacing.sm, paddingVertical: 2,
    backgroundColor: colors.surface, borderRadius: radii.control,
  },
  profile: {
    ...floatingShadow,
    width: sizes.bottomControl,
    height: sizes.bottomControl,
    alignItems: 'center', justifyContent: 'center', borderRadius: radii.pill,
    backgroundColor: colors.accent,
  },
});
