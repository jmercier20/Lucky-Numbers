import { UI_EVENTS } from "@/constants/events.constants";
import globalEventEmitter from "@/helpers/GlobalEventEmitters";
import type { BonusGameMode, GameType } from "@/types/game.types";
import SoundState from "./soundState";

type TMusic = "music_base_1" | "music_base_2" | "music_base_3" | "music_idle" | "music_bonus";

const musicRank: Record<TMusic, number> = {
  music_idle: 0,
  music_bonus: 4,
  music_base_1: 1,
  music_base_2: 2,
  music_base_3: 3,
};

class GameStateController {
  private _isWincap: boolean = false;
  gameType: GameType = "basegame";
  private _bonusGameMode: BonusGameMode | null = null;
  musicMode: TMusic | null = null;

  get isWincap() {
    return this._isWincap;
  }

  set isWincap(value: boolean) {
    this._isWincap = value;
  }

  get bonusGameMode() {
    return this._bonusGameMode;
  }

  setBonusGameMode(mode: BonusGameMode | null) {
    this._bonusGameMode = mode;
    globalEventEmitter.emit(UI_EVENTS.BONUS_GAME_MODE_CHANGED, mode);
  }

  changeMusicMode(mode: TMusic) {
    if (mode === "music_bonus" || mode === "music_idle") {
      this.forceMusic(mode);
      return;
    }

    if (this.musicMode === null) {
      this.forceMusic(mode);
      return;
    }

    const currentRank = musicRank[this.musicMode];
    const newRank = musicRank[mode];

    if (newRank > currentRank) {
      this.forceMusic(mode);
    }
  }

  private forceMusic(mode: TMusic) {
    if (mode === this.musicMode) return;

    if (this.musicMode) {
      SoundState.stop(this.musicMode);
    }

    this.musicMode = mode;

    SoundState.playWithOnEnd(mode, () => {
      this.handleMusicEnd(mode);
    });
  }

  private handleMusicEnd(mode: TMusic) {
    if (this.musicMode !== mode) return;

    if (mode === "music_base_1" || mode === "music_base_2" || mode === "music_base_3") {
      this.forceMusic("music_idle");
    }
  }
}

const GameState = new GameStateController();
export default GameState;
