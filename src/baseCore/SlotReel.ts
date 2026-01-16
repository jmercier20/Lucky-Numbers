import { REEL_LENGTH, SLOT_SYMBOL_SIZE } from "@/constants/game.constants";
import { gsapPromise, waitForTimeout } from "@/utils/promise.utils";

import { getPaddingRawSymbols } from "@/components/Pixi/RealApp/reels-utils";
import type {
  BaseRevealEvent,
  SlotReelSpinType,
  SpinningReelMotion,
  SpinningReelSymbolState,
  TSlotReelOptions,
} from "../Pixi/RealApp/types";

import { GAME_EVENTS } from "@/constants/events.constants";
import { getSpinOptions } from "@/constants/reel.constants";
import globalEventEmitter from "@/helpers/GlobalEventEmitters";
import type { TBetSpeedMode } from "@/types/bet";
import type { TVSToExpand } from "@/types/game.types";
import type { TRawSlotSymbol, TSymbols } from "@/types/symbols.types";
import type { TTweenController } from "@/types/tween.types";
import { linear } from "@/utils/tween.utils";
import gsap from "gsap";
import { Container } from "pixi.js";
import { Blades, createBlades } from "../Pixi/GameComponents/Blades";
import { BoardManager } from "../Pixi/GameComponents/BoardManager";
import { BoardSymbol } from "../Pixi/GameComponents/BoardSymbol";
import { createTeasing, type Teasing } from "../Pixi/GameComponents/Teasing";
import { createSymbol } from "../Pixi/RealApp/builder";
import GameState from "../Pixi/RealApp/state/gameState";
import { ReelsState } from "../Pixi/RealApp/state/reelState";
import SoundState from "../Pixi/RealApp/state/soundState";

export class SlotReel extends Container {
  boardManager: BoardManager;

  blades: Blades | null = null;
  teasing: Teasing | null = null;

  symbols: BoardSymbol[] = [];
  symbolsTrash: BoardSymbol[] = [];
  private symbolPoolByKey: Record<TSymbols, BoardSymbol[]> = {} as any;
  private targetRawSymbols: TRawSlotSymbol[] = [];

  paddingRawReel: TRawSlotSymbol[] = [];
  reelY: number = -SLOT_SYMBOL_SIZE;
  motion: SpinningReelMotion = "stopped";
  reelIndex: number;
  spinType: TBetSpeedMode = "normal";
  targetPaddingPosition = REEL_LENGTH - 1;
  noStop = false;
  isAnticipated = false;
  paddingSize = 0;
  anticipating = false;
  isPreSpinning = false;
  isInterrupted = false;

  stripIndex = 0;
  symbolsPoolToInsert: { isPadding: boolean; symbol: TRawSlotSymbol }[] = [];

  tweenController: TTweenController = { current: null };
  vsSkipRequested = false;
  finishBounce?: () => void;

  prespinPromise: Promise<void> | null = null;

  options: TSlotReelOptions;

  get spinOptions() {
    return getSpinOptions(this.spinType);
  }

  constructor(reelIndex: number, boardManager: BoardManager, options: TSlotReelOptions) {
    super();
    this.reelIndex = reelIndex;
    this.boardManager = boardManager;
    this.options = options;
  }

  init(slotSymbols: BoardSymbol[]) {
    this.symbols = slotSymbols;
    this.addChild(...slotSymbols);
  }

  onSpinFinishing: () => Promise<void> = () => Promise.resolve();
  basePaddingSize = () => REEL_LENGTH * this.spinOptions.reelPaddingMultiplier;
  anticipatedPaddingSize = () => REEL_LENGTH * this.spinOptions.reelPaddingMultiplierAnticipated;
  onReelStopping = () => {};

  requestVsSkip() {
    this.vsSkipRequested = true;
  }

  consumeVsSkipRequest() {
    const shouldSkip = this.vsSkipRequested;
    this.vsSkipRequested = false;
    return shouldSkip;
  }

  private acquireSymbol(rawSymbol: TRawSlotSymbol, symbolIndex: number) {
    const key = rawSymbol.name;
    const exactBucket = this.symbolPoolByKey[key];
    const exact = exactBucket?.pop();
    if (exact) {
      exact.reel = this;
      exact.reconfigure(symbolIndex);
      return exact;
    }
    return createSymbol(rawSymbol, this, symbolIndex);
  }

