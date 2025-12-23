import { SpinDisplay, WinLine } from '../types';

// Состояния игры
export type GameState = 'IDLE' | 'SPINNING' | 'SHOWING_WIN' | 'BONUS' | 'FREE_SPINS';

// Состояния бонусных фич
export interface BonusState {
	isActive: boolean;
	type: 'none' | 'freeSpins' | 'pickBonus' | 'jackpot';
	freeSpinsRemaining: number;
	freeSpinsTotal: number;
	multiplier: number;
	bonusWinAmount: number;
}

// Состояние рилов
export interface ReelsState {
	display: SpinDisplay | null;
	isSpinning: boolean;
	winLines: WinLine[];
	winRows: number[];
}

class GameModelComponent {
	private static instance: GameModelComponent;

	// === Баланс и ставки ===
	private _balance: number = 1000.0;
	private _betAmount: number = 10.0;
	private _totalBet: number = 10.0;
	private _winAmount: number = 0;
	private _lastWinAmount: number = 0;

	// === Состояние игры ===
	private _gameState: GameState = 'IDLE';
	private _previousGameState: GameState = 'IDLE';

	// === Состояние рилов ===
	private _reelsState: ReelsState = {
		display: null,
		isSpinning: false,
		winLines: [],
		winRows: [],
	};

	// === Бонусные фичи ===
	private _bonusState: BonusState = {
		isActive: false,
		type: 'none',
		freeSpinsRemaining: 0,
		freeSpinsTotal: 0,
		multiplier: 1,
		bonusWinAmount: 0,
	};

	// === Настройки ===
	private _autoPlay: boolean = false;
	private _autoPlayCount: number = 0;
	private _soundEnabled: boolean = true;

	// === Выбранные символы (SelectNumber) ===
	// Индекс в массиве = id SelectNumber (0-3), значение = выбранный символ
	private _selectedSymbols: Map<number, string> = new Map();

	private constructor() {}

	public static getInstance(): GameModelComponent {
		if (!GameModelComponent.instance) {
			GameModelComponent.instance = new GameModelComponent();
		}
		return GameModelComponent.instance;
	}

	// ==================== БАЛАНС И СТАВКИ ====================

	get balance(): number {
		return this._balance;
	}

	set balance(value: number) {
		this._balance = Math.max(0, value);
	}

	get betAmount(): number {
		return this._betAmount;
	}

	set betAmount(value: number) {
		this._betAmount = Math.max(0, value);
		this._totalBet = value; // можно добавить множитель линий
	}

	get totalBet(): number {
		return this._totalBet;
	}

	get winAmount(): number {
		return this._winAmount;
	}

	set winAmount(value: number) {
		this._winAmount = Math.max(0, value);
	}

	get lastWinAmount(): number {
		return this._lastWinAmount;
	}

	// Методы для работы с балансом
	public deductBet(): boolean {
		if (this._balance >= this._totalBet) {
			this._balance -= this._totalBet;
			return true;
		}
		return false;
	}

	public addWin(amount: number): void {
		this._winAmount = amount;
		this._lastWinAmount = amount;
		this._balance += amount;
	}

	public resetWin(): void {
		this._winAmount = 0;
	}

	// ==================== СОСТОЯНИЕ ИГРЫ ====================

	get gameState(): GameState {
		return this._gameState;
	}

	set gameState(state: GameState) {
		this._previousGameState = this._gameState;
		this._gameState = state;
	}

	get previousGameState(): GameState {
		return this._previousGameState;
	}

	public isIdle(): boolean {
		return this._gameState === 'IDLE';
	}

	public isSpinning(): boolean {
		return this._gameState === 'SPINNING';
	}

	public isInBonus(): boolean {
		return this._gameState === 'BONUS' || this._gameState === 'FREE_SPINS';
	}

	// ==================== СОСТОЯНИЕ РИЛОВ ====================

	get reelsState(): ReelsState {
		return this._reelsState;
	}

	public updateReelsDisplay(display: SpinDisplay): void {
		this._reelsState.display = display;
	}

	public setSpinning(isSpinning: boolean): void {
		this._reelsState.isSpinning = isSpinning;
	}

	public setWinResults(winLines: WinLine[], winRows: number[]): void {
		this._reelsState.winLines = winLines;
		this._reelsState.winRows = winRows;
	}

