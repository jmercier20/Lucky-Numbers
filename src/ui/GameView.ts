import { gsap } from 'gsap';
import * as PIXI from 'pixi.js';
import { Container } from 'pixi.js';
import { UI_ASSETS } from '../assets';
import config from '../configs/config';
import { Background } from '../core/Background';
import { Frame } from '../core/Frame';
import { Logo } from '../core/Logo';
import { ReelView } from '../core/ReelView';
import { Row } from '../core/Row';
import { Rows } from '../core/Rows';
import { SelectNumbers } from '../core/SelectNumbers';
import type { WinCell, WinLine } from '../types';

declare global {
	var __PIXI_APP__: PIXI.Application;
}

export class GameView {
	readonly app = new PIXI.Application();
	private board = new PIXI.Container({ label: 'board' });
	private mainContainer = new PIXI.Container({ label: 'mainContainer' });
	private reels: ReelView[] = [];
	private rows: Row[] = [];
	private readonly cols = config.cols;
	private readonly symbolSize = config.symbolSize;

	constructor(
		private mount: HTMLElement,
		private readonly rowsVisible: number
	) {}

	async init(assets: { alias: string; src: string }[]) {
		await this.app.init({ background: '#0e0f14', resizeTo: window, antialias: true });
		globalThis.__PIXI_APP__ = this.app;
		this.mount.appendChild(this.app.canvas);
		this.app.stage.addChild(this.mainContainer);
		config.width = this.app.renderer.width;
		config.height = this.app.renderer.height;
		PIXI.Assets.addBundle('symbols', assets);
		PIXI.Assets.addBundle('assets', UI_ASSETS);
		await PIXI.Assets.loadBundle(['symbols', 'assets']);

		const bg = new Background();
		bg.position.set(this.app.renderer.width / 2, this.app.renderer.height / 2);
		this.mainContainer.addChild(bg);

		const logo = new Logo();
		logo.scale.set(0.5);
		logo.position.set(config.width / 2, 50);
		this.mainContainer.addChild(logo);

		const selectNumbers = new SelectNumbers();
		selectNumbers.scale.set(0.65);
		this.board.addChild(selectNumbers);

		const gameBoard = new Container();
		this.board.addChild(gameBoard);

		const frame = new Frame();
		frame.scale.set(0.65);
		frame.position.set(0, 0);
		// this.board.addChild(frame);
		gameBoard.addChild(frame);

		const rows = new Rows();
		rows.position.set(0, 0);
		// this.board.addChild(rows);
		gameBoard.addChild(rows);

		gameBoard.position.set(0, selectNumbers.height / 2 + gameBoard.height / 2 + 30);

		this.app.stage.addChild(this.board);
		this.centerBoard();
		window.addEventListener('resize', () => this.centerBoard());
	}

	private centerBoard() {
		this.board.x = this.app.renderer.width / 2;
		this.board.y = this.app.renderer.height / 2;
	}

	public playSpin(stopWindows: string[][]): Promise<void> {
		const expected = this.rowsVisible + 2;
		const promises: Promise<void>[] = [];

		this.reels.forEach((rv, i) => {
			rv.startSpinCycle(100);
			const stopWindow = stopWindows[i].slice(0, expected);
			const delay = 0.4 + i * 0.25;
			promises.push(
				new Promise((resolve) => {
					gsap.delayedCall(delay, () => {
						rv.requestStop(stopWindow).then(resolve);
					});
				})
			);
		});

		return Promise.all(promises).then(() => void 0);
	}

	public highlightCells(cells: WinCell[]) {
		const grouped: number[][] = [];
		cells.forEach(({ reel, row }) => {
			if (!grouped[reel]) grouped[reel] = [];
			grouped[reel].push(row);
		});

		grouped.forEach((rows, index) => {
			this.reels[index]?.highlightVisibleRow(rows);
		});
	}

	public highlightLines(lines: WinLine[]) {
		let arrCells: WinCell[] = [];
		for (const line of lines) arrCells = arrCells.concat(line.cells);
		this.highlightCells(arrCells);
	}

	public clearHighlights() {
		this.reels.forEach((rv) => rv.clearHighlights());
	}

	public getMainContainer(): PIXI.Container {
		return this.mainContainer;
	}
}
