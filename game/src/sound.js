// Tiny synthesised sounds with WebAudio: no audio files, nothing fetched.
// The context is created on the first user gesture, so browsers that block
// sound before interaction stay silent instead of throwing.

export function createSound() {
  let context = null;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function blip(frequency, duration, type, gainValue, slideTo) {
    const ctx = ensure();
    if (!ctx) return;
    try {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
      gain.gain.setValueAtTime(gainValue, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start();
      oscillator.stop(ctx.currentTime + duration);
    } catch {
      // Sound is garnish: a failure here never stops the game.
    }
  }

  return {
    /** Call from a user gesture so the browser unlocks audio. */
    unlock() { ensure(); },
    shoot() { blip(880, 0.08, 'square', 0.04, 440); },
    kill() { blip(320, 0.18, 'sawtooth', 0.08, 60); },
    hit() { blip(160, 0.3, 'sawtooth', 0.12, 40); },
    powerup() { blip(520, 0.1, 'triangle', 0.1); setTimeout(() => blip(780, 0.14, 'triangle', 0.1), 90); },
    wave() { blip(440, 0.12, 'triangle', 0.09); setTimeout(() => blip(660, 0.18, 'triangle', 0.09), 110); },
    over() { blip(330, 0.25, 'triangle', 0.1, 110); setTimeout(() => blip(220, 0.4, 'triangle', 0.1), 200); },
  };
}
