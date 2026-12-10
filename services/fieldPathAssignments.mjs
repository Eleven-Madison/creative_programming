// The base map models West Hongfeng Road as one line, without separate sidewalks.
// R005 describes the public sidewalk itself. Use this span as a corridor-level proxy.
// Doorway reports do not establish that the adjoining public road is blocked.
export const fieldPathAssignments = [
  { pointId: 'R005', from: [108.6505127, 34.2553362], to: [108.6499835, 34.2560579] },
];
