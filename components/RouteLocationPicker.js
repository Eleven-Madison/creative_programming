import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import CampusRouteMap from './CampusRouteMap';
import { MarkLocationPin } from './MarkLocationOverlay';
import { isMappedCollectionPoint } from '../services/collectionDestination.mjs';
import { colors, radii, sizes, spacing, typography } from '../theme';

const map = require('../data/milan_building_area_v2.geojson');

export default function RouteLocationPicker({ field, onClose, onConfirm }) {
  const [coordinate, setCoordinate] = useState(null);
  const valid = isMappedCollectionPoint({ mapStatus: 'ready', mapCoordinate: coordinate }, map.bbox);
  const name = field === 'origin' ? 'start' : 'destination';
  return (
    <Modal visible animationType="slide" onRequestClose={onClose} presentationStyle="fullScreen">
      <SafeAreaView style={styles.screen}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Cancel map selection"
            onPress={onClose} style={styles.back}><Text style={typography.title}>‹</Text></Pressable>
          <Text accessibilityRole="header" style={typography.sectionTitle}>Choose {name} on map</Text>
        </View>
        <View style={styles.map}>
          <CampusRouteMap isHome onCenterCoordinateChange={setCoordinate} />
          <MarkLocationPin />
        </View>
        <View style={styles.footer}>
          <Text accessibilityLiveRegion="polite" style={typography.body}>
            {coordinate && !valid ? 'Move the pin inside the campus map.' : 'Drag and zoom the map to place the pin.'}
          </Text>
          <Text style={typography.caption}>The route will use a nearby mapped path.</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={'Confirm ' + name + ' location'}
            disabled={!valid} accessibilityState={{ disabled: !valid }}
            onPress={() => onConfirm(coordinate)}
            style={[styles.confirm, !valid && styles.disabled]}>
            <Text style={typography.button}>Use this {name}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm },
  back: { minWidth: sizes.touchTarget, minHeight: sizes.touchTarget, alignItems: 'center', justifyContent: 'center' },
  map: { flex: 1, overflow: 'hidden' },
  footer: { padding: spacing.lg, gap: spacing.sm },
  confirm: {
    minHeight: sizes.touchTarget, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.routeAction, borderRadius: radii.pill, marginTop: spacing.sm,
  },
  disabled: { opacity: 0.5 },
});