  private releaseSymbol(symbol: BoardSymbol) {
    symbol.parent?.removeChild(symbol);
    const key = symbol.symbolKey;
    (this.symbolPoolByKey[key] ??= []).push(symbol);
  }

  createBlades(vsInfo: TVSToExpand) {
    this.blades = createBlades(this);
    return this.blades.animateWin(vsInfo);
  }

  createTeasing() {
    this.teasing = createTeasing(this);
    const teasingAnimation = this.teasing.tease();
    return { teasingAnimation };
  }

  async delaySpinByReelIndex() {
    await waitForTimeout(this.spinOptions.reelSpinDelay * this.reelIndex);
  }

  changeSpinMotion(motion: SpinningReelMotion) {
    this.motion = motion;
    globalEventEmitter.emit(GAME_EVENTS.REEL_STATE_UPDATE, {
      reelIndex: this.reelIndex,
      motion: this.motion,
    });
  }

  landAllSymbols() {
    if (this.spinType === "turbo" || this.isAnticipated) return waitForTimeout(200);
    return Promise.all([this.updateAllReelSymbolState("land"), waitForTimeout(400)]);
  }

  async postLandEffects() {
    this.updateAllScattersToIdle();
    this.cleanTrash();
  }

  cleanTrash() {
    this.symbolsTrash.forEach((s) => this.releaseSymbol(s));
    this.symbolsTrash = [];
    if (this.blades) {
      this.blades.destroySymbol();
    }
  }

  dropStates() {
    this.isAnticipated = false;
    this.vsSkipRequested = false;
    this.finishBounce = undefined;
  }

  async updateAllScattersToIdle() {
    await Promise.all(
      this.symbols.filter((s) => s.rawSymbol.name === "S").map((s) => s.updateSymbolState("idle"))
    );
  }

  prepareForSpin({
    reels,
    reelStrips,
    revealEvent,
    speedMode,
  }: {
    reels: SlotReel[];
    reelStrips: TRawSlotSymbol[][];
    revealEvent: BaseRevealEvent;
    speedMode: TBetSpeedMode;
  }) {
    const scatters = revealEvent.board.map((reel) => reel.some((s) => s.name === "S"));

    function createAnticipation(scattersArray: boolean[]) {
      let trueCount = 0;
      let num = 0;
      return scattersArray.map((v) => {
        if (v) trueCount++;
        if (trueCount < 2) return 0;
        return num++;
      });
    }

    const anticipation =
      speedMode === "turbo" || GameState.gameType === "freegame"
        ? []
        : createAnticipation(scatters);
    const { reelIndex } = this;
    const isAnticipated = (anticipation[reelIndex] || 0) > 0;

    const spinType = speedMode;
    const symbols = revealEvent.board[reelIndex];
    const reelStrip = reelStrips[reelIndex];
    const paddingPosition = revealEvent.paddingPositions[reelIndex];

    this.prepareToSpin({
      isAnticipated,
      spinType,
      symbols,
      reelStrip,
      paddingPosition,
      anticipation,
      onSpinFinishing: async () => {
        const nextReelIndex = reelIndex + 1;
        const isNextReelAnticipated = (anticipation[nextReelIndex] || 0) > 0;
        let bouncePromise = Promise.resolve();
        if (!this.isInterrupted) {
          if (isNextReelAnticipated) {
            reels[nextReelIndex].anticipating = true;
            reels[nextReelIndex].createTeasing();
          }
        }
        bouncePromise = this.bounceOnLand();

        if (this.anticipating === false) {
          SoundState.play(`rs${this.reelIndex + 1}`);
        }
        const landPromise = this.landAllSymbols();

        await Promise.all([bouncePromise, landPromise]);

        if (this.teasing) {
          await gsapPromise(this.teasing, {
            alpha: 0,
            duration: 0.4,
          });
          this.teasing?.destroySymbol();
        }

        this.anticipating = false;
      },
    });
  }

