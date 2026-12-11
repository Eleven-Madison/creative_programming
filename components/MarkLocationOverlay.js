import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { BackHandler, Keyboard, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CollectionBackIcon, CollectionIconButton } from './CollectionControls';
import ExpandableMapSheet from './ExpandableMapSheet';
import MarkLocationForm from './MarkLocationForm';
import { colors, floatingShadow, markLocationTheme, radii, sizes, spacing, typography } from '../theme';
import { isMappedCollectionPoint } from '../services/collectionDestination.mjs';

const map = require('../data/milan_building_area_v2.geojson');
const maxPhotos = 2;
// Keep each marker below the Android storage row limit, including its photos.
const maxPhotoCharacters = 1400000;

export default function MarkLocationOverlay({ coordinate, stage, onStageChange, onClose, onSave, sharing }) {
  const [id] = useState(() => 'local-marker-' + Date.now() + '-' + Math.random().toString(36).slice(2));
  const [draft, setDraft] = useState({ name: '', description: '', type: 'steps', photos: [] });
  const [selectedCoordinate, setSelectedCoordinate] = useState(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const busy = useRef(false);
  const insideMap = isMappedCollectionPoint({ mapStatus: 'ready', mapCoordinate: coordinate }, map.bbox);
  const editing = stage === 'details';

  const back = useCallback(() => {
    if (busy.current) return;
    Keyboard.dismiss();
    setError('');
    if (editing) onStageChange('position');
    else onClose();
  }, [editing, onClose, onStageChange]);

  useFocusEffect(useCallback(() => {
    if (Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => subscription.remove();
  }, [back]));

  function updateDraft(patch) {
    setDraft(previous => ({ ...previous, ...patch }));
    setError('');
  }

  async function addPhoto() {
    if (busy.current) return;
    if (draft.photos.length >= maxPhotos) {
      setError('You can attach up to two photos.');
      return;
    }
    busy.current = true;
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        base64: true,
        quality: 0.35,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      const base64 = asset?.base64;
      if (!base64) {
        setError('This photo could not be read. Try another image.');
        return;
      }
      const mime = Platform.OS === 'web' ? asset.mimeType || 'image/jpeg' : 'image/jpeg';
      const uri = base64.startsWith('data:') ? base64 : 'data:' + mime + ';base64,' + base64;
      const used = draft.photos.reduce((total, photo) => total + photo.uri.length, 0);
      if (uri.length + used > maxPhotoCharacters) {
        setError('These photos are too large. Choose a smaller image.');
        return;
      }
      updateDraft({ photos: [...draft.photos, { uri }] });
    } catch {
      setError('Could not open the photo library. Try again.');
    } finally {
      busy.current = false;
    }
  }

  async function submit() {
    if (busy.current) return;
    if (!draft.name.trim()) {
      setError('Enter a name for this marker.');
      return;
    }
    busy.current = true;
    setPending(true);
    setError('');
    Keyboard.dismiss();
    try {
      await onSave(draft, selectedCoordinate, id);
      onClose();
    } catch (problem) {
      setError(problem.message.startsWith('Saved on this device.')
        ? problem.message : 'Could not save this marker. Please try again.');
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  if (editing) {
    return (
      <KeyboardAvoidingView
        pointerEvents="box-none"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View pointerEvents="box-none" style={styles.keyboardContent}>
          <ExpandableMapSheet
            collapsedRatio={0.68}
            handleLabel="marker form"
            header={(
              <View style={styles.formHeader}>
                <CollectionIconButton label="Change marker location" onPress={back} disabled={pending}>
                  <CollectionBackIcon />
                </CollectionIconButton>
                <Text accessibilityRole="header" style={styles.heading}>Marker details</Text>
              </View>
            )}
          >
            {() => (
              <MarkLocationForm
                draft={draft}
                onChange={updateDraft}
                pending={pending}
                sharing={sharing}
                error={error}
                onAddPhoto={addPhoto}
                onRemovePhoto={index => updateDraft({ photos: draft.photos.filter((_, i) => i !== index) })}
                onCancel={() => { if (!busy.current) { Keyboard.dismiss(); onClose(); } }}
                onSubmit={submit}
              />
            )}
          </ExpandableMapSheet>
        </View>
      </KeyboardAvoidingView>
    );
  }

  return (
    <SafeAreaView pointerEvents="box-none" style={[styles.overlay, styles.position]}>
      <View pointerEvents="box-none" style={styles.headerInset}>
        <View style={styles.header}>
          <CollectionIconButton label="Back" onPress={back}>
            <CollectionBackIcon />
          </CollectionIconButton>
          <Text accessibilityRole="header" style={styles.heading}>Set marker location</Text>
        </View>
      </View>
      <View style={styles.footer}>
        <Text accessibilityLiveRegion="polite" style={styles.hint}>
          {coordinate && !insideMap ? 'Move the pin inside the campus map' : 'Drag the map to move the pin'}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Confirm marker location"
          accessibilityState={{ disabled: !insideMap }}
          disabled={!insideMap}
          onPress={() => {
            setSelectedCoordinate(coordinate);
            onStageChange('details');
          }}
          style={({ pressed }) => [styles.confirm, (!insideMap || pressed) && styles.muted]}
        >
          <Text style={typography.body}>Confirm</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

export function MarkLocationPin() {
  return (
    <View pointerEvents="none" style={styles.pin}>
      <Svg width={30} height={42} viewBox="0 0 32 42" accessible={false}>
        <Path d="M16 40C11 33 1.5 22 1.5 16a14.5 14.5 0 0 1 29 0C30.5 22 21 33 16 40Z"
          fill={markLocationTheme.action} stroke={colors.text} strokeWidth={1.5} />
        <Circle cx={16} cy={15.5} r={6} fill={colors.surface} stroke={colors.text} strokeWidth={1.5} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, zIndex: 3 },
  position: { alignItems: 'center', paddingTop: spacing.xl },
  keyboardContent: { flex: 1 },
  formHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md },
  headerInset: { width: '100%', paddingHorizontal: spacing.lg, alignItems: 'center' },
  header: {
    ...floatingShadow, width: '100%', maxWidth: sizes.controlsMaxWidth,
    minHeight: sizes.searchHeight, alignItems: 'center', flexDirection: 'row',
    borderRadius: radii.control, backgroundColor: colors.surface,
  },
  heading: { ...typography.body, fontSize: 18, flex: 1, paddingRight: spacing.md },
  pin: { position: 'absolute', left: '50%', top: '50%', marginLeft: -15, marginTop: -40, zIndex: 1 },
  footer: {
    marginTop: 'auto', width: '100%', maxWidth: sizes.controlsMaxWidth,
    padding: spacing.md, flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    backgroundColor: colors.surface,
  },
  hint: { ...typography.caption, flex: 1 },
  confirm: {
    flex: 1.25, minHeight: sizes.touchTarget, alignItems: 'center', justifyContent: 'center',
    backgroundColor: markLocationTheme.action, borderRadius: radii.pill,
  },
  muted: { opacity: 0.5 },
});
