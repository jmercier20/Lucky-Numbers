import { Container, Sprite, Text } from 'pixi.js';
import config from '../configs/config';
import GameModel from '../core/GameModel';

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

		this.betText = new Text({
			text: `$${this.betAmount.toFixed(2)}`,
			style: {
				fontFamily: 'Arial',
				fontSize: 18,
				fill: 0xffffff,
			},
		});
		this.addChild(this.betText);
		this.betText.anchor.set(0.5, 0.5);
		this.betText.position.set(bg.width / 2, bg.height / 2);

		const plus = Sprite.from('iconPlus');
		plus.scale.set(1);
		plus.position.set(bg.width - plus.width - 7, bg.height / 2 - plus.height / 2);
		plus.eventMode = 'static';
		plus.cursor = 'pointer';
		plus.on('pointerdown', () => this.changeBet(1));
		this.addChild(plus);

		const minus = Sprite.from('iconMinus');
		minus.scale.set(1);

		minus.position.set(7, bg.height / 2 - minus.height / 2);
		minus.eventMode = 'static';
		minus.cursor = 'pointer';
		minus.on('pointerdown', () => this.changeBet(-1));
		this.addChild(minus);
	}

	private changeBet(direction: number): void {
		const configBets = config.bets;
		let currentIndex = configBets.indexOf(this.betAmount);
		if (currentIndex === -1) {
			currentIndex = 0;
		}
		currentIndex += direction;
		if (currentIndex < 0) {
			currentIndex = 0;
		} else if (currentIndex >= configBets.length) {
			currentIndex = configBets.length - 1;
		}
		this.betAmount = configBets[currentIndex];
		this.betText.text = `$${this.betAmount.toFixed(2)}`;

		// Сохраняем значение ставки в GameModel
		GameModel.betAmount = this.betAmount;
	}
}
