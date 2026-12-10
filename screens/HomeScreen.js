import { useCallback, useRef, useState, useSyncExternalStore } from 'react';
import { Alert, Animated, Keyboard, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BarrierMarker from '../components/BarrierMarker';
import BarrierSheet from '../components/BarrierSheet';
import IconButton from '../components/IconButton';
import FloatingMapToolbar from '../components/FloatingMapToolbar';
import SearchBar from '../components/SearchBar';
import MarkLocationOverlay, { MarkLocationPin } from '../components/MarkLocationOverlay';
import TravelModePicker from '../components/TravelModePicker';
import { getBarrierTypesForMode } from '../components/travelModes';
import { getCampusPointMarker } from '../data/campus-points';
import { connectWatch, subscribeToWatch, testWatch, watchStatus } from '../services/campusWatch';
import { colors, floatingShadow, sizes, spacing } from '../theme';

const profileIcon = require('../assets/Personalise.png');

export default function HomeScreen({
  renderMap, barriers = [], onBarrierDetails, onVoicePress, onProfilePress, onRouteRequest,
  markerSize, markerContrast, onCollectionPress, collection, localMarkers = [], onSaveMarker,
}) {
  const wristbandStatus = useSyncExternalStore(subscribeToWatch, watchStatus);

  async function onWristbandPress() {
    try {
      if (wristbandStatus === 'connecting') return;
      if (wristbandStatus === 'connected') {
        await testWatch();
        return;
      }
      await connectWatch();
      Alert.alert('CampusWatch connected', 'Try the left and right vibration patterns before navigating.', [
        { text: 'Done' },
        { text: 'Test vibration', onPress: () => testWatch()?.catch(error => Alert.alert('Wristband', error.message)) },
      ]);
    } catch (error) {
      Alert.alert('Wristband', error.message);
    }
  }

  const [travelMode, setTravelMode] = useState('cycling');
  const [preview, setPreview] = useState(null);
  const sheet = useRef(null);
  const [markStage, setMarkStage] = useState(null);
  const [centerCoordinate, setCenterCoordinate] = useState(null);
  const marking = markStage !== null;
  const closeMarking = useCallback(() => setMarkStage(null), []);
  const visibleBarrierTypes = getBarrierTypesForMode(travelMode);
  const visibleBarriers = barriers.filter(point => point.mapStatus === 'ready').flatMap(point => {
    const barrierType = getCampusPointMarker(point, travelMode, visibleBarrierTypes);
    return barrierType ? [{ ...point, barrierType }] : [];
  });
  const mapBarriers = [...visibleBarriers, ...localMarkers];
  const selectedBarrier = mapBarriers.find(({ id }) => id === preview?.id);
  const sheetLift = selectedBarrier ? preview.lift : null;
  const sheetHeight = selectedBarrier ? preview.height : 0;

  function startMarking() {
    Keyboard.dismiss();
    setPreview(null);
    setCenterCoordinate(null);
    setMarkStage('position');
  }

  function selectBarrier(id) {
    if (preview?.id === id) {
      sheet.current?.close();
    } else {
      setPreview({ id, height: 0, lift: new Animated.Value(0) });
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
            wristbandConnected={wristbandStatus === 'connected'}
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
              <IconButton
                icon={profileIcon}
                iconSize={sizes.profileIcon}
                label="Personalization settings"
                onPress={onProfilePress}
                style={styles.profile}
              />
            </View>
          </View>
          )}
          {selectedBarrier && (
            <View pointerEvents="box-none" style={styles.sheetLayer}>
              <BarrierSheet
                key={selectedBarrier.id}
                ref={sheet}
                barrier={selectedBarrier}
                saved={collection?.isSaved(selectedBarrier.id) ?? false}
                onToggleSaved={collection && !localMarkers.includes(selectedBarrier) ? () => collection.toggleItem(selectedBarrier) : undefined}
                savingDisabled={collection?.loading}
                collectionError={collection?.error}
                height={sheetHeight}
                lift={sheetLift}
                onHeightChange={(height) => setPreview((current) => (
                  current?.lift === sheetLift && current.height !== height ? { ...current, height } : current
                ))}
                onClose={() => setPreview((current) => current?.lift === sheetLift ? null : current)}
                onDetails={() => onBarrierDetails(selectedBarrier.id, selectedBarrier.barrierType)}
              />
            </View>
          )}
        </View>
        {marking && (
          <MarkLocationOverlay
            coordinate={centerCoordinate}
            stage={markStage}
            onStageChange={setMarkStage}
            onClose={closeMarking}
            onSave={onSaveMarker}
          />
        )}
        </View>
      </SafeAreaView>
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
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    zIndex: 2,
  },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  profile: {
    ...floatingShadow,
    width: sizes.bottomControl,
    height: sizes.bottomControl,
    backgroundColor: colors.accent,
  },
});
