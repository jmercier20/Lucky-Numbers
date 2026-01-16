import { Container, Sprite } from 'pixi.js';
import config from '../configs/config';
import { SelectNumber } from './SelectNumber';

export class SelectNumbers extends Container {
	private selecetContainer!: Container;
	private bg!: Sprite;

	constructor() {
		super();
		this.init();
		this.createSelectNumbers();
	}

	private init() {
		this.bg = Sprite.from('selected_numbers_frame');
		this.bg.anchor.set(0.5);
		this.addChild(this.bg);

		this.addChild((this.selecetContainer = new Container()));
	}

	private createSelectNumbers() {
		for (let i = 0; i < config.cols; i++) {
			const selectNumber = this.createSelectNumber(i);
			this.selecetContainer.addChild(selectNumber);
		}
		this.selecetContainer.position.set(
			-this.bg.width / 2 + 20,
			-this.selecetContainer.height / 2 + 5
		);
	}
	private createSelectNumber(id: number): SelectNumber {
		const selectNumber = new SelectNumber({ id });
		const spacing = 25;
		selectNumber.x = (selectNumber.width + spacing) * id;
		return selectNumber;
	}
}
