import { Application, Container, Sprite } from 'pixi.js';
import config from '../configs/config';
import { WinCell, WinLine } from '../types';
import { Background } from './Background';
import { Frame } from './Frame';
import { Logo } from './Logo';
import { ReelView } from './ReelView';
import { Rows } from './Rows';
import { SelectNumbers } from './SelectNumbers';

export default class Board extends Container {
	readonly app = new Application();
	// private board = new Container({ label: 'board' });
	private mainContainer = new Container({ label: 'mainContainer' });
	private reels: ReelView[] = [];
	private readonly cols = config.cols;
	private readonly symbolSize = config.symbolSize;
	private rowsVisible: number = config.rows;

	constructor(app: Application) {
		super({ label: 'board' });

		this.app = app;
		this.init();
	}

	init() {
		const bg = new Background();
		// bg.position.set(this.app.renderer.width / 2, this.app.renderer.height / 2);
		this.addChild(bg);

		const logo = new Logo();
		logo.scale.set(0.5);
		logo.position.set(0, -this.app.renderer.height / 2 + 50);
		this.addChild(logo);

		const gameBoard = new Container({ label: 'gameBoard' });
		this.addChild(gameBoard);

		const selectNumbers = new SelectNumbers();
		selectNumbers.scale.set(0.65);
		selectNumbers.position.set(0, -50);
		gameBoard.addChild(selectNumbers);

		const divider = Sprite.from('divider');
		divider.anchor.set(0.5);
		divider.scale.set(0.75);
		divider.position.set(0, -150);
		gameBoard.addChild(divider);

		const reelsContainer = new Container({ label: 'reelsContainer' });
		gameBoard.addChild(reelsContainer);

		const frame = new Frame();
		frame.scale.set(0.65);
		frame.position.set(0, 0);
		reelsContainer.addChild(frame);

		const rows = new Rows();
		rows.position.set(0, 0);
		reelsContainer.addChild(rows);

		reelsContainer.y = 120;

		// gameBoard.position.set(0, selectNumbers.height / 2 + gameBoard.height / 2 + 30);

		// this.centerBoard();
		window.addEventListener('resize', () => this.centerBoard());
	}

	private centerBoard() {
		this.x = this.app.renderer.width / 2;
		this.y = this.app.renderer.height / 2;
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

	public getMainContainer(): Container {
		return this.mainContainer;
	}
}
