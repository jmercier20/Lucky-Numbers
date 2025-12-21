import { Container, Sprite } from 'pixi.js';

export class Background extends Container {
	constructor() {
		super();
		this.createBackground();
	}

	private createBackground() {
		const bg = Sprite.from('bg');
		bg.anchor.set(0.5);
		this.addChild(bg);
	}
}
