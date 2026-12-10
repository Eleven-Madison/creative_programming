export const WATCH_SERVICE = 'f2371001-a829-4957-a138-08b177780212';
export const WATCH_COMMAND = 'f2371002-a829-4957-a138-08b177780212';
export const WATCH_TEST = 'VAAA'; // T, 0, 0

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const codes = { idle: 0, straight: 1, left: 2, right: 3, u_turn: 4, arrival: 5, hazard: 6, offRoute: 7, interrupted: 8 };

function packet(cue, buzz) {
  const code = codes[cue];
  return alphabet[19] + alphabet[32 | (code >> 4)] + alphabet[(code & 15) << 2] + alphabet[Number(buzz)];
}

// A session belongs to one route. Each call encodes the latest state for a BLE write with response.
export function createWatchNavigation() {
  const announced = new Set();
  let hadLocation = false;
  return function update(guidance, active = true) {
    if (!active) return packet('idle', false);
    if (!guidance || guidance.status === 'waiting_for_location') {
      return hadLocation ? announce('interrupted', 'interrupted') : packet('interrupted', false);
    }
    function announce(cue, id) {
      if (announced.has(id)) return packet(cue, false);
      announced.add(id);
      return packet(cue, true);
    }
    hadLocation = true;
    if (guidance.status === 'arrived') return announce('arrival', 'arrival');
    if (guidance.status === 'off_route') return announce('offRoute', 'off-route');
    if (guidance.offRouteFixes) return packet('interrupted', false);
    announced.delete('off-route');
    announced.delete('interrupted');
    const turn = guidance.nextTurn;
    const knownTurn = turn && ['left', 'right', 'u_turn'].includes(turn.direction);
    if (knownTurn && turn.distanceMeters <= 5) return announce(turn.direction, 'turn-' + turn.id);
    const hazard = guidance.voiceCues?.find(({ id }) => id.startsWith('hazard-'));
    if (hazard) return announce('hazard', hazard.id);
    return packet(knownTurn ? turn.direction : 'straight', false);
  };
}
