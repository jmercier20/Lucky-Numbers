import BetState from "@/components/Pixi/RealApp/state/betState";
import GameState from "@/components/Pixi/RealApp/state/gameState";
import { gameActor } from "@/components/Pixi/RealApp/stateMachine";
import { GAME_EVENTS } from "@/constants/events.constants";
import globalEventEmitter from "@/helpers/GlobalEventEmitters";

class GameControllerService {
  init() {
    globalEventEmitter.on(GAME_EVENTS.SPLASH_SCREEN_HIDE, () => {
      GameState.changeMusicMode("music_idle");
      this.tryResumePeviousGame();
      this.tryReplayGame();
    });
  }

  private tryResumePeviousGame() {
    if (BetState.lastBet?.active && BetState.lastBet.mode) {
      BetState.activeBetMode = BetState.lastBet.mode;
      gameActor.send({ type: "RESUME_BET" });
    }
  }

  private tryReplayGame() {
    if (BetState.replayBet) {
      gameActor.send({ type: "REPLAY_BET" });
    }
  }
}
export const GameController = new GameControllerService();
