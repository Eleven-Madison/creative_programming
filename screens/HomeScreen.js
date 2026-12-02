import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import IconButton from '../components/IconButton';
import SearchBar from '../components/SearchBar';
import TravelModePicker from '../components/TravelModePicker';
import { colors, floatingShadow, sizes, spacing } from '../theme';

const profileIcon = require('../assets/Personalise.png');

export default function HomeScreen({ map, onVoicePress, onProfilePress }) {
  const [travelMode, setTravelMode] = useState('cycling');

  return (
    <View style={styles.screen}>
      <View style={StyleSheet.absoluteFill}>{map}</View>
      <SafeAreaView pointerEvents="box-none" style={styles.overlay}>
        <View pointerEvents="box-none" style={styles.controls}>
          <SearchBar onVoicePress={onVoicePress} />
        </View>
        <View pointerEvents="box-none" style={[styles.controls, styles.toolbar]}>
          <TravelModePicker value={travelMode} onChange={setTravelMode} />
          <IconButton
            icon={profileIcon}
            iconSize={sizes.profileIcon}
            label="Personalization settings"
            onPress={onProfilePress}
            style={styles.profile}
          />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.mapBackground },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  controls: {
    width: '100%',
    maxWidth: sizes.controlsMaxWidth,
    alignSelf: 'center',
  },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  profile: {
    ...floatingShadow,
    width: sizes.bottomControl,
    height: sizes.bottomControl,
    backgroundColor: colors.accent,
  },
});
