import { useEffect, useRef } from 'react';
import { watchTurnDistanceMeters } from '../services/routeNavigation.mjs';
import { playVoicePrompt } from '../services/voiceGuidance';

const turnPrompts = { left: 'Turn left.', right: 'Turn right.', u_turn: 'Make a U-turn.' };

export default function useNavigationVoice(tracker, active, guidance, { voiceEnabled, voiceLanguage, volume }) {
  const session = useRef(null);
  const cancel = useRef(null);
  const audible = active && voiceEnabled && volume > 0;

  useEffect(() => {
    return () => { cancel.current?.(); };
  }, [audible, tracker]);

  useEffect(() => {
    if (!active || !guidance || guidance.status === 'waiting_for_location') return;
    if (session.current?.tracker !== tracker) {
      session.current = { tracker, turns: new Set(), status: null, arrived: false };
    }
    const route = session.current;
    const previousStatus = route.status;
    route.status = guidance.status;
    let prompt;
    if (route.arrived) return;
    if (guidance.status === 'arrived') {
      route.arrived = true;
      prompt = 'You have arrived.';
    } else if (guidance.status === 'off_route' && previousStatus !== 'off_route') {
      prompt = 'Off route. Return to the marked path.';
    } else if (guidance.status === 'en_route') {
      const next = guidance.nextTurn;
      const turn = guidance.crossedTurn ?? (next?.distanceMeters <= watchTurnDistanceMeters ? next : null);
      if (turn && !route.turns.has(turn.id)) {
        route.turns.add(turn.id);
        prompt = turnPrompts[turn.direction];
      }
    }

    if (prompt && audible) cancel.current = playVoicePrompt(prompt, { volume, voiceLanguage });
  }, [active, audible, guidance, tracker, voiceLanguage, volume]);
}
