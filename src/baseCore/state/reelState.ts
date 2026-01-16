import type { BaseRevealEvent } from "@/components/Pixi/RealApp/types";
import { BOOK_EVENTS, GAME_EVENTS, UI_EVENTS } from "@/constants/events.constants";
import { isDebug } from "@/constants/global";
import { CanStopMotions, DisableStopMotion } from "@/constants/reel.constants";
import globalEventEmitter from "@/helpers/GlobalEventEmitters";
import type { TBetSpeedMode } from "@/types/bet";
import type { Position } from "@/types/game.types";
import type { TRawSlotSymbol } from "@/types/symbols.types";
import type { SlotReel } from "../../../SlotLogic/SlotReel";
import BetState from "./betState";

class ReelsStateController {
  slotReels: SlotReel[] = [];
  spinSpeedMode: TBetSpeedMode = "normal";

  updateAllSymbolsPositions() {
    this.slotReels.forEach((sr) => sr.symbols.forEach((s) => s.updatePosition()));
  }

  init() {
    globalEventEmitter.on(
      BOOK_EVENTS.BOARD_WITH_ANIMATE_SYMBOLS,
      async ({ symbolPositions }: { symbolPositions: Position[] }) => {
        try {
          const getPromises = () =>
            symbolPositions.map(async (position) => {
              const reelSymbol = ReelsState.slotReels[position.reel].symbols[position.row];
              await reelSymbol.updateSymbolState("win");
              await reelSymbol.updateSymbolState("postWinStatic");
            });

          await Promise.all(getPromises());
        } catch (error) {
          console.error("boardWithAnimateSymbols failed", error);
        } finally {
          // Always resolve listeners awaiting the finish event to avoid hanging promises/handlers.
          globalEventEmitter.emit(BOOK_EVENTS.BOARD_WITH_ANIMATE_SYMBOLS_FINISH);
        }
      }
    );

    globalEventEmitter.on(GAME_EVENTS.REEL_STATE_UPDATE, () => {
      if (this.slotReels.every((sr) => DisableStopMotion.includes(sr.motion))) {
        globalEventEmitter.emit(GAME_EVENTS.STOP_BUTTON_DISABLE);
      } else if (this.slotReels.every((sr) => CanStopMotions.includes(sr.motion))) {
        globalEventEmitter.emit(GAME_EVENTS.STOP_BUTTON_ENABLE);
      }
    });

    globalEventEmitter.on(UI_EVENTS.STOP_ALL_REELS, () => {
      this.stopAllReels();
    });
  }

  log(message: string) {
    if (isDebug()) {
      console.log(ReelsStateController.name, message);
    }
  }

  stopAllReels() {
    this.slotReels.forEach((reel) => reel.stopReelsMovement());
  }

  settle(rawBoard?: TRawSlotSymbol[][]) {
    this.slotReels.forEach((reel, reelIndex) => {
      const rawSymbols = rawBoard?.[reelIndex];
      reel.isPreSpinning = false;
      reel.refreshReelSymbols(rawSymbols);
    });
  }

  async spinAllReels({ revealEvent }: { revealEvent: BaseRevealEvent }) {
    const reelStrips = BetState.getCurGameTypeRS();
    const speedMode = BetState.speedMode;
    this.spinSpeedMode = speedMode;
    await Promise.all(
      ReelsState.slotReels.map(async (reel) => {
        await reel.spin(reelStrips, revealEvent, speedMode);
      })
    );
  }

  async startPrespin() {
    const reelStrips = BetState.getCurGameTypeRS();
    const speedMode = BetState.speedMode;
    await Promise.all(
      this.slotReels.map((sr) => {
        const reelStrip = reelStrips[sr.reelIndex];
        return sr.preSpin({
          reelStrip,
          speedMode,
        });
      })
    );
  }
}

const createBoardState = () => {
  const reelsState = new ReelsStateController();
  reelsState.init();
  return reelsState;
};
export const ReelsState = createBoardState();
