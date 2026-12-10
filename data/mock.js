// Map coordinates place the demo barriers near campus features for the prototype.
export const mockBarriers = [
  {
    id: 'library-east-entrance',
    name: 'Library East Entrance',
    condition: 'Steps at the entrance',
    barrierType: 'steps',
    description: 'The east entrance to the library has three steps from the footpath to the doorway.',
    mapCoordinate: [108.65270, 34.25704],
    previewPosition: { x: 73, y: 24 },
  },
  {
    id: 'north-path',
    name: 'North Path',
    condition: 'Steep slope',
    barrierType: 'steep-slope',
    description: 'The path climbs steeply near the junction with the main walkway.',
    mapCoordinate: [108.6501788, 34.2583927],
    previewPosition: { x: 23, y: 33 },
  },
  {
    id: 'student-center-plaza',
    name: 'Student Center Plaza',
    condition: 'Uneven paving',
    barrierType: 'uneven-road',
    description: 'Several paving stones are raised along the edge of the plaza.',
    mapCoordinate: [108.6511712, 34.2566561],
    previewPosition: { x: 51, y: 47 },
  },
  {
    id: 'sports-hall-side-gate',
    name: 'Sports Hall Side Gate',
    condition: 'Narrow passage',
    barrierType: 'narrow-path',
    description: 'The bollards beside the side gate leave a narrow gap.',
    mapCoordinate: [108.648104, 34.2586355],
    previewPosition: { x: 20, y: 76 },
  },
  {
    id: 'cafeteria-south-entrance',
    name: 'Cafeteria South Entrance',
    condition: 'Uneven path at a raised curb',
    barrierType: 'uneven-road',
    description: 'A raised curb interrupts the otherwise even path to the entrance.',
    mapCoordinate: [108.65353, 34.25679],
    previewPosition: { x: 78, y: 81 },
  },
  {
    id: 'east-bike-lane',
    name: 'East Campus Bike Lane',
    condition: 'Dedicated bicycle lane',
    barrierType: 'bicycle-lane',
    description: 'A marked bicycle lane follows the east campus road.',
    mapCoordinate: [108.65186, 34.25772],
    previewPosition: { x: 66, y: 42 },
  },
  {
    id: 'accessible-ramp',
    name: 'Library Accessible Ramp',
    condition: 'Step-free access',
    barrierType: 'accessibility',
    description: 'A step-free ramp provides an accessible entrance to the library.',
    mapCoordinate: [108.65222, 34.25737],
    previewPosition: { x: 39, y: 55 },
  },
  {
    id: 'south-tactile-paving',
    name: 'South Walkway Tactile Paving',
    condition: 'Tactile paving',
    barrierType: 'tactile-paving',
    description: 'Tactile paving guides pedestrians along the south walkway.',
    mapCoordinate: [108.65102, 34.25691],
    previewPosition: { x: 58, y: 70 },
  },
];

export const mockRoutes = [
  {
    id: 'balanced',
    durationMinutes: 7,
    distanceMeters: 546,
    label: 'Balanced',
    instruction: 'Continue straight for 120 m',
    nextInstruction: 'Then turn right',
  },
  {
    id: 'fewer-steps',
    durationMinutes: 10,
    distanceMeters: 812,
    label: 'Fewer steps',
    instruction: 'Follow the ramp for 80 m',
    nextInstruction: 'Then turn left',
  },
];

export const mockSettingsProfile = {
  name: 'Campus Guest',
  wristband: 'Campus Band 01',
};
