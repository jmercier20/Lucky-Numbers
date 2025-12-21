import { Text, TextStyle } from 'pixi.js';
import { BaseComponent } from './BaseComponent';

export interface TextConfig {
	text: string;
	style?: Partial<TextStyle>;
	anchor?: { x: number; y: number };
}

export class TextComponent extends BaseComponent {
	private pixiText!: Text;
	private config: TextConfig;

	constructor(id: string, config: TextConfig) {
		super(id);
		this.config = config;
		this.createText();
	}

	private createText(): void {
		const style = new TextStyle(this.config.style || {});
		this.pixiText = new Text({
			text: this.config.text,
			style,
		});

		if (this.config.anchor) {
			this.pixiText.anchor.set(this.config.anchor.x, this.config.anchor.y);
		}

		this.addChild(this.pixiText);
	}

	public setText(text: string): void {
		this.pixiText.text = text;
		this.config.text = text;
	}

	public getText(): string {
		return this.pixiText.text;
	}

	public setStyle(style: Partial<TextStyle>): void {
		this.pixiText.style = new TextStyle(style);
		this.config.style = style;
	}

	public getStyle(): TextStyle {
		return this.pixiText.style;
	}

	public initialize(): void {
		// Text component is ready after creation
	}

	public destroy(): void {
		this.removeChildren();
	}
}
