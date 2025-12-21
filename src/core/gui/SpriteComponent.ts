import { Sprite, Text, TextStyle, Texture } from 'pixi.js';
import { BaseComponent } from './BaseComponent';

export interface SpriteConfig {
	texture: string;
	label?: string;
	anchor?: { x: number; y: number };
	scale?: { x: number; y: number };
	tint?: number;
	text?: string;
	textStyle?: Partial<TextStyle>;
	textAnchor?: { x: number; y: number };
	textOffset?: { x: number; y: number };
}

export class SpriteComponent extends BaseComponent {
	private sprite!: Sprite;
	private textObject?: Text;
	private config: SpriteConfig;

	constructor(config: SpriteConfig) {
		super(config.label || config.texture);
		this.config = config;
		this.createSprite();
		this.createText();
	}

	private createSprite(): void {
		const texture = Texture.from(this.config.texture);
		this.sprite = new Sprite(texture);

		if (this.config.anchor) {
			this.sprite.anchor.set(this.config.anchor.x, this.config.anchor.y);
		}

		if (this.config.scale) {
			this.sprite.scale.set(this.config.scale.x, this.config.scale.y);
		}

		if (this.config.tint !== undefined) {
			this.sprite.tint = this.config.tint;
		}

		this.addChild(this.sprite);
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

		// Position text (default to center of sprite)
		// const offset = this.config.textOffset || { x: 0, y: 0 };
		// Position relative to sprite bounds
		// this.textObject.position.set(this.sprite.width + offset.x, this.sprite.height + offset.y);

		this.addChild(this.textObject);
	}

	public setTexture(texture: string): void {
		this.sprite.texture = Texture.from(texture);
		this.config.texture = texture;
	}

	public getTexture(): Texture {
		return this.sprite.texture;
	}

	public setTint(tint: number): void {
		this.sprite.tint = tint;
		this.config.tint = tint;
	}

	public getTint(): number {
		return this.sprite.tint;
	}

	public setScale(x: number, y: number): void {
		this.sprite.scale.set(x, y);
		this.config.scale = { x, y };
	}

	public getSprite(): Sprite {
		return this.sprite;
	}

	/**
	 * Устанавливает текст на кнопке/спрайте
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
		// Sprite component is ready after creation
	}

	public destroy(): void {
		if (this.textObject) {
			this.textObject.destroy();
			this.textObject = undefined;
		}
		this.removeChildren();
	}
}
