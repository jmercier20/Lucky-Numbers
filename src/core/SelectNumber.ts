import { Container, Sprite } from 'pixi.js';
import config from '../configs/config';
import GameModel from './GameModel';
import { ReelType } from './ReelView';

interface SelectNumberProps {
	id: number;
}

export class SelectNumber extends Container {
	private sprite!: Sprite;
	private id: number;
	private currentIndex: number = 0;
	private availableSymbols: string[] = [];

	constructor({ id }: SelectNumberProps) {
		super();
		this.id = id;
		this.initAvailableSymbols();
		this.init();
	}

	private initAvailableSymbols(): void {
		// Если id равен 1 или 3, исключаем последние два символа (treasure, lucky)
		if (this.id === 1 || this.id === 3) {
			this.availableSymbols = config.symbols.slice(0, -2);
		} else {
			this.availableSymbols = [...config.symbols];
		}
	}

	private init() {
		const arrowsContainer = new Container();

		const upArrow = Sprite.from('arrow_up_default');
		upArrow.position.set(0, 0);
		upArrow.eventMode = 'static';
		upArrow.cursor = 'pointer';
		upArrow.on('pointerdown', () => this.onArrowUp());
		arrowsContainer.addChild(upArrow);

		const downArrow = Sprite.from('arrow_down_default');
		downArrow.position.set(0, 30);
		downArrow.eventMode = 'static';
		downArrow.cursor = 'pointer';
		downArrow.on('pointerdown', () => this.onArrowDown());
		arrowsContainer.addChild(downArrow);

		this.addChild(arrowsContainer);

		// Инициализируем спрайт с первым символом
		this.createSymbolSprite();

		// Сохраняем начальное значение в GameModel
		this.updateGameModel();
	}

	private createSymbolSprite(): void {
		const key = this.availableSymbols[this.currentIndex];

		if (key === 'treasure' || key === 'lucky') {
			this.sprite = Sprite.from(`${key}`);
		} else {
			this.sprite = Sprite.from(`${key}_${ReelType[this.id]}`);
		}

		this.sprite.width = this.sprite.height = config.symbolSize;
		this.sprite.position.set(35, 5);
		this.addChild(this.sprite);
	}

	private updateSymbolSprite(): void {
		const key = this.availableSymbols[this.currentIndex];

		let textureName: string;
		if (key === 'treasure' || key === 'lucky') {
			textureName = key;
		} else {
			textureName = `${key}_${ReelType[this.id]}`;
		}

		this.sprite.texture = Sprite.from(textureName).texture;
	}

	private onArrowUp(): void {
		// Переходим к предыдущему символу (циклически)
		this.currentIndex--;
		if (this.currentIndex < 0) {
			this.currentIndex = this.availableSymbols.length - 1;
		}
		this.updateSymbolSprite();
		this.updateGameModel();
	}

	private onArrowDown(): void {
		// Переходим к следующему символу (циклически)
		this.currentIndex++;
		if (this.currentIndex >= this.availableSymbols.length) {
			this.currentIndex = 0;
		}
		this.updateSymbolSprite();
		this.updateGameModel();
	}

	private updateGameModel(): void {
		const selectedSymbol = this.availableSymbols[this.currentIndex];
		GameModel.setSelectedSymbol(this.id, selectedSymbol);
	}

	// Публичные методы для внешнего доступа
	public getCurrentSymbol(): string {
		return this.availableSymbols[this.currentIndex];
	}

	public setSymbolByValue(symbol: string): void {
		const index = this.availableSymbols.indexOf(symbol);
		if (index !== -1) {
			this.currentIndex = index;
			this.updateSymbolSprite();
			this.updateGameModel();
		}
	}

	public setSymbolByIndex(index: number): void {
		if (index >= 0 && index < this.availableSymbols.length) {
			this.currentIndex = index;
			this.updateSymbolSprite();
			this.updateGameModel();
		}
	}
}
