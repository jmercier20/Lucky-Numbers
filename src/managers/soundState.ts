import { Howl } from 'howler';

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

export class SoundController {
	sounds: Map<string, Howl> = new Map();
	private isMuted: boolean = false;

	load(name: string, config: SoundConfig) {
		if (this.sounds.has(name)) return;

		const howl = new Howl({
			src: Array.isArray(config.src) ? config.src : [config.src],

			volume: config.volume ?? 1,

			loop: config.loop ?? false,

			rate: config.rate ?? 1,
		});

		this.sounds.set(name, howl);

		this.setVolume(0.1);
	}

	play(name: string, rate?: number) {
		const sound = this.sounds.get(name);

		if (!sound) {
			if (name != '') console.error(`Sound not found: ${name}`);

			return new HowlSound({
				instance: sound,
				id: undefined,
				soundPromise: Promise.resolve(),
			});
		}

		const id = sound.play();

		if (rate !== undefined) {
			sound.rate(rate, id);
		}

		const soundPromise = new Promise<void>((resolve) => {
			sound.once(
				'end',

				() => {
					resolve();
				},

				id
			);
		});

		return new HowlSound({ id, soundPromise, instance: sound });
	}

	async playSequence(sounds: (string | { name: string; rate?: number })[]) {
		for (const sound of sounds) {
			if (typeof sound === 'string') {
				const howlSound = this.play(sound);

				await howlSound.soundPromise;
			} else {
				const howlSound = this.play(sound.name, sound.rate);

				await howlSound.soundPromise;
			}
		}
	}

	setVolume(volume: number) {
		return Howler.volume(volume);
	}

	stop(name: string, id?: number) {
		const sound = this.sounds.get(name);

		if (sound) sound.stop(id);
	}

	playWithOnEnd(name: string, onEnd: () => void, rate?: number) {
		const sound = this.sounds.get(name);

		if (!sound) {
			if (name != '') console.error(`Sound not found: ${name}`);

			return new HowlSound({ id: undefined, soundPromise: Promise.resolve() });
		}

		const id = sound.play();

		if (rate !== undefined) {
			sound.rate(rate, id);
		}

		sound.once('end', onEnd, id);

		const soundPromise = new Promise<void>((resolve) => {
			sound.once(
				'end',

				() => {
					resolve();
				},

				id
			);
		});

		return new HowlSound({ id, soundPromise });
	}

	stopAll() {
		this.sounds.forEach((s) => s.stop());
	}

	setMute(muted: boolean) {
		this.isMuted = muted;

		Howler.mute(muted);
	}

	getMute() {
		return this.isMuted;
	}

	getVolume() {
		return Howler.volume();
	}

	fadeOut(name: string, duration: number = 1000, id?: number) {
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
				'fade',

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
