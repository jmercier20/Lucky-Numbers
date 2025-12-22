import { Sprite, Text, TextStyle } from 'pixi.js';
import { BaseComponent } from './BaseComponent';

export interface ButtonConfig {
	normalTexture: string;
	hoverTexture?: string;
	pressedTexture?: string;
	disabledTexture?: string;
	onClick?: () => void;
	onHover?: () => void;
	onOut?: () => void;
	label?: string;
	text?: string;
	textStyle?: Partial<TextStyle>;
	textAnchor?: { x: number; y: number };
	textOffset?: { x: number; y: number };
}

/**
 * Button - интерактивная кнопка с поддержкой различных состояний и текста
 *
 * @example
 * // Создание простой кнопки с текстом
 * const spinButton = new Button('spin_btn', {
 * 	normalTexture: Texture.from('button_normal.png'),
 * 	hoverTexture: Texture.from('button_hover.png'),
 * 	pressedTexture: Texture.from('button_pressed.png'),
 * 	text: 'SPIN',
 * 	textStyle: {
 * 		fontSize: 24,
 * 		fill: 0xffffff,
 * 		fontWeight: 'bold'
 * 	},
 * 	onClick: () => console.log('Spin button clicked!')
 * });
 *
 * @example
 * // Кнопка с кастомным позиционированием текста
 * const menuButton = new Button('menu_btn', {
 * 	normalTexture: Texture.from('menu_bg.png'),
 * 	text: 'Menu',
 * 	textOffset: { x: 0, y: -5 },
 * 	textStyle: { fontSize: 18, fill: 0x00ff00 }
 * });
 */
export class Button extends BaseComponent {
	private normalSprite!: Sprite;
	private hoverSprite?: Sprite;
	private pressedSprite?: Sprite;
	private disabledSprite?: Sprite;
	private textObject?: Text;
	private config: ButtonConfig;

	constructor(config: ButtonConfig) {
		super(config.label || config.normalTexture);
		this.config = config;
		this.createSprites();
		this.createText();
		this.setupEvents();

		this.pivot.set(this.width / 2, this.height / 2);
	}

	private createSprites(): void {
		// Normal state sprite
		this.normalSprite = Sprite.from(this.config.normalTexture);
		this.addChild(this.normalSprite);

		// Hover state sprite
		if (this.config.hoverTexture) {
			this.hoverSprite = Sprite.from(this.config.hoverTexture);
			this.hoverSprite.visible = false;
			this.addChild(this.hoverSprite);
		}

		// Pressed state sprite
		if (this.config.pressedTexture) {
			this.pressedSprite = Sprite.from(this.config.pressedTexture);
			this.pressedSprite.visible = false;
			this.addChild(this.pressedSprite);
		}

		// Disabled state sprite
		if (this.config.disabledTexture) {
			this.disabledSprite = Sprite.from(this.config.disabledTexture);
			this.disabledSprite.visible = false;
			this.addChild(this.disabledSprite);
		}
	}

	private createText(): void {
		if (!this.config.text) return;

		const defaultStyle: Partial<TextStyle> = {
			fontFamily: 'Arial',
			fontSize: 16,
			fill: 0xffffff,
			align: 'center',
		};

		const style = { ...defaultStyle, ...this.config.textStyle };
		this.textObject = new Text({
			text: this.config.text,
			style: style,
		});

		// Set text anchor (default to center)
		const textAnchor = this.config.textAnchor || { x: 0.5, y: 0.5 };
		this.textObject.anchor.set(textAnchor.x, textAnchor.y);

		// Position text (default to center of normal sprite)
		const offset = this.config.textOffset || { x: 0, y: 0 };
		this.textObject.position.set(
			this.normalSprite.width * 0.5 + offset.x,
			this.normalSprite.height * 0.5 + offset.y
		);

		this.addChild(this.textObject);
	}

