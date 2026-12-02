// Procedural Web Audio synthesizer for Cloverstone Garden (zero external audio files).
// Produces gentle water trickles, soil pats, harvest chimes, coin clinks, and dusk bells.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration, type = 'sine', gainPeak = 0.08, delay = 0, slideTo = null) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playWater() {
    tone(520, 0.09, 'sine', 0.06, 0, 740);
    tone(660, 0.1, 'sine', 0.05, 0.05, 880);
    tone(480, 0.11, 'triangle', 0.04, 0.1, 610);
  }

  function playPlant() {
    tone(220, 0.07, 'triangle', 0.08, 0, 150);
    tone(440, 0.09, 'sine', 0.04, 0.05, 520);
  }

  function playTill() {
    tone(175, 0.08, 'triangle', 0.09, 0, 110);
  }

  function playHarvest() {
    tone(523.25, 0.12, 'triangle', 0.08, 0);
    tone(659.25, 0.14, 'triangle', 0.07, 0.05);
    tone(783.99, 0.18, 'sine', 0.07, 0.1);
  }

  function playCoin() {
    tone(987.77, 0.1, 'sine', 0.07, 0);
    tone(1318.51, 0.2, 'sine', 0.08, 0.07);
  }

  function playDayEnd() {
    tone(392.0, 0.26, 'sine', 0.07, 0);
    tone(493.88, 0.28, 'sine', 0.06, 0.12);
    tone(587.33, 0.36, 'sine', 0.07, 0.24);
  }

  function playEmpty() {
    tone(210, 0.12, 'sawtooth', 0.035, 0, 165);
  }

  function handleEvent(ev) {
    if (muted) return;
    switch (ev.type) {
      case 'water':
      case 'refill':
        playWater();
        break;
      case 'plant':
      case 'compost':
        playPlant();
        break;
      case 'till':
      case 'weed':
        playTill();
        break;
      case 'harvest':
        playHarvest();
        break;
      case 'ship':
      case 'buy_seed':
      case 'buy_compost':
      case 'upgrade_can':
      case 'upgrade':
        playCoin();
        break;
      case 'end_day':
        playDayEnd();
        break;
      case 'empty_can':
        playEmpty();
        break;
      default:
        break;
    }
  }

  return {
    setMuted(flag) {
      muted = Boolean(flag);
    },
    isMuted() {
      return muted;
    },
    unlock() {
      ensureContext();
    },
    handleEvent,
  };
}