  prepareToSpin(options: {
    isAnticipated: boolean;
    spinType: TBetSpeedMode;
    symbols: TRawSlotSymbol[];
    paddingPosition: number;
    reelStrip: TRawSlotSymbol[];
    anticipation: number[];
    onSpinFinishing: () => Promise<void>;
  }) {
    this.spinType = options.spinType;
    this.isInterrupted = false;
    this.isAnticipated = options.isAnticipated;

    this.targetPaddingPosition = options.paddingPosition;
    this.paddingRawReel = options.reelStrip;
    this.onSpinFinishing = options.onSpinFinishing;
    const base = this.basePaddingSize();
    const anticipatedBase = this.anticipatedPaddingSize();
    const indexFactor = this.reelIndex + 1;

    const GET_PADDING_SIZE_MAP: Record<SlotReelSpinType, number> = {
      turbo: 0,
      fast: base * indexFactor,
      normal: base * indexFactor,
      anticipated: base * indexFactor + anticipatedBase * options.anticipation[this.reelIndex],
    };

    this.paddingSize = this.isAnticipated
      ? GET_PADDING_SIZE_MAP["anticipated"]
      : GET_PADDING_SIZE_MAP[this.spinType];
    this.targetRawSymbols = options.symbols;
    this.symbolsPoolToInsert.push(
      ...options.symbols.map((symbol) => ({
        isPadding: false,
        symbol,
      }))
    );

    const paddingRawSymbols = getPaddingRawSymbols({
      paddingRawReel: this.paddingRawReel,
      start: this.targetPaddingPosition,
      length: this.paddingSize,
    });
    this.symbolsPoolToInsert.push(
      ...paddingRawSymbols.map((symbol) => ({
        isPadding: true,
        symbol,
      }))
    );

    return this.paddingSize;
  }

  private stopAnticipationEffects() {
    this.anticipating = false;
    this.isAnticipated = false;
    if (this.teasing) {
      this.teasing.destroySymbol();
      this.teasing = null;
    }
  }

  async updateAllReelSymbolState(state: SpinningReelSymbolState) {
    await Promise.all(this.symbols.map((s) => s.updateSymbolState(state)));
  }

  onReelYUpdate(newYValue: number) {
    this.y = newYValue;
    this.symbols.forEach((symbol) => symbol.updateY());
  }

  async preSpin({
    reelStrip,
    speedMode,
  }: {
    reelStrip: TRawSlotSymbol[];
    speedMode: TBetSpeedMode;
  }) {
    this.spinType = speedMode;
    this.isPreSpinning = true;
    this.paddingRawReel = reelStrip;
    this.prespinPromise = this.preSpinSlideDownLoop();
  }

  //STEP 1
  async preSpinSlideDownLoop() {
    let started = false;
    this.isInterrupted = false;
    this.changeSpinMotion("prespinning");
    while (this.isPreSpinning) {
      const speed = started ? this.spinOptions.reelSpinSpeed : this.spinOptions.reelPreSpinSpeed;

      const backInDistance = 30;
      if (!started) {
        await gsapPromise([this, ...(this.blades ? [this.blades] : [])], {
          y: `-=${backInDistance}`,
          duration: this.spinOptions.reelBackInSpeed,
          ease: "back.in(0.8)",
        });
      }

      await gsapPromise([this, ...(this.blades ? [this.blades] : [])], {
        y: `+=${!started ? SLOT_SYMBOL_SIZE + backInDistance : SLOT_SYMBOL_SIZE}`,
        duration: speed,
        ease: linear,
      });

      this.preSpinStep();
      if (!started) {
        this.updateAllReelSymbolState("spin");
        started = true;
      }
    }
  }