	private setupEvents(): void {
		// this.on('pointerdown', this.onPointerDown.bind(this));
		this.on('pointerup', this.onPointerUp.bind(this));
		this.on('pointerover', this.onPointerOver.bind(this));
		this.on('pointerout', this.onPointerOut.bind(this));
		this.on('pointerdown', this.onClick.bind(this));

		if (this.config.onClick) {
			this.eventMode = 'static';
			this.cursor = 'pointer';
		}
	}

	private onPointerDown(): void {
		if (!this.isEnabled) return;
		this.showPressedState();
	}

	private onPointerUp(): void {
		if (!this.isEnabled) return;
		this.showNormalState();
	}

	private onPointerOver(): void {
		if (!this.isEnabled) return;
		this.showHoverState();
		if (this.config.onHover) {
			this.config.onHover();
		}
	}

	private onPointerOut(): void {
		if (!this.isEnabled) return;
		this.showNormalState();
		if (this.config.onOut) {
			this.config.onOut();
		}
	}

	private onClick(): void {
		if (!this.isEnabled) return;
		if (this.config.onClick) {
			this.config.onClick();

			this.showPressedState();
		}
	}

	private showNormalState(): void {
		this.normalSprite.visible = true;
		if (this.hoverSprite) this.hoverSprite.visible = false;
		if (this.pressedSprite) this.pressedSprite.visible = false;
		if (this.disabledSprite) this.disabledSprite.visible = false;
	}

	private showHoverState(): void {
		if (this.hoverSprite) {
			this.normalSprite.visible = false;
			this.hoverSprite.visible = true;
			if (this.pressedSprite) this.pressedSprite.visible = false;
			if (this.disabledSprite) this.disabledSprite.visible = false;
		}
	}

	private showPressedState(): void {
		if (this.pressedSprite) {
			this.normalSprite.visible = false;
			if (this.hoverSprite) this.hoverSprite.visible = false;
			this.pressedSprite.visible = true;

			if (this.disabledSprite) this.disabledSprite.visible = false;
		}
	}

	private showDisabledState(): void {
		if (this.disabledSprite) {
			this.normalSprite.visible = false;
			if (this.hoverSprite) this.hoverSprite.visible = false;
			if (this.pressedSprite) this.pressedSprite.visible = false;
			this.disabledSprite.visible = true;
		} else {
			this.showNormalState();
		}
	}

	public disable(): void {
		super.disable();
		this.showDisabledState();
	}

	public enable(): void {
		super.enable();
		this.showNormalState();
	}

	/**
	 * Устанавливает текст на кнопке
	 * @param text - новый текст для отображения
	 */
	public setText(text: string): void {
		this.config.text = text;
		if (this.textObject) {
			this.textObject.text = text;
		} else if (text) {
			this.createText();
		}
	}

	/**
	 * Получает текущий текст
	 * @returns текущий текст или undefined
	 */
	public getText(): string | undefined {
		return this.config.text;
	}

	/**
	 * Обновляет стиль текста
	 * @param style - объект со стилями для применения
	 */
	public setTextStyle(style: Partial<TextStyle>): void {
		this.config.textStyle = { ...this.config.textStyle, ...style };
		if (this.textObject) {
			Object.assign(this.textObject.style, style);
		}
	}

	/**
	 * Получает объект текста для прямого управления
	 * @returns PIXI.Text объект или undefined
	 */
	public getTextObject(): Text | undefined {
		return this.textObject;
	}

	/**
	 * Скрывает текст
	 */
	public hideText(): void {
		if (this.textObject) {
			this.textObject.visible = false;
		}
	}

	/**
	 * Показывает текст
	 */
	public showText(): void {
		if (this.textObject) {
			this.textObject.visible = true;
		}
	}

	public initialize(): void {
		this.showNormalState();
	}

	public destroy(): void {
		if (this.textObject) {
			this.textObject.destroy();
			this.textObject = undefined;
		}
		this.removeAllListeners();
		this.removeChildren();
	}
}
