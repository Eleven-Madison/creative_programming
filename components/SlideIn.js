import { useMemo } from 'react';
import { Animated } from 'react-native';
import { motion } from '../theme';

export default function SlideIn({ children, style, progress, from = 'bottom' }) {
  const translateY = useMemo(
    () => progress.interpolate({
      inputRange: [0, 1],
      outputRange: [from === 'top' ? -motion.entranceDistance : motion.entranceDistance, 0],
    }),
    [from, progress],
  );

  return (
    <Animated.View style={[style, { opacity: progress, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}
