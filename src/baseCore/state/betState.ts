import { API_AMOUNT_MULTIPLIER } from "@/constants/bet.constants";
import config from "@/constants/config";
import { GAME_EVENTS, UI_EVENTS } from "@/constants/events.constants";
import globalEventEmitter from "@/helpers/GlobalEventEmitters";
import { stateMeta } from "@/state/stateMeta";
import type { BetMode, LastBet, ReplayBet, TBetSpeedMode } from "@/types/bet";
import type { Currency } from "@/types/currency.types";
import type { GameMode } from "@/types/game.types";
import { bookEventAmountToBetAmountMultiplier } from "@/utils/amount.utils";
import ConfigState from "./configState";

export class BetStateController {
  private singleWinTimerId: number | null = null;

  currency: Currency = "USD";

  speedMode: TBetSpeedMode = "normal";
  autoSpinsLoss: number = 0;

  lastBet: LastBet = null;

  replayBet: ReplayBet = null;
  replayError: boolean = false;

  setReplayBet(bet: ReplayBet | null) {
    this.replayBet = bet;
    globalEventEmitter.emit(UI_EVENTS.REPLAY_BET_CHANGE);
  }

  get isReplayMode(): boolean {
    return this.replayBet !== null;
  }

  activeBetMode: BetMode = "base";

  activeGameMode: GameMode = "base";

  isSpaceHold: boolean = false;

  //Bet Amount
  private _betAmount: number = 100000;
  get betAmountUI() {
    return this._betAmount / API_AMOUNT_MULTIPLIER;
  }
  get betAmountAPI() {
    return this._betAmount;
  }

  setBetAmountFromOptions(amount: number) {
    if (ConfigState.betAmountOptions.includes(amount)) {
      this._betAmount = amount;
      globalEventEmitter.emit(UI_EVENTS.BET_AMOUNT_CHANGE, amount);
    }
  }

  setBetAmountDirect(amount: number) {
    if (this._betAmount != amount) {
      this._betAmount = amount;
      globalEventEmitter.emit(UI_EVENTS.BET_AMOUNT_CHANGE, amount);
    }
  }

  getCurrentBetIndex(): number {
    return ConfigState.betAmountOptions.indexOf(this._betAmount);
  }

  increaseBet(): void {
    const currentIndex = this.getCurrentBetIndex();
    if (currentIndex < ConfigState.betAmountOptions.length - 1) {
      const newbl = ConfigState.betAmountOptions[currentIndex + 1];
      this._betAmount = newbl;
      globalEventEmitter.emit(UI_EVENTS.BET_AMOUNT_CHANGE, newbl);
    }
  }

  decreaseBet(): void {
    const currentIndex = this.getCurrentBetIndex();
    if (currentIndex > 0) {
      const newbl = ConfigState.betAmountOptions[currentIndex - 1];
      this._betAmount = newbl;
      globalEventEmitter.emit(UI_EVENTS.BET_AMOUNT_CHANGE, newbl);
    }
  }

  //AutoSpins
  autoSpinsState: {
    current: number;
    update: (newValue: number) => void;
    stop: () => void;
    lossLimitAmount: number;
    singleWinLimitAmount: number;
  } = {
    lossLimitAmount: Infinity,
    singleWinLimitAmount: Infinity,
    current: 0,
    stop: () => {
      BetState.autoSpinsState.current = 0;
    },
    update: (newValue: number) => {
      BetState.autoSpinsState.current = newValue > 0 ? newValue : 0;
      globalEventEmitter.emit(GAME_EVENTS.AUTO_SPINS_COUNTER_UPDATED, this.autoSpinsState.current);
    },
  };

  totalFs: number = 0;
  currentFs: number = 0;
  bonusGameTotalWin: number = 0;

  get isTurbo() {
    return this.speedMode === "turbo";
  }
  get activeBetModeMeta() {
    return stateMeta.betModeMeta[this.activeBetMode];
  }

  getReelstripByReelIndex(reelIndex: number) {
    return config.reelStrips[this.activeGameMode][reelIndex];
  }
  getCurGameTypeRS() {
    return config.reelStrips[this.activeGameMode];
  }

  //Bet Cost
  betCostMultiplier = () =>
    this.activeBetModeMeta.type === "activate" ? this.activeBetModeMeta.costMultiplier : 1;
  betCostAPI = () => this._betAmount * this.betCostMultiplier();

  isBetCostAvailable() {
    return this.betCostAPI() > 0 && this.betCostAPI() <= this._balanceAmount;
  }

  canIncreaseBet(): boolean {
    const currentIndex = this.getCurrentBetIndex();
    const isOptionValid = currentIndex < ConfigState.betAmountOptions.length - 1;
    const nextBetOptionValue = ConfigState.betAmountOptions[currentIndex + 1];
    if (isOptionValid && nextBetOptionValue) {
      const betWithBetCost = nextBetOptionValue * this.betCostMultiplier();
      return this.balanceAmounAPI > betWithBetCost;
    }

    return false;
  }

  canDecreaseBet(): boolean {
    const currentIndex = this.getCurrentBetIndex();
    return currentIndex > 0;
  }

  //Balance Amount
  private _balanceAmount: number = 1_000_000_000;
  get balanceAmountUI() {
    return this._balanceAmount / API_AMOUNT_MULTIPLIER;
  }
  get balanceAmounAPI() {
    return this._balanceAmount;
  }
  setBalanceAmount(amount: number) {
    this._balanceAmount = amount;
    globalEventEmitter.emit(UI_EVENTS.BALANCE_AMOUNT_UPDATE, amount);
  }

  //Total Win
  private _totalWin: number = 0;

  get totalWin() {
    return this._totalWin;
  }

  setTotalWin(bookEventAmount: number): void {
    this._totalWin = bookEventAmountToBetAmountMultiplier(bookEventAmount);
    globalEventEmitter.emit(UI_EVENTS.TOTAL_WIN_CHANGE, this._totalWin);
  }

  resetTotalWin(): void {
    this._totalWin = 0;
    globalEventEmitter.emit(UI_EVENTS.TOTAL_WIN_CHANGE, this._totalWin);
  }

  //Single Win
  private _singleWin: number = 0;

  get singleWin() {
    return this._singleWin;
  }

  setSingleWin(bookEventAmount: number): void {
    if (this.singleWinTimerId) clearTimeout(this.singleWinTimerId!);
    this.singleWinTimerId = null;

    this._singleWin = bookEventAmountToBetAmountMultiplier(bookEventAmount);
    globalEventEmitter.emit(UI_EVENTS.SINGLE_WIN_CHANGE, this._singleWin);
  }

  resetSingleWin(): void {
    this.singleWinTimerId = setTimeout(() => {
      // this.resetSingleWin();
      this._singleWin = 0;
      this.singleWinTimerId = null;
      globalEventEmitter.emit(UI_EVENTS.SINGLE_WIN_CHANGE, 0);
      clearTimeout(this.singleWinTimerId!);
    }, 1000);
  }
}

const BetState = new BetStateController();
export default BetState;