	public clearWinResults(): void {
		this._reelsState.winLines = [];
		this._reelsState.winRows = [];
	}

	// ==================== БОНУСНЫЕ ФИЧИ ====================

	get bonusState(): BonusState {
		return this._bonusState;
	}

	public startFreeSpins(count: number, multiplier: number = 1): void {
		this._bonusState = {
			isActive: true,
			type: 'freeSpins',
			freeSpinsRemaining: count,
			freeSpinsTotal: count,
			multiplier: multiplier,
			bonusWinAmount: 0,
		};
		this._gameState = 'FREE_SPINS';
	}

	public useFreeSpins(): boolean {
		if (this._bonusState.freeSpinsRemaining > 0) {
			this._bonusState.freeSpinsRemaining--;
			return true;
		}
		return false;
	}

	public addBonusWin(amount: number): void {
		this._bonusState.bonusWinAmount += amount * this._bonusState.multiplier;
	}

	public startPickBonus(): void {
		this._bonusState = {
			isActive: true,
			type: 'pickBonus',
			freeSpinsRemaining: 0,
			freeSpinsTotal: 0,
			multiplier: 1,
			bonusWinAmount: 0,
		};
		this._gameState = 'BONUS';
	}

	public endBonus(): number {
		const totalBonusWin = this._bonusState.bonusWinAmount;
		this._bonusState = {
			isActive: false,
			type: 'none',
			freeSpinsRemaining: 0,
			freeSpinsTotal: 0,
			multiplier: 1,
			bonusWinAmount: 0,
		};
		this._gameState = 'IDLE';
		return totalBonusWin;
	}

	// ==================== AUTOPLAY И НАСТРОЙКИ ====================

	get autoPlay(): boolean {
		return this._autoPlay;
	}

	set autoPlay(value: boolean) {
		this._autoPlay = value;
	}

	get autoPlayCount(): number {
		return this._autoPlayCount;
	}

	set autoPlayCount(value: number) {
		this._autoPlayCount = Math.max(0, value);
	}

	get soundEnabled(): boolean {
		return this._soundEnabled;
	}

	set soundEnabled(value: boolean) {
		this._soundEnabled = value;
	}

	// ==================== ВЫБРАННЫЕ СИМВОЛЫ (SelectNumber) ====================

	public setSelectedSymbol(id: number, symbol: string): void {
		this._selectedSymbols.set(id, symbol);
	}

	public getSelectedSymbol(id: number): string | undefined {
		return this._selectedSymbols.get(id);
	}

	public getAllSelectedSymbols(): Map<number, string> {
		return new Map(this._selectedSymbols);
	}

	public getSelectedSymbolsArray(): (string | undefined)[] {
		// Возвращает массив [symbol0, symbol1, symbol2, symbol3]
		return [0, 1, 2, 3].map((id) => this._selectedSymbols.get(id));
	}

	public clearSelectedSymbols(): void {
		this._selectedSymbols.clear();
	}

	// Сравнение выбранных символов с выпавшими на рилах
	public checkSelectedSymbolMatch(reelId: number, reelSymbol: string): boolean {
		const selected = this._selectedSymbols.get(reelId);
		return selected !== undefined && selected === reelSymbol;
	}

	public checkAllSelectedSymbolsMatch(reelSymbols: string[]): boolean[] {
		// reelSymbols - массив символов с рилов [reel0, reel1, reel2, reel3]
		return reelSymbols.map((symbol, id) => this.checkSelectedSymbolMatch(id, symbol));
	}

	// ==================== УТИЛИТЫ ====================

	public canSpin(): boolean {
		return this.isIdle() && this._balance >= this._totalBet;
	}

	public reset(): void {
		this._winAmount = 0;
		this._gameState = 'IDLE';
		this.clearWinResults();
	}

	public getStateSnapshot(): object {
		return {
			balance: this._balance,
			betAmount: this._betAmount,
			totalBet: this._totalBet,
			winAmount: this._winAmount,
			gameState: this._gameState,
			reelsState: { ...this._reelsState },
			bonusState: { ...this._bonusState },
			autoPlay: this._autoPlay,
			autoPlayCount: this._autoPlayCount,
		};
	}
}

const GameModel = GameModelComponent.getInstance();
export default GameModel;
