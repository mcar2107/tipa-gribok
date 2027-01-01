import { music } from './game/music.ts';
import { game } from './game/state.ts';
import { min, round } from './constants.ts';
let audioCtx: AudioContext | undefined,
  musicNode: AudioBufferSourceNode | null = null,
  musicGain: GainNode,
  activeTheme = -1,
  startedAt = 0;
let musicData: string[] = [],
  musicLoading = false;
let musicBuffers: AudioBuffer[] = [],
  musicOffsets = music.map(() => {
    return 0;
  });

if (import.meta.webpackHot) {
  const playback = () => {
    return {
      audioCtx,
      musicNode,
      musicGain,
      activeTheme,
      startedAt,
      musicData,
      musicBuffers,
      musicOffsets,
    };
  };

  const previous = import.meta.webpackHot.data as ReturnType<typeof playback> | undefined;

  if (previous) {
    ({
      audioCtx,
      musicNode,
      musicGain,
      activeTheme,
      startedAt,
      musicData,
      musicBuffers,
      musicOffsets,
    } = previous);
  }

  import.meta.webpackHot.dispose((data) => {
    Object.assign(data, playback());
    audioCtx = undefined;
  });
}

export const setMusic = (tracks: string[]) => {
  if (musicData === tracks) return;
  musicNode?.stop();
  musicNode = null;
  activeTheme = -1;
  musicBuffers = [];
  musicLoading = false;
  musicData = tracks;
};

export const toggleTrack = () => {
  game.musicOff = !game.musicOff;

  try {
    localStorage.setItem('boom.musicOff', String(game.musicOff));
  } catch {
    // The music toggle still works when file:// storage is unavailable.
  }

  syncTrack();
};

export const audioStatus = () => {
  return {
    durations: musicBuffers.map((b) => {
      return b.duration;
    }),
    context: audioCtx?.state,
    activeTheme,
    loop: musicNode?.loop,
  };
};

const effects = {
  dive: [530, 115, 0.105, 'triangle'],
  jump: [180, 610, 0.17, 'square'],
  hit: [140, 46, 0.17, 'sawtooth'],
  coin: [950, 1560, 0.1, 'square'],
  bounce: [240, 840, 0.14, 'triangle'],
  hurt: [340, 63, 0.35, 'sawtooth'],
  clear: [410, 1290, 0.5, 'triangle'],
  click: [610, 800, 0.08, 'square'],
  fail: [330, 44, 0.7, 'triangle'],
} as const;

const loadTracks = (audioCtx: AudioContext) => {
  if (musicLoading) return;
  musicLoading = true;
  musicData.forEach((data, i) => {
    if (musicBuffers[i]) return;
    const bytes = Uint8Array.from(atob(data), (c) => {
      return c.charCodeAt(0);
    });

    audioCtx
      .decodeAudioData(bytes.buffer)
      .then((buf) => {
        if (musicData[i] !== data) return;
        // Some WebKit decoders include MP3 priming and final frame padding.
        const frames = music[i].seconds * buf.sampleRate;

        if (buf.length > frames) {
          const skip = min(buf.length - frames, round((1105 * buf.sampleRate) / 48000));
          const loop = audioCtx.createBuffer(
            buf.numberOfChannels,
            frames,
            buf.sampleRate
          );

          for (let c = 0; c < buf.numberOfChannels; c++)
            loop.copyToChannel(buf.getChannelData(c).subarray(skip, skip + frames), c);
          buf = loop;
        }

        musicBuffers[i] = buf;
        syncTrack();
      })
      .catch((e) => {
        return console.error('Music', i, e);
      });
  });
};

export const syncTrack = () => {
  if (!audioCtx) return;
  const enabled = game.mode === 'play' && !game.muted && !game.musicOff;
  const track = game.battle?.track ?? game.level.track;
  const theme = enabled
    ? music.findIndex(({ name }) => {
        return name === track;
      })
    : -1;

  if (activeTheme === theme) return;

  if (enabled && !musicBuffers[theme]) {
    loadTracks(audioCtx);

    return;
  }

  const t = audioCtx.currentTime,
    fade = enabled ? 0.32 : 0.055;

  if (musicNode) {
    musicOffsets[activeTheme] =
      (musicOffsets[activeTheme] + t - startedAt) % musicBuffers[activeTheme].duration;
    const volume = musicGain.gain.value;

    musicGain.gain.cancelScheduledValues(t);
    musicGain.gain.setValueAtTime(volume, t);
    musicGain.gain.linearRampToValueAtTime(0, t + fade);
    musicNode.stop(t + fade + 0.01);
    musicNode = null;
  }

  activeTheme = theme;
  if (!enabled) return;
  musicNode = audioCtx.createBufferSource();
  musicNode.buffer = musicBuffers[theme];
  musicNode.loop = true;
  musicGain = audioCtx.createGain();
  musicGain.gain.setValueAtTime(0, t);
  musicGain.gain.linearRampToValueAtTime(0.57, t + 0.2);
  musicNode.connect(musicGain);
  musicGain.connect(audioCtx.destination);
  startedAt = t;
  musicNode.start(t, musicOffsets[theme]);
};

const useMediaVolume = () => {
  try {
    // iOS silences ambient Web Audio when the ringer is muted.
    const session = 'audioSession' in navigator && navigator.audioSession;

    if (session && typeof session === 'object' && 'type' in session) {
      session.type = 'playback';
    }
  } catch {
    // Web Audio can still work if the browser refuses the session type.
  }
};

export const audioOn = () => {
  if (game.muted) return;
  if (!audioCtx) useMediaVolume();

  try {
    audioCtx ??= new AudioContext();

    if (audioCtx.state === 'suspended' || audioCtx.state === 'interrupted') {
      void audioCtx.resume().catch(() => {
        // A later user gesture can retry playback.
      });
    }
  } catch {
    // Keep playing if the browser cannot create an audio context.
  }
};

export const fx = (name: keyof typeof effects) => {
  if (game.muted || !audioCtx) return;
  const spec = effects[name];
  const a = audioCtx,
    o = a.createOscillator(),
    gain = a.createGain(),
    t = a.currentTime;

  o.type = spec[3];
  o.frequency.setValueAtTime(spec[0], t);
  o.frequency.exponentialRampToValueAtTime(spec[1], t + spec[2]);
  gain.gain.setValueAtTime(0.042, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + spec[2]);
  o.connect(gain);
  gain.connect(a.destination);
  o.start();
  o.stop(t + spec[2]);
};
