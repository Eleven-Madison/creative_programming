import { useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BarrierMarker from '../components/BarrierMarker';
import BarrierSheet from '../components/BarrierSheet';
import IconButton from '../components/IconButton';
import SearchBar from '../components/SearchBar';
import TravelModePicker from '../components/TravelModePicker';
import { colors, floatingShadow, sizes, spacing } from '../theme';

const profileIcon = require('../assets/Personalise.png');

export default function HomeScreen({
  map, barriers = [], onBarrierDetails, onVoicePress, onProfilePress, onRouteRequest,
  markerSize, markerContrast,
}) {
  const [travelMode, setTravelMode] = useState('cycling');
  const [preview, setPreview] = useState(null);
  const [markerAreaHeight, setMarkerAreaHeight] = useState(0);
  const sheet = useRef(null);
  const selectedBarrier = barriers.find(({ id }) => id === preview?.id);
  const sheetLift = selectedBarrier ? preview.lift : null;
  const sheetHeight = selectedBarrier ? preview.height : 0;
  const markerAreaShift = useMemo(() => {
    const toolbarHeight = sizes.bottomControl + spacing.xl;
    const maxShift = Math.min(sheetHeight - toolbarHeight, markerAreaHeight - sizes.markerAreaMinHeight);
    if (!sheetLift || maxShift <= 0) return null;

    return sheetLift.interpolate({
      inputRange: [0, sheetHeight],
      outputRange: [0, -maxShift],
      extrapolate: 'clamp',
    });
  }, [markerAreaHeight, sheetHeight, sheetLift]);

  function selectBarrier(id) {
    if (preview?.id === id) {
      sheet.current?.close();
    } else {
      setPreview({ id, height: 0, lift: new Animated.Value(0) });
    }
  }

  return (
    <View style={styles.screen}>
      <View style={StyleSheet.absoluteFill}>{map}</View>
      <SafeAreaView pointerEvents="box-none" style={styles.overlay}>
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
        <View pointerEvents="box-none" style={styles.mapArea}>
          <View
            pointerEvents="box-none"
            style={[styles.controls, styles.markerArea]}
            onLayout={({ nativeEvent }) => setMarkerAreaHeight(nativeEvent.layout.height)}
          >
            {barriers.map(({ id, name, previewPosition }) => (
              <BarrierMarker
                key={id}
                name={name}
                position={previewPosition}
                large={markerSize === 'large'}
                highContrast={markerContrast === 'high'}
                selected={id === selectedBarrier?.id}
                markerAreaShift={markerAreaShift}
                onPress={() => selectBarrier(id)}
              />
            ))}
          </View>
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
          {selectedBarrier && (
            <View pointerEvents="box-none" style={styles.sheetLayer}>
              <BarrierSheet
                key={selectedBarrier.id}
                ref={sheet}
                barrier={selectedBarrier}
                height={sheetHeight}
                lift={sheetLift}
                onHeightChange={(height) => setPreview((current) => (
                  current?.lift === sheetLift && current.height !== height ? { ...current, height } : current
                ))}
                onClose={() => setPreview((current) => current?.lift === sheetLift ? null : current)}
                onDetails={() => onBarrierDetails(selectedBarrier.id)}
              />
            </View>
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
  mapArea: { flex: 1, minHeight: 0 },
  controls: {
    width: '100%',
    maxWidth: sizes.controlsMaxWidth,
    alignSelf: 'center',
  },
  inset: { paddingHorizontal: spacing.lg },
  markerArea: { flex: 1 },
  toolbarArea: { marginBottom: spacing.xl },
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
