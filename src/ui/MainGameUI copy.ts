import config from '../configs/config';
import { SLOT_MACHINE_EVENTS, UI_EVENTS } from '../configs/events';
import { Button, GUIManager, SpriteComponent, TextComponent } from '../core/gui/index';
import globalEventEmitter from '../engine/GlobalEventEmitters';
import { EngineState } from '../types';

export class MainGameUI {
	public guiManager: GUIManager;
	private eventEmitter = globalEventEmitter;
	private btnSpin!: Button;
	private btnMenu!: Button;

	constructor() {
		this.guiManager = new GUIManager();
		this.init();
		this.addEventListeners();
	}

	private init(): void {
		const board = new SpriteComponent({
			texture: 'guiBg',
			anchor: { x: 0.5, y: 0 },
		});
		this.guiManager.addComponent(board);

		this.btnSpin = new Button({
			normalTexture: 'play_regular',
			pressedTexture: 'play_press',
			disabledTexture: 'play_disable',
			label: 'btn_play',
			textStyle: {
				fontFamily: 'Arial',
				fontSize: 12,
				fill: 0xffffff,
			},
			onClick: () => {
				this.eventEmitter.emit(UI_EVENTS.PLAY_BUTTON_CLICKED);
			},
		});
		this.btnSpin.scale.set(0.3);
		this.btnSpin.position.set(config.width / 2 - 25, 22);
		this.guiManager.addComponent(this.btnSpin);

		this.btnMenu = new Button({
			normalTexture: 'menu_regular',
			pressedTexture: 'menu_press',
			label: 'btn_menu',
			textStyle: {
				fontFamily: 'Arial',
				fontSize: 12,
				fill: 0xffffff,
			},
			onClick: () => {
				console.log('Menu button clicked');
			},
		});
		this.btnMenu.scale.set(0.3);
		this.btnMenu.position.set(-(config.width / 2) + 25, 22);
		this.guiManager.addComponent(this.btnMenu);
	}

	private addEventListeners(): void {
		this.eventEmitter.on(
			SLOT_MACHINE_EVENTS.STATE_CHANGED,
			({ newState }: { newState: EngineState }) => {
				if (newState === 'SPINNING') this.btnSpin.disable();
				else this.btnSpin.enable();
			}
		);
	}

	// private onSpinButtonClick(): void {
	// 	// Emit spin request to game engine
	// 	this.eventEmitter.emit('spin_requested');
	// }

	private onBalanceUpdated(balance: number): void {
		const balanceText = this.guiManager.getComponent<TextComponent>('balance_text');
		if (balanceText) {
			balanceText.setText(`Balance: $${balance.toFixed(2)}`);
		}
	}

	private onBetUpdated(bet: number): void {
		const betText = this.guiManager.getComponent<TextComponent>('bet_text');
		if (betText) {
			betText.setText(`Bet: $${bet.toFixed(2)}`);
		}
	}

	private onWinUpdated(winAmount: number): void {
		const winText = this.guiManager.getComponent<TextComponent>('win_text');
		if (winText) {
			winText.setText(`Last Win: $${winAmount.toFixed(2)}`);
		}
	}

	public resize(width: number, height: number): void {
		this.guiManager.resize(width, height);
	}

	public destroy(): void {
		this.guiManager.destroy();
	}
}
