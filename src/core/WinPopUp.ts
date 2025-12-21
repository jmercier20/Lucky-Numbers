import { Container } from 'pixi.js';

export class WinPopUp extends Container {
	constructor() {
		super();
		this.init();
	}

	private init() {
		console.log('WinPopUp component initialized');
	}
}
