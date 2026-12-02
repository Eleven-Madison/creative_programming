import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BarrierLoadStatus from '../components/BarrierLoadStatus';
import BarrierMarker from '../components/BarrierMarker';
import BarrierSheet from '../components/BarrierSheet';
import IconButton from '../components/IconButton';
import SearchBar from '../components/SearchBar';
import TravelModePicker from '../components/TravelModePicker';
import { useBarriers } from '../services/useBarriers';
import { colors, floatingShadow, sizes, spacing } from '../theme';

const profileIcon = require('../assets/Personalise.png');

export default function HomeScreen({
  map, onBarrierDetails, onVoicePress, onProfilePress, onRouteRequest,
  markerSize, markerContrast,
}) {
  const barrierRequest = useBarriers();
  const barriers = barrierRequest.data ?? [];
  const [travelMode, setTravelMode] = useState('cycling');
  const [selectedId, setSelectedId] = useState(null);
  const selectedBarrier = barriers.find(({ id }) => id === selectedId);

  return (
    <View style={styles.screen}>
      <View style={StyleSheet.absoluteFill}>{map}</View>
      <SafeAreaView pointerEvents="box-none" style={[styles.overlay, selectedBarrier && styles.previewOverlay]}>
        <View pointerEvents="box-none" style={[styles.controls, styles.inset]}>
          <SearchBar
            onVoicePress={onVoicePress}
            onSearch={(destination) => onRouteRequest?.({
              origin: 'Current location',
              destination,
              status: travelMode,
            })}
          />
          <BarrierLoadStatus {...barrierRequest} />
        </View>
        <View pointerEvents="box-none" style={[styles.controls, styles.markerArea]}>
          {barriers.map(({ id, name, previewPosition }) => (
            <BarrierMarker
              key={id}
              name={name}
              position={previewPosition}
              large={markerSize === 'large'}
              highContrast={markerContrast === 'high'}
              selected={id === selectedId}
              onPress={() => setSelectedId((currentId) => currentId === id ? null : id)}
            />
          ))}
        </View>
        {selectedBarrier ? (
          <BarrierSheet
            barrier={selectedBarrier}
            onClose={() => setSelectedId(null)}
            onDetails={() => onBarrierDetails(selectedBarrier.id)}
          />
        ) : (
          <View pointerEvents="box-none" style={[styles.controls, styles.inset]}>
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
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.mapBackground },
  overlay: {
    flex: 1,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
  },
  previewOverlay: { paddingBottom: 0 },
  controls: {
    width: '100%',
    maxWidth: sizes.controlsMaxWidth,
    alignSelf: 'center',
  },
  inset: { paddingHorizontal: spacing.lg },
  markerArea: {
    flex: 1,
    minHeight: sizes.markerAreaMinHeight,
  },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  profile: {
    ...floatingShadow,
    width: sizes.bottomControl,
    height: sizes.bottomControl,
    backgroundColor: colors.accent,
  },
});
