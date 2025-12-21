import { Container, Sprite } from 'pixi.js';
import config from '../configs/config';
import { ReelType } from './ReelView';

interface SelectNumberProps {
	id: number;
}

export class SelectNumber extends Container {
	private sprite!: Sprite;
	private id: number;

	constructor({ id }: SelectNumberProps) {
		super();
		this.id = id;
		this.init();
	}

	private init() {
		const arrowsContainer = new Container();

		const upArrow = Sprite.from('arrow_up_default');
		// upArrow.anchor.set(0.5);
		upArrow.position.set(0, 0);
		arrowsContainer.addChild(upArrow);

		const downArrow = Sprite.from('arrow_down_default');
		// downArrow.anchor.set(0.5);
		downArrow.position.set(0, 50);
		arrowsContainer.addChild(downArrow);

		this.addChild(arrowsContainer);

		// this.sprite = Sprite.from(`${key}_${this.type}`); // Temporary hardcode for testing
		this.sprite = Sprite.from(`${config.symbols[0]}_${ReelType[this.id]}`); // Temporary hardcode for testing
		this.sprite.width = this.sprite.height = config.symbolSize;
		// this.sprite.anchor.set(0.5);
		this.sprite.position.set(30, 5);
		this.addChild(this.sprite);
	}
}