  //STEP 2
  async spin(
    reelStrips: TRawSlotSymbol[][],
    revealEvent: BaseRevealEvent,
    speedMode: TBetSpeedMode
  ) {
    this.prepareForSpin({
      reels: ReelsState.slotReels,
      reelStrips,
      revealEvent,
      speedMode,
    });

    this.isPreSpinning = false;

    if (this.prespinPromise) {
      await this.prespinPromise.catch((ex) => console.error(ex));
    }

    this.changeSpinMotion("spin-slide");

    while (this.symbolsPoolToInsert.length > 0) {
      const speed = this.isInterrupted ? 0.03 : this.spinOptions.reelSpinSpeed;

      await gsapPromise([this, ...(this.blades ? [this.blades] : [])], {
        y: "+=120",
        duration: speed,
        ease: linear,
      });

      const swapFromPool = () => {
        const removedSymbol = this.symbols.pop();
        if (removedSymbol) this.releaseSymbol(removedSymbol);

        const rawSymbol = this.symbolsPoolToInsert.pop();
        if (rawSymbol?.symbol) {
          const newSymbol = this.acquireSymbol(rawSymbol.symbol, 0);
          this.symbols.unshift(newSymbol);
          this.addChild(newSymbol);
        }

        this.symbols.forEach((symbol, idx) => (symbol.options.symbolIndex = idx));

        this.onReelYUpdate(0);
      };

      swapFromPool();
    }

    this.changeSpinMotion("bouncing");
    await this.onSpinFinishing();
    this.changeSpinMotion("stopped");
    this.postLandEffects();
    this.dropStates();
  }

  bounceAsync(bounceSize: number, duration: number) {
    let resolvePromise!: () => void;

    const promise = new Promise<void>((resolve) => {
      resolvePromise = resolve;
    });

    const tl = gsap.timeline({
      onComplete: () => resolvePromise(),
    });

    tl.to(this, {
      y: `+=${bounceSize}`,
      duration,
      ease: "power2.out",
    }).to(this, {
      y: `-=${bounceSize}`,
      duration: duration * 0.8,
      ease: "power4.out",
    });
    this.finishBounce = () => {
      if (!tl) return;
      tl.progress(1);
      tl.kill();
      resolvePromise();
    };
    return promise;
  }

  async bounceOnLand() {
    this.onReelYUpdate(0);

    const bounceSize = this.anticipating
      ? this.spinOptions.reelAnticipatedBounceSize
      : this.spinOptions.reelBounceSize;

    const duration = this.anticipating
      ? this.spinOptions.reelAnticipatedBounceDuration
      : this.spinOptions.reelBounceDuration;

    await this.bounceAsync(bounceSize, duration);
    // await gsapPromise(this, {
    //   y: "+=" + bounceSize,
    //   duration,
    //   ease: "power2.out",
    // });

    // await gsapPromise(this, {
    //   y: "-=" + bounceSize,
    //   duration: duration * 0.8,
    //   ease: "power4.out",
    // });
  }

  instantApplyBoard() {
    if (this.motion === "bouncing") {
      this.finishBounce?.();
      this.stopAnticipationEffects();
      this.onReelYUpdate(0);
    } else if (this.motion === "spin-slide") {
      this.stopAnticipationEffects();
      this.isInterrupted = true;
      this.symbolsPoolToInsert = this.symbolsPoolToInsert.filter((s) => !s.isPadding);
    }
  }

  async preSpinStep() {
    const removed = this.symbols.pop();
    if (removed) this.releaseSymbol(removed);

    const raw = this.paddingRawReel[this.stripIndex];
    this.stripIndex = (this.stripIndex + 1) % this.paddingRawReel.length;

    const newSymbol = this.acquireSymbol(raw, 0);
    this.symbols.unshift(newSymbol);
    this.addChild(newSymbol);
    this.symbols.forEach((symbol, idx) => (symbol.options.symbolIndex = idx));

    this.onReelYUpdate(0);
  }

  stopReelsMovement() {
    this.instantApplyBoard();
  }

  moveCurrentBoardToTrash(symbolsToTrash: BoardSymbol[]) {
    this.symbolsTrash = symbolsToTrash;
    this.symbolsTrash.forEach((s) => s.setHidden());
    this.blades?.setIsHidden();
  }

  refreshReelSymbols(rawReelSymbols?: TRawSlotSymbol[]) {
    if (rawReelSymbols) {
      const symbols: BoardSymbol[] = [];
      this.moveCurrentBoardToTrash(this.symbols);
      for (let symbolIndex = 0; symbolIndex < rawReelSymbols.length; symbolIndex++) {
        const rawSymbol = rawReelSymbols[symbolIndex];
        const slotSymbol = this.acquireSymbol(rawSymbol, symbolIndex);
        symbols.push(slotSymbol);
      }

      this.init(symbols);
      this.cleanTrash();
    }
  }
}
