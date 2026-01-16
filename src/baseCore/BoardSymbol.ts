import {
  SymbolsLandSoundsMap,
  SymbolsWinCombinationSoundsMap,
} from "@/components/LoaderAssets/sounds";
import {
  BOARD_DIMENSIONS,
  INITIAL_SYMBOL_STATE,
  REEL_PADDING,
  SLOT_SYMBOL_SIZE,
} from "@/constants/game.constants";
import { getPlaybackSpeed, SYMBOL_INFO_MAP } from "@/constants/symbols.constants";
import type { TRawSlotSymbol, TSlotSymbolState } from "@/types/symbols.types";
import { waitForAnimationEnd } from "@/utils/animations.utils";
import type { TrackEntry } from "@esotericsoftware/spine-pixi-v8";
import { Container } from "pixi.js";
import type { BoardManager } from "../../Pixi/GameComponents/BoardManager";
import { SpineView, type SpineViewOptions } from "../../Pixi/GameComponents/SpineSymbol";
import type { SlotReel } from "../../SlotLogic/SlotReel";
import GameInstance from "../RealApp/GameInstance";
import SoundState, { HowlSound } from "../RealApp/state/soundState";

export type BoardSymbolOptions = {
  rawSymbol: TRawSlotSymbol;
  symbolIndex: number;
};

export class BoardSymbol extends Container {
  options: BoardSymbolOptions;
  reel: SlotReel;
  spine: SpineView;
  state: TSlotSymbolState = INITIAL_SYMBOL_STATE;
  isHidden: boolean = false;
  private skipContainer = GameInstance.game.getSkipContainer();
  private pendingSkipHandler?: () => void;

  constructor(options: BoardSymbolOptions, reel: SlotReel) {
    super();
    this.options = options;
    this.reel = reel;
    this.zIndex = 1;

    const { type } = this.symbolInfo;
    this.spine = this.createSpineSymbol();

    this.updateX();
    this.updateY();
  }

  get rawSymbol() {
    return this.options.rawSymbol;
  }

  setHidden() {
    this.isHidden = true;
    this.visible = false;
  }

  get symbolKey() {
    return this.options.rawSymbol.name;
  }

  get symbolAllStates() {
    return SYMBOL_INFO_MAP[this.options.rawSymbol.name];
  }

  get symbolInfo() {
    return this.symbolAllStates[this.state];
  }

  getSymbol() {
    return this.spine;
  }

  updateY() {
    const { paddingBot, paddingTop } = this.symbolInfo;

    const newY =
      -SLOT_SYMBOL_SIZE +
      (this.options.symbolIndex + 0.55) * SLOT_SYMBOL_SIZE -
      (paddingBot ?? 0) +
      (paddingTop ?? 0);
    const symbol = this.getSymbol();
    symbol.y = newY;
    return newY;
  }

  updateX() {
    const { paddingRight, paddingLeft } = this.symbolInfo;
    const newX =
      SLOT_SYMBOL_SIZE * (this.reel.reelIndex + REEL_PADDING) -
      (paddingRight ?? 0) +
      (paddingLeft ?? 0);

    const symbol = this.getSymbol();
    symbol.x = newX;
    return newX;
  }

  updatePosition() {
    const y = this.updateY();
    const x = this.updateX();
    return { bsX: this.x, xsY: this.y, x, y, raw: this.rawSymbol };
  }

  private createSpineSymbol() {
    const { assetKey, sizeRatios, skinName, loop, animationName } = this.symbolInfo;
    const op: SpineViewOptions = {
      assetKey,
      height: SLOT_SYMBOL_SIZE * sizeRatios.height,
      parentContainer: this,
      skinName: skinName,
      debug: false,
      animationName,
      loop,
      scale: 2,
    };
    const spine = new SpineView(op);
    this.addChild(spine);
    return spine;
  }

  updateSymbolState(state: TSlotSymbolState) {
    this.state = state;
    return this.handleStateChange(this.state);
  }

  private skipVsAnimation(track: TrackEntry) {
    if (!track) return;
    track.trackTime = track.animationEnd;
    track.listener?.complete?.(track);
    this.reel.requestVsSkip();
  }

  private clearPendingSkipHandler() {
    if (!this.pendingSkipHandler) return;
    this.skipContainer.offClick(this.pendingSkipHandler);
    this.pendingSkipHandler = undefined;
  }

  private async handleStateChange(state: TSlotSymbolState) {
    try {
      const symbol = this.getSymbol() as SpineView;
      const isVisibleInViewport = this.isVisibleInViewport();
      const { animationName } = this.symbolInfo;

      if (!isVisibleInViewport || this.isHidden || !animationName) return;
      const boardManager: BoardManager = this.reel.boardManager;

      switch (state) {
        case "land": {
          const sound = SymbolsLandSoundsMap[this.rawSymbol.name];
          const { as, ss } = getPlaybackSpeed(this.rawSymbol.name, this.reel.spinType);
          SoundState.play(sound, ss);
          return boardManager.animateOutside(this, async () => {
            const track = symbol.setAnimation(0, animationName, false, as);
            return waitForAnimationEnd(track);
          });
        }

        case "win": {
          const { as, ss } = getPlaybackSpeed(this.rawSymbol.name, this.reel.spinType);
          const sound = SymbolsWinCombinationSoundsMap[this.rawSymbol.name];
          let playedSound: HowlSound | undefined;
          if (this.reel.spinType === "turbo" && this.rawSymbol.name === "VS") {
            //empty
          } else {
            playedSound = SoundState.play(sound, ss);
          }
          return boardManager.animateOutside(this, () => {
            const track = symbol.setAnimation(0, animationName, false, as);
            if (this.rawSymbol.name === "VS" && track) {
              const skipHandler = () => {
                this.skipVsAnimation(track);
                playedSound?.changeRate((ss ?? 1) + 1.5);
              };
              this.clearPendingSkipHandler();
              this.pendingSkipHandler = skipHandler;
              this.skipContainer.onClickOnce(skipHandler);
              waitForAnimationEnd(track).finally(() => {
                this.skipContainer.offClick(skipHandler);
                if (this.pendingSkipHandler === skipHandler) {
                  this.pendingSkipHandler = undefined;
                }
              });
            }
            return waitForAnimationEnd(track);
          });
        }

        case "idle": {
          const track = symbol.setAnimation(0, animationName, true, 1.5);
          return waitForAnimationEnd(track);
        }
      }
    } catch (ex) {
      console.error(ex, state);
    }
  }

  isVisibleInViewport(): boolean {
    const symbol = this.getSymbol();
    const top = 0;
    const bottom = SLOT_SYMBOL_SIZE * BOARD_DIMENSIONS.y;
    const inFrame = symbol.y >= top && symbol.y <= bottom;
    return inFrame;
  }

  destroySymbol() {
    this.clearPendingSkipHandler();
    if (this.parent) {
      this.parent.removeChild(this);
    }
    if (this.spine) {
      this.spine.state.clearListeners();
      this.spine.state.clearTracks();
      this.spine.destroy({ children: true });
    }

    this.removeChildren();
    super.destroy({ children: true });
  }

  reconfigure(symbolIndex: number) {
    this.clearPendingSkipHandler();
    this.options.symbolIndex = symbolIndex;
    this.isHidden = false;
    this.visible = true;
    this.alpha = 1;
    this.state = INITIAL_SYMBOL_STATE;
    this.spine?.state.clearListeners();
    this.spine?.state.clearTracks();
    this.updateX();
    this.updateY();
  }
}
