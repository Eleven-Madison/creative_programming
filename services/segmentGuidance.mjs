import { buildingEntrances } from './buildingEntrances.mjs';
import { fieldPathAssignments } from './fieldPathAssignments.mjs';

const doors = {
  'milan-gefei-door': 'Milan Building entrance on Gefei Road',
  'museum-level-door': 'Museum of Higher Engineering Education entrance',
  'reading-center-door': 'Reading Center entrance',
  'hanying-square-accessible': 'Hanying Building accessible entrance facing the square',
  'hanying-outer-steps': 'Hanying Building outer entrance',
  'hanying-square-west-stone': 'Hanying Building west stone-paved entrance',
  'hanying-square-east-stone': 'Hanying Building east stone-paved entrance',
};

function doorText(id) {
  if (!Object.hasOwn(doors, id)) return null;
  const details = buildingEntrances.find(door => door.id === id)?.description;
  return doors[id] + (details ? '. ' + details : '.');
}

export function createSegmentGuidance(coordinates, segments, route = {}) {
  const start = doorText(route.originEntranceId);
  const end = doorText(route.destinationEntranceId);
  const warnings = [];
  for (const assignment of fieldPathAssignments) {
    if (assignment.pointId !== 'R005') continue;
    const ends = [assignment.from.join(','), assignment.to.join(',')];
    for (const segment of segments) {
      const i = segment.coordinateIndex;
      const a = coordinates[i - 1].slice(0, 2).join(',');
      const b = coordinates[i].slice(0, 2).join(',');
      if ((a === ends[0] && b === ends[1]) || (a === ends[1] && b === ends[0])) {
        warnings.push(segment);
      }
    }
  }
  return function instruction(progress) {
    const cues = [];
    function add(id, text, announce = true) {
      cues.push({ id, text, announce });
    }
    if (progress.status === 'arrived') {
      add('arrival', end ? 'Arrived at the ' + end : 'You have arrived');
    } else if (progress.status === 'off_route') {
      add('off-route', 'Off route. Return to the marked path.');
    } else if (progress.status === 'en_route' && !progress.offRouteFixes) {
      const { nextTurn, progressMeters, remainingDistanceMeters } = progress;
      if (progressMeters <= 8) add('departure', start ? 'Start at the ' + start : 'Follow the marked path.');
      if (nextTurn) {
        const { id, direction, distanceMeters } = nextTurn;
        const action = { left: 'Turn left', right: 'Turn right', u_turn: 'Make a U-turn' }[direction];
        const atTurn = distanceMeters <= 5;
        const threshold = route.mode === 'cycling' ? 35 : 20;
        add('turn-' + id + (atTurn ? '-now' : '-ahead'),
          atTurn ? action + '.' : action + ' in ' + distanceMeters + ' m.', distanceMeters <= threshold);
      } else if (end && remainingDistanceMeters <= 45) {
        add('approach', 'Approach the ' + end);
      } else {
        add('continue', 'Continue along the marked path.', false);
      }
      if (warnings.some(s => progressMeters >= s.start - 20 && progressMeters <= s.start + s.length)) {
        add('hazard-R005', 'Parked bicycles were reported on the sidewalk and tactile paving along this section.');
      }
    }
    return {
      instruction: cues.map(cue => cue.text).join(' ') || null,
      voiceCues: cues.filter(cue => cue.announce),
    };
  };
}
