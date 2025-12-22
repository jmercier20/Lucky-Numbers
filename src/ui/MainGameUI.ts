import { SLOT_MACHINE_EVENTS, UI_EVENTS } from '../configs/events';
import { Button, GUIManager, SpriteComponent, TextComponent } from '../core/gui/index';
import globalEventEmitter from '../engine/GlobalEventEmitters';
import { EngineState } from '../types';
import Balance from './Balance';
import Bet from './Bet';

export class MainGameUI {
	public guiManager: GUIManager;
	private eventEmitter = globalEventEmitter;
	private btnSpin!: Button;
	private btnMenu!: Button;
	private btnAutospin!: Button;

	constructor() {
		this.guiManager = new GUIManager();
		this.init();
		this.addEventListeners();
	}

	private init(): void {
		const bg = new SpriteComponent({
			texture: 'bgUI',
			anchor: { x: 0.5, y: 0.5 },
		});
		this.guiManager.addComponent(bg);

		const board = new SpriteComponent({
			texture: 'panelUI',
			anchor: { x: 0.5, y: 0.5 },
		});
		this.guiManager.addComponent(board);

		this.btnSpin = new Button({
			normalTexture: 'btnSpinActive',
			pressedTexture: 'btnSpinPress',
			disabledTexture: 'btnSpinDisabled',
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
		this.btnSpin.scale.set(0.8);
		this.guiManager.addComponent(this.btnSpin);

		this.btnMenu = new Button({
			normalTexture: 'iconMenu',
			label: 'iconMenu',
			textStyle: {
				fontFamily: 'Arial',
				fontSize: 12,
				fill: 0xffffff,
			},
			onClick: () => {
				this.eventEmitter.emit(UI_EVENTS.PLAY_BUTTON_CLICKED);
			},
		});
		this.btnMenu.scale.set(0.8);
		this.btnMenu.position.set(-240, 0);
		this.guiManager.addComponent(this.btnMenu);

		this.btnAutospin = new Button({
			normalTexture: 'iconAutospin',
			label: 'iconAutospin',
			textStyle: {
				fontFamily: 'Arial',
				fontSize: 12,
				fill: 0xffffff,
			},
			onClick: () => {
				this.eventEmitter.emit(UI_EVENTS.PLAY_BUTTON_CLICKED);
			},
		});
		this.btnAutospin.scale.set(0.8);
		this.btnAutospin.position.set(240, 0);
		this.guiManager.addComponent(this.btnAutospin);

		const balance = new Balance();
		balance.position.set(0, -40);
		this.guiManager.addChild(balance);
		// balance.position.set(0, (bg.height - balance.height) / 2);
		balance.position.set(-175, -balance.height / 2);

		const bet = new Bet();
		bet.position.set(0, -40);
		this.guiManager.addChild(bet);
		// bet.position.set(0, (bg.height - bet.height) / 2);
		bet.position.set(65, -bet.height / 2);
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
