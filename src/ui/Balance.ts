import { Container, Sprite, Text } from 'pixi.js';

export default class Balance extends Container {
	private balanceAmount: number = 0;
	private balanceText!: Text;

	constructor() {
		super({ label: 'balance' });
		this.init();
	}

	private init(): void {
		const bg = Sprite.from('panelBalance');
		this.addChild(bg);

		this.balanceText = new Text(`$${this.balanceAmount.toFixed(2)}`, {
			fontFamily: 'Arial',
			fontSize: 24,
			fill: 0xffffff,
		});
		this.addChild(this.balanceText);
		this.balanceText.anchor.set(0.5, 0.5);
		this.balanceText.position.set(bg.width / 2, bg.height / 2);
	}
}
