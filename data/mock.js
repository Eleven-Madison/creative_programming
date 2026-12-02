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
