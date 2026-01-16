import { GAME_EVENTS } from "@/constants/events.constants";
import globalEventEmitter from "@/helpers/GlobalEventEmitters";
import type { Bet } from "@/types/book";
import { checkIsMultipleRevealEvents } from "@/utils/book.utils";
import { playBet } from "@/utils/play-book.utils";
import { convertTorResumableBet } from "@/utils/primary-machine.utilts";
import _ from "lodash";
import BetState from "../state/betState";
import { ReelsState } from "../state/reelState";
import XState from "../state/xState";
import { createGameActor } from "./createGameActor";
import { createIntermediateMachines } from "./createIntermediateMachines";
import { createPrimaryMachines } from "./createPrimaryMachine";

const primaryMachines = createPrimaryMachines<Bet>({
  onResumeGameActive: (lastBetData) => {
    return convertTorResumableBet(lastBetData);
  },
  onReplayGame: async (replayGameData) => {
    await playBet(replayGameData);
  },
  onResumeGameInactive: (lastBetData) => {
    const lastRevealEvent = _.findLast(
      lastBetData.state,
      (bookEvent) => bookEvent?.type === "reveal"
    );

    if (lastRevealEvent) {
      ReelsState.settle(lastRevealEvent.board);
    }
  },
  onNewGameStart: async () => {
    if ((BetState.isTurbo && XState.isAutoBetting) || BetState.isSpaceHold) return;
    BetState.resetTotalWin();
    BetState.bonusGameTotalWin = 0;
    await ReelsState.startPrespin();
  },
  onNewGameError: () => {
    ReelsState.settle();
  },
  onPlayGame: async (bet) => {
    await playBet(bet);
  },
  checkIsBonusGame: (bet) => {
    return checkIsMultipleRevealEvents({ bookEvents: bet.state });
  },
});

const intermediateMachines = createIntermediateMachines(primaryMachines);

export const gameActor = createGameActor(intermediateMachines);

export const enableStateMachine = () => {
  const { unsubscribe } = gameActor.subscribe((snapshot) => {
    XState.value = snapshot.value;
    globalEventEmitter.emit(GAME_EVENTS.X_STATE_CHANGE, XState.value);
  });
  gameActor.start();
  gameActor.send({ type: "RENDERED" });

  return () => {
    unsubscribe();
    gameActor.stop();
  };
};

export const enableStateMachineUIListen = () => {
  const onBet = () => gameActor.send({ type: "BET" });
  const onAutoBet = () => gameActor.send({ type: "AUTO_BET" });
  const onResumeBet = () => gameActor.send({ type: "RESUME_BET" });
  const onReplayBet = () => gameActor.send({ type: "REPLAY_BET" });
  const onForceResult = () => gameActor.send({ type: "FORCE_RESULT" });

  globalEventEmitter.on(GAME_EVENTS.SM_BET, onBet);
  globalEventEmitter.on(GAME_EVENTS.SM_AUTO_BET, onAutoBet);
  globalEventEmitter.on(GAME_EVENTS.SM_RESUME_BET, onResumeBet);
  globalEventEmitter.on(GAME_EVENTS.SM_REPLAY_BET, onReplayBet);
  globalEventEmitter.on(GAME_EVENTS.SM_FORCE_RESULT_BET, onForceResult);

  return () => {
    globalEventEmitter.off(GAME_EVENTS.SM_BET, onBet);
    globalEventEmitter.off(GAME_EVENTS.SM_AUTO_BET, onAutoBet);
    globalEventEmitter.off(GAME_EVENTS.SM_RESUME_BET, onResumeBet);
    globalEventEmitter.off(GAME_EVENTS.SM_REPLAY_BET, onReplayBet);
    globalEventEmitter.off(GAME_EVENTS.SM_FORCE_RESULT_BET, onForceResult);
  };
};
