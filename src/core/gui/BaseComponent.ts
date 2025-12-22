/* eslint-disable @typescript-eslint/no-explicit-any */
import { Container } from 'pixi.js';
import globalEventEmitter from '../../engine/GlobalEventEmitters';

export abstract class BaseComponent extends Container {
	protected eventEmitter = globalEventEmitter;
	protected isEnabled: boolean = true;

	constructor(id: string) {
		super();
		this.label = id;
		// this.eventMode = 'static';
		// this.cursor = 'pointer';
	}

	public enable(): void {
		this.isEnabled = true;
		// this.eventMode = 'static';
		this.alpha = 1;
	}

	public disable(): void {
		this.isEnabled = false;
		// this.eventMode = 'none';
		this.alpha = 0.5;
	}

	protected emitEvent(eventName: string, data?: any): void {
		this.eventEmitter.emit(eventName, data);
	}

	protected subscribeEvent(eventName: string, callback: (...args: any[]) => void): void {
		this.eventEmitter.on(eventName, callback);
	}

	public abstract initialize(): void;
	public abstract destroy(): void;
}
