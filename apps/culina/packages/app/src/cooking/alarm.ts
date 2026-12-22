// The end of a timer for the senses: vibration and a short beep from the Web Audio API (no sound
// file). Both only where the browser lets a page do it without asking; nothing otherwise. The audio
// context is made on a tap ("Start timer"), because browsers allow sound only after one.
interface AudioHost {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
}

let context: AudioContext | undefined;

/** Call from a tap: makes the audio context so that the alarm may sound later. */
export const primeAlarm = (): void => {
  if (context !== undefined) return;
  const host = globalThis as unknown as AudioHost;
  const Context = host.AudioContext ?? host.webkitAudioContext;
  if (Context === undefined) return;
  try {
    context = new Context();
  } catch {
    context = undefined;
  }
};

const beeps = (audio: AudioContext): void => {
  const start = audio.currentTime;
  for (let i = 0; i < 3; i += 1) {
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    tone.frequency.value = 880;
    gain.gain.setValueAtTime(0.2, start + i * 0.35);
    gain.gain.setValueAtTime(0, start + i * 0.35 + 0.2);
    tone.connect(gain);
    gain.connect(audio.destination);
    tone.start(start + i * 0.35);
    tone.stop(start + i * 0.35 + 0.22);
  }
};

/** Vibrates and beeps, each where it is allowed; never throws. */
export const ringAlarm = (): void => {
  try {
    globalThis.navigator.vibrate?.([300, 150, 300, 150, 300]);
  } catch {
    // Not allowed here: the banner is the alarm.
  }
  const audio = context;
  if (audio === undefined) return;
  try {
    if (audio.state === 'suspended') void audio.resume().catch(() => undefined);
    beeps(audio);
  } catch {
    // No sound where the browser refuses.
  }
};
