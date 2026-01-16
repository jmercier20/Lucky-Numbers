import { Howl } from "howler";

export type SoundName = string;

export interface SoundConfig {
  src: string | string[];
  volume?: number;
  rate?: number;
  loop?: boolean;
}

export class HowlSound {
  constructor({
    instance,
    id,
    soundPromise,
  }: {
    instance?: Howl;
    id?: number;
    soundPromise: Promise<void>;
  }) {
    this.id = id;
    this.instance = instance;
    this.soundPromise = soundPromise;
  }
  instance?: Howl;
  id?: number;
  soundPromise: Promise<void>;
  changeRate(rate: number) {
    this.instance?.rate(rate, this.id);
  }
}

const MUSIC_TRACKS: SoundName[] = [
  "music_base_1",
  "music_base_2",
  "music_base_3",
  "music_idle",
  "music_bonus",
];

export class SoundController {
  sounds: Map<SoundName, Howl> = new Map();
  private keys: Set<string> = new Set();
  private isMuted: boolean = false;
  private isMusicMuted: boolean = false;
  private sfxVolume: number = 0.5;
  private musicVolume: number = 1;

  /**
   * Load/register a sound
   */
  load(name: SoundName, config: SoundConfig) {
    if (this.sounds.has(name)) return;

    const isMusic = MUSIC_TRACKS.includes(name);
    const volume = isMusic ? this.musicVolume : this.sfxVolume;
    const isMuted = isMusic ? this.isMusicMuted : this.isMuted;

    const howl = new Howl({
      src: Array.isArray(config.src) ? config.src : [config.src],
      volume: isMuted ? 0 : (config.volume ?? volume),
      loop: config.loop ?? false,
      rate: config.rate ?? 1,
      mute: isMuted,
    });

    this.sounds.set(name, howl);
  }

  /**
   * Play a sound by name
   */
  play(name: SoundName, rate?: number) {
    const sound = this.sounds.get(name);

    if (!sound) {
      if (name != "") console.error(`Sound not found: ${name}`);
      return new HowlSound({ instance: sound, id: undefined, soundPromise: Promise.resolve() });
    }

    const id = sound.play();

    if (rate !== undefined) {
      sound.rate(rate, id);
    }

    const soundPromise = new Promise<void>((resolve) => {
      sound.once(
        "end",
        () => {
          resolve();
        },
        id
      );
    });

    return new HowlSound({ id, soundPromise, instance: sound });
  }

  async playSequence(sounds: (SoundName | { name: SoundName; rate?: number })[]) {
    for (const sound of sounds) {
      if (typeof sound === "string") {
        const howlSound = this.play(sound);
        await howlSound.soundPromise;
      } else {
        const howlSound = this.play(sound.name, sound.rate);
        await howlSound.soundPromise;
      }
    }
  }

  setVolume(volume: number) {
    this.sfxVolume = volume;
    // Update volume for non-music sounds
    this.sounds.forEach((sound, name) => {
      if (!MUSIC_TRACKS.includes(name)) {
        sound.volume(this.isMuted ? 0 : volume);
      }
    });
  }
  /**
   * Stop a sound
   */
  stop(name: SoundName, id?: number) {
    const sound = this.sounds.get(name);
    if (sound) sound.stop(id);
  }

  playWithOnEnd(name: SoundName, onEnd: () => void, rate?: number) {
    const sound = this.sounds.get(name);

    if (!sound) {
      if (name != "") console.error(`Sound not found: ${name}`);
      return new HowlSound({ id: undefined, soundPromise: Promise.resolve() });
    }

    const id = sound.play();

    if (rate !== undefined) {
      sound.rate(rate, id);
    }

    sound.once("end", onEnd, id);

    const soundPromise = new Promise<void>((resolve) => {
      sound.once(
        "end",
        () => {
          resolve();
        },
        id
      );
    });

    return new HowlSound({ id, soundPromise });
  }

  /**
   * Stop all sounds
   */
  stopAll() {
    this.sounds.forEach((s) => s.stop());
  }

  setMute(muted: boolean) {
    this.isMuted = muted;
    // Mute/unmute only non-music sounds
    this.sounds.forEach((sound, name) => {
      if (!MUSIC_TRACKS.includes(name)) {
        sound.mute(muted);
      }
    });
  }

  getMute() {
    return this.isMuted;
  }

  getVolume() {
    return this.sfxVolume;
  }

  /**
   * Set volume for music tracks only
   */
  setMusicVolume(volume: number) {
    this.musicVolume = volume;
    MUSIC_TRACKS.forEach((trackName) => {
      const sound = this.sounds.get(trackName);
      if (sound) {
        sound.volume(this.isMusicMuted ? 0 : volume);
      }
    });
  }

  /**
   * Get current music volume
   */
  getMusicVolume() {
    return this.musicVolume;
  }

  /**
   * Set mute state for music tracks only
   */
  setMusicMute(muted: boolean) {
    this.isMusicMuted = muted;
    MUSIC_TRACKS.forEach((trackName) => {
      const sound = this.sounds.get(trackName);
      if (sound) {
        sound.mute(muted);
      }
    });
  }

  /**
   * Get music mute state
   */
  getMusicMute() {
    return this.isMusicMuted;
  }

  fadeOut(name: SoundName, duration: number = 1000, id?: number) {
    const sound = this.sounds.get(name);
    if (!sound) {
      console.error(`Sound not found: ${name}`);
      return Promise.resolve();
    }

    if (id === undefined) {
      const currentVolume = sound.volume() as number;
      return new Promise<void>((resolve) => {
        sound.fade(currentVolume, 0, duration);
        setTimeout(() => {
          sound.stop();
          sound.volume(currentVolume);
          resolve();
        }, duration);
      });
    }

    const currentVolume = sound.volume(id) as number;

    return new Promise<void>((resolve) => {
      sound.fade(currentVolume, 0, duration, id);
      sound.once(
        "fade",
        () => {
          sound.stop(id);
          resolve();
        },
        id
      );
    });
  }
}

const SoundState = new SoundController();
export default SoundState;
