import globalEventEmitter from '@/helpers/GlobalEventEmitters';

import { Container, FederatedPointerEvent, Graphics, Rectangle } from 'pixi.js';

type ClickHandler = (event: FederatedPointerEvent) => void;

export default class SkipContainer extends Container {
	private hitAreaGraphics: Graphics;

	private isActive: boolean = false;

	private handlers: Set<ClickHandler> = new Set();

	private onceHandlers: Set<ClickHandler> = new Set();

	private emitEventName: string | null = null;

	private boundHandleKeyPress: (event: KeyboardEvent) => void;

	constructor() {
		super({ label: 'SkipContainer' });

		this.hitAreaGraphics = new Graphics();

		this.hitAreaGraphics.rect(0, 0, 1, 1);

		this.hitAreaGraphics.fill({ color: 0x000000, alpha: 0 });

		this.addChild(this.hitAreaGraphics);

		this.eventMode = 'none';

		this.cursor = 'pointer';

		this.hitArea = new Rectangle(0, 0, 1, 1);

		this.boundHandleKeyPress = this.handleKeyPress.bind(this);

		this.setupEventListeners();
	}

	private setupEventListeners(): void {
		this.on('pointerup', this.handleClick.bind(this));
	}

	private handleKeyPress(event: KeyboardEvent): void {
		if (!this.isActive) return;

		if (event.code === 'Space') {
			event.preventDefault();

			this.handleClick({} as FederatedPointerEvent);
		}
	}

	private handleClick(event: FederatedPointerEvent): void {
		if (!this.isActive) return;

		this.handlers.forEach((handler) => {
			handler(event);
		});

		this.onceHandlers.forEach((handler) => {
			handler(event);
		});

		this.onceHandlers.clear();

		if (this.emitEventName) {
			globalEventEmitter.emit(this.emitEventName, event);
		}
	}

	public onClick(handler: ClickHandler): () => void {
		this.handlers.add(handler);

		return () => this.offClick(handler);
	}

	public onClickOnce(handler: ClickHandler): void {
		this.onceHandlers.add(handler);
	}

	public offClick(handler: ClickHandler): boolean {
		const deletedFromHandlers = this.handlers.delete(handler);

		const deletedFromOnce = this.onceHandlers.delete(handler);

		return deletedFromHandlers || deletedFromOnce;
	}

	public clearHandlers(): void {
		this.handlers.clear();

		this.onceHandlers.clear();
	}

	public enableEmit(eventName: string): void {
		this.emitEventName = eventName;
	}

	public disableEmit(): void {
		this.emitEventName = null;
	}

	public activate(): void {
		this.isActive = true;

		this.eventMode = 'static';

		this.visible = true;

		window.addEventListener('keydown', this.boundHandleKeyPress);
	}

	public deactivate(): void {
		this.isActive = false;

		this.eventMode = 'none';

		this.visible = false;

		window.removeEventListener('keydown', this.boundHandleKeyPress);
	}

	public resize(width: number, height: number): void {
		this.hitAreaGraphics.clear();

		this.hitAreaGraphics.rect(0, 0, width, height);

		this.hitAreaGraphics.fill({ color: 0x000000, alpha: 0 });

		if (this.hitArea instanceof Rectangle) {
			this.hitArea.width = width;

			this.hitArea.height = height;
		}
	}

	public getIsActive(): boolean {
		return this.isActive;
	}

	public override destroy(options?: any): void {
		this.clearHandlers();

		window.removeEventListener('keydown', this.boundHandleKeyPress);

		this.off('pointerup', this.handleClick);

		super.destroy(options);
	}
}

