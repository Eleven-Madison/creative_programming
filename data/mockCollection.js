import { campusPoints } from './campus-points';

// Demo collection only: these dates are example save dates, not survey dates.
const examples = [
  { pointId: 'M003', name: 'Milan Building', address: 'Access path · Innovation Harbour', savedAt: '2026-12-10' },
  { pointId: 'R001', name: 'Human Settlements Building', address: 'South entrance · Innovation Harbour', savedAt: '2026-12-09' },
  { pointId: 'H008', name: 'Hanying Building', address: 'Main entrance · Innovation Harbour', savedAt: '2026-12-07' },
  { pointId: 'T001', name: 'Reading Center', address: 'Main entrance · Innovation Harbour', savedAt: '2026-12-04' },
  { pointId: 'B001', name: 'Campus Museum', address: 'Main entrance and B1 gym · Innovation Harbour', savedAt: '2026-12-01' },
  { pointId: 'T003', name: 'Reading Center', address: 'South entrance · Innovation Harbour', savedAt: '2026-11-28' },
  { pointId: 'R005', name: 'Human Settlements Footpath', address: 'Outside Human Settlements Building', savedAt: '2026-11-12' },
  { pointId: 'H002', name: 'Hanying Supermarket', address: 'Supermarket entrance · Innovation Harbour', savedAt: '2026-10-22' },
];

export const mockCollection = examples.map(example => {
  const point = campusPoints.find(({ id }) => id === example.pointId);
  return {
    ...example,
    id: example.pointId,
    type: point.kind,
    imageSource: point.photoSources?.approach ?? point.photoSources?.detail ?? null,
  };
});
