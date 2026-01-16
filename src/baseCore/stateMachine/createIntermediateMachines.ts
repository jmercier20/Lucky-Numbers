import { createIntermediateMachineBet } from "./createIntermediateMachineBet";
import { createIntermediateMachineAutoBet } from "./createIntermediateMachineAutoBet";
import { createIntermediateMachineResumeBet } from "./createIntermediateMachineResumeBet";
import { createIntermediateMachineForceResult } from "./createIntermediateMachineForceResult";
import type { PrimaryMachines } from "@/types/pm.types.xstate";
import { createIntermediateMachineReplayBet } from "./createIntermediateMachineReplayBet";

const createIntermediateMachines = ({
  forceGame,
  resumeGame,
  replayGame,
  newGame,
  playGame,
  endGame,
}: PrimaryMachines) => {
  const bet = createIntermediateMachineBet({ newGame, playGame, endGame });
  const autoBet = createIntermediateMachineAutoBet({ bet });
  const resumeBet = createIntermediateMachineResumeBet({
    resumeGame,
    playGame,
    endGame,
  });
  const replayBet = createIntermediateMachineReplayBet({
    replayGame,
    playGame,
  });
  const forceResult = createIntermediateMachineForceResult({
    forceGame,
    playGame,
    endGame,
  });

  return {
    bet,
    autoBet,
    replayBet,
    resumeBet,
    forceResult,
  };
};

export { createIntermediateMachines };
