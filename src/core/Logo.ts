import { Container, Sprite } from 'pixi.js';

export class Logo extends Container {
	constructor() {
		super();
		this.init();
	}

	private init() {
		const bg = Sprite.from('logo');
		bg.anchor.set(0.5);
		this.addChild(bg);
	}
}
