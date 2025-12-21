import { gsap } from 'gsap';
import { Container, Sprite, Texture } from 'pixi.js';
import config from '../configs/config';
import { getRandomInt } from '../helpers/helper';
import { ReelView } from './ReelView';

interface RowProps {
	id: number;
}

export class Row extends Container {
	private reels: ReelView[] = [];
	private btnOn!: Sprite;
	private btnRespin!: Sprite;

	private isActive: boolean = false;
	private id: number = 0;

	constructor({ id }: RowProps) {
		super();
		this.isActive = !!config.activeRows[id];
		this.id = id;
		this.init();

		this.setActive(this.isActive);
	}

	private init() {
		const bg = Sprite.from('reel');
		bg.scale.set(0.65);

		this.btnOn = Sprite.from('btn_on_active');
		this.btnOn.scale.set(0.65);
		this.btnOn.position.set(3, 15);
		this.btnOn.eventMode = 'static';
		this.btnOn.cursor = 'pointer';
		this.btnOn.on('pointerdown', this.btnOnClick);

		bg.x = this.btnOn.width;

		const reelContainer = new Container();
		for (let i = 0; i < config.cols; i++) {
			const rv = new ReelView(i);
			rv.setWindowSymbols(this.generateStartSymbols());
			rv.container.x = i * (config.symbolSize + config.gapH);
			rv.container.y = 10;
			this.reels.push(rv);
			reelContainer.addChild(rv.container);
		}
		// this.addChild(reelContainer);

		this.btnRespin = Sprite.from('respin_disable');
		this.btnRespin.scale.set(0.65);
		// this.addChild(btnRespin);
		this.btnRespin.position.set(bg.getBounds().right - 3, 15);
		this.addChild(this.btnOn, this.btnRespin, bg, reelContainer);
		reelContainer.position.x = (this.width - reelContainer.width) / 2;
	}

	public generateStartSymbols(): string[] {
		const arr: string[] = [];
		for (let j = 0; j < config.rows + 2; j++) {
			const id = getRandomInt(0, config.symbols.length - 1);
			arr.push(config.symbols[id] as string);
		}

		return arr;
	}

	public async spin(reelsData: string[][]): Promise<void> {
		const expected = config.rows + 2;
		const promises: Promise<void>[] = [];
		console.log('reelsData ::', reelsData);

		this.reels.forEach((rv, i) => {
			rv.startSpinCycle(100);
			const stopWindow = reelsData[i].slice(0, expected);
			const delay = 0.4 + i * 0.25;
			promises.push(
				new Promise((resolve) => {
					gsap.delayedCall(delay, () => {
						rv.requestStop(stopWindow).then(resolve);
					});
				})
			);

			return Promise.all(promises).then(() => void 0);
		});
	}

	public setActive(state: boolean): void {
		this.isActive = state;
		this.tint = state ? 0xffffff : 0x999999;
		const textureBtn = Texture.from(state ? 'btn_on_active' : 'btn_off_disable');
		this.btnOn.texture = textureBtn;

		config.activeRows[this.id] = +this.isActive;
		console.log(config.activeRows);
	}

	public setActiveRespin(state: boolean): void {
		const textureBtn = Texture.from(state ? 'respin_active' : 'respin_disable');
		this.btnRespin.texture = textureBtn;
	}

	private btnOnClick = () => {
		this.setActive(!this.isActive);
	};

	public getIsActive(): boolean {
		return this.isActive;
	}
}
