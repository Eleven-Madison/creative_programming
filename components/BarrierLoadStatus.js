import { Pressable, Text, View } from 'react-native';
import { spacing, typography } from '../theme';

export default function BarrierLoadStatus({ loading, error, retry }) {
  if (!loading && !error) return null;
  return (
    <View style={{ paddingVertical: spacing.sm }}>
      <Text accessibilityLiveRegion="polite" style={typography.caption}>
        {loading ? 'Loading barrier information…' : 'Could not load barrier information.'}
      </Text>
      {error && (
        <Pressable accessibilityRole="button" onPress={retry} style={{ paddingVertical: spacing.sm }}>
          <Text style={typography.button}>Retry</Text>
        </Pressable>
      )}
    </View>
  );
}
