import { SYMBOL_ASSETS } from './assets';
import config from './configs/config';
import { SLOT_MACHINE_EVENTS } from './configs/events';
import { SlotMachineEngine } from './engine/SlotMachineEngine';
import type { EngineConfig, WinLine } from './types';
import { GameView } from './ui/GameView';
import { MainGameUI } from './ui/MainGameUI';

export class Game {
	private view: GameView;
	private gameUI!: MainGameUI;
	private engine: SlotMachineEngine;
	private msgEl = document.querySelector('#overlay .message') as HTMLDivElement;
	// private spinBtn = document.getElementById('spin') as HTMLButtonElement;
	private lastResult: {
		windows: string[][];
		winRows: number[];
		isWin: boolean;
		winAmount?: number;
		winLines: WinLine[];
	} | null = null;

	constructor(mount: HTMLElement) {
		const VISIBLE = config.rows;
		const conf: EngineConfig = {
			visibleCount: VISIBLE,
			reels: config.startPositions as { symbols: string[] }[],
		};
		this.engine = new SlotMachineEngine(conf);
		this.view = new GameView(mount, VISIBLE);

		// this.mainContainer.addChild(menu.guiManager);
	}

	async init() {
		await this.view.init(SYMBOL_ASSETS);
		this.gameUI = new MainGameUI();
		this.gameUI.guiManager.position.set(
			config.width / 2,
			config.height - this.gameUI.guiManager.height / 2
		);
		const cont = this.view.getMainContainer();
		cont.addChild(this.gameUI.guiManager);
		//
		// this.view.getMainContainer().addChild(this.gameUI.guiManager);

		this.engine.on(SLOT_MACHINE_EVENTS.STATE_CHANGED, ({ newState }) => {
			if (newState === 'SPINNING') {
				// this.spinBtn.disabled = true;
				this.msgEl.classList.remove('show');
				this.view.clearHighlights();
				this.lastResult = null;
			}
			if (newState === 'READY') {
				// this.spinBtn.disabled = false;
			}
		});

		this.engine.on(
			SLOT_MACHINE_EVENTS.SPIN_PREPARED,
			({ display, isWin, winRows, winLines, winAmount, callback }) => {
				const windows = display.reels;
				this.lastResult = { windows, winRows, isWin, winAmount, winLines };

				this.view.playSpin(windows).then(() => {
					if (this.lastResult?.isWin) {
						this.view.highlightLines(this.lastResult.winLines);
						this.msgEl.textContent = `Congratulations! +${this.lastResult.winAmount}`;
						this.msgEl.classList.add('show');
					} else {
						this.msgEl.textContent = 'Try again!';
					}
					callback();
				});
			}
		);

		// this.spinBtn.addEventListener('click', () => this.engine.spin());
	}
}
