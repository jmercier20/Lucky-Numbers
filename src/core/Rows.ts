import { Container } from 'pixi.js';
import config from '../configs/config';
import { SLOT_MACHINE_EVENTS } from '../configs/events';
import globalEventEmitter from '../engine/GlobalEventEmitters';
import { SpinDisplay } from '../types';
import { Row } from './Row';

export class Rows extends Container {
	private rows: Row[] = [];

	constructor() {
		super();
		this.init();
		this.addListeners();

		this.pivot.set(this.width / 2, this.height / 2);
	}

	private addListeners() {
		globalEventEmitter.on(
			SLOT_MACHINE_EVENTS.SPIN_PREPARED,
			(obj: { display: SpinDisplay; callback: () => void }) => {
				this.spin(obj.display, obj.callback);
			}
		);
	}

	private init() {
		for (let i = 0; i < config.gameRows; i++) {
			const element = new Row({ id: i });
			this.rows.push(element);
			element.y = i * (config.symbolSize + config.gapV);
			this.addChild(element);
		}
	}

	async spin(display: SpinDisplay, callback?: () => void) {
		const promises: Promise<void>[] = [];
		this.rows.forEach((row) => {
			if (!row.getIsActive()) return;
			promises.push(row.spin(display.reels));
		});
		await Promise.all(promises).then(() => callback && callback());
	}
}
