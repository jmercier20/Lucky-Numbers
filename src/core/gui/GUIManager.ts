import { Container } from 'pixi.js';
import globalEventEmitter from '../../engine/GlobalEventEmitters';
import { BaseComponent } from './BaseComponent';

export class GUIManager extends Container {
	// private rootContainer: Container;
	private components: Map<string, BaseComponent>;
	private eventEmitter = globalEventEmitter;

	constructor() {
		super({ label: 'gui_manager' });
		this.zIndex = 1000; // Ensure GUI is on top
		this.components = new Map();
		this.setupEvents();
	}

	private setupEvents(): void {
		// Listen for core game events
		this.eventEmitter.on('game_started', this.onGameStarted.bind(this));
		this.eventEmitter.on('game_ended', this.onGameEnded.bind(this));
		this.eventEmitter.on('spin_started', this.onSpinStarted.bind(this));
		this.eventEmitter.on('spin_ended', this.onSpinEnded.bind(this));
	}

	public addComponent(component: BaseComponent): void {
		const id = component.label;
		if (this.components.has(id)) {
			console.warn(`Component with id "${id}" already exists`);
			return;
		}

		this.components.set(id, component);
		this.addChild(component);
		component.initialize();
	}

	public removeComponent(id: string): void {
		const component = this.components.get(id);
		if (component) {
			this.removeChild(component);
			component.destroy();
			this.components.delete(id);
		}
	}

	public getComponent<T extends BaseComponent>(id: string): T | undefined {
		return this.components.get(id) as T;
	}

	public enableComponent(id: string): void {
		const component = this.components.get(id);
		if (component) {
			component.enable();
		}
	}

	public disableComponent(id: string): void {
		const component = this.components.get(id);
		if (component) {
			component.disable();
		}
	}

	public showComponent(id: string): void {
		const component = this.components.get(id);
		if (component) {
			component.visible = true;
		}
	}

	public hideComponent(id: string): void {
		const component = this.components.get(id);
		if (component) {
			component.visible = false;
		}
	}

	// Event handlers for game events
	private onGameStarted(): void {
		// Enable/show relevant UI components when game starts
		console.log('GUI: Game started');
	}

	private onGameEnded(): void {
		// Handle UI state when game ends
		console.log('GUI: Game ended');
	}

	private onSpinStarted(): void {
		// Disable spin button, show spinner, etc.
		this.disableComponent('spin_button');
		console.log('GUI: Spin started');
	}

	private onSpinEnded(): void {
		// Re-enable spin button, hide spinner, etc.
		this.enableComponent('spin_button');
		console.log('GUI: Spin ended');
	}

	public resize(width: number, height: number): void {
		// Handle screen resize - reposition components if needed
		this.eventEmitter.emit('gui_resized', { width, height });
	}

	public destroy(): void {
		// Clean up all components
		this.components.forEach((component) => {
			component.destroy();
		});
		this.components.clear();
	}
}
