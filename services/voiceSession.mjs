export function createVoiceSession() {
  const spoken = new Set();
  return function nextMessage(guidance) {
    if (!guidance || spoken.has('arrival')) return '';
    if (guidance.status === 'en_route' && !guidance.offRouteFixes) spoken.delete('off-route');
    const words = [];
    for (const { id, text } of guidance.voiceCues ?? []) {
      if (spoken.has(id)) continue;
      spoken.add(id);
      // A noisy GPS fix can move back across the advance-warning threshold.
      if (id.endsWith('-now')) spoken.add(id.slice(0, -4) + '-ahead');
      words.push(text);
    }
    return words.join(' ');
  };
}
