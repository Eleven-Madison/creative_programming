export const travelModes = [
  {
    id: 'cycling', label: 'Cycling', icon: require('../assets/Bicycle.png'),
    barrierTypes: ['bicycle-lane', 'steep-slope', 'uneven-road', 'narrow-path'],
  },
  {
    id: 'wheelchair', label: 'Wheelchair', icon: require('../assets/WheelChair.png'),
    barrierTypes: ['steep-slope', 'steps', 'narrow-path', 'uneven-road', 'accessibility'],
  },
  {
    id: 'heavy-load', label: 'Carrying a heavy load', icon: require('../assets/HeavyBaggage.png'),
    barrierTypes: ['steps', 'steep-slope', 'uneven-road', 'narrow-path'],
  },
  {
    id: 'low-vision', label: 'Visual impairment', icon: require('../assets/Blind.png'),
    barrierTypes: ['tactile-paving', 'steps', 'uneven-road', 'narrow-path'],
  },
];

export const barrierTypeIcons = {
  accessibility: require('../assets/Accessibility.png'),
  'bicycle-lane': require('../assets/BicycleLane.png'),
  'narrow-path': require('../assets/NarrowPath.png'),
  'steep-slope': require('../assets/SteepSlope.png'),
  steps: require('../assets/Steps.png'),
  'tactile-paving': require('../assets/TactilePaving.png'),
  'uneven-road': require('../assets/UnevenRoad.png'),
  warning: require('../assets/others.png'),
};

export function getBarrierTypesForMode(modeId) {
  return travelModes.find(({ id }) => id === modeId)?.barrierTypes ?? travelModes[0].barrierTypes;
}
