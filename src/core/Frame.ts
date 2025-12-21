import { Container, Sprite } from 'pixi.js';

export class Frame extends Container {
	constructor() {
		super();
		this.init();
	}

	private init() {
		const bg = Sprite.from('frame_outer');
		bg.anchor.set(0.5);
		this.addChild(bg);
	}
}
