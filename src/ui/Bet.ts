import { Container, Sprite, Text } from 'pixi.js';

export default class Bet extends Container {
	private betAmount: number = 0;
	private betText!: Text;

	constructor() {
		super({ label: 'bet' });
		this.init();
	}

	private init(): void {
		const bg = Sprite.from('panelBet');
		this.addChild(bg);

		this.betText = new Text(`$${this.betAmount.toFixed(2)}`, {
			fontFamily: 'Arial',
			fontSize: 18,
			fill: 0xffffff,
		});
		this.addChild(this.betText);
		this.betText.anchor.set(0.5, 0.5);
		this.betText.position.set(bg.width / 2, bg.height / 2);
	}
}
