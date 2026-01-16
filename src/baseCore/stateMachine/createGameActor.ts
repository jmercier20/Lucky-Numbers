import type { IntermediateMachines } from "@/types/pm.types.xstate";
import { setup, createActor } from "xstate";
import { context, type Context } from "./primaryMachineContext";
import {
  STATE_AUTOBET,
  STATE_BET,
  STATE_FORCE_RESULT,
  STATE_IDLE,
  STATE_RENDERING,
  STATE_REPLAY_BET,
  STATE_RESUME_BET,
} from "@/constants/xstate.constants";

const stateRendering = {
  on: {
    RENDERED: {
      target: "idle",
    },
  },
};

const stateIdle = {
  on: {
    FORCE_RESULT: {
      target: "forceResult",
    },
    RESUME_BET: {
      target: "resumeBet",
    },
    REPLAY_BET: {
      target: "replayBet",
    },
    BET: {
      target: "bet",
    },
    AUTO_BET: {
      target: "autoBet",
    },
  },
};

const stateForceResult = {
  invoke: {
    id: "forceResult",
    src: "forceResult" as const,
    onDone: "idle",
  },
};

const stateResumeBet = {
  invoke: {
    id: "resumeBet",
    src: "resumeBet" as const,
    onDone: "idle",
  },
};

const stateReplayBet = {
  invoke: {
    id: "replayBet",
    src: "replayBet" as const,
    onDone: "idle",
  },
};

const stateBet = {
  invoke: {
    id: "bet",
    src: "bet" as const,
    onDone: "idle",
  },
};

const stateAutoBet = {
  invoke: {
    id: "autoBet",
    src: "autoBet" as const,
    onDone: "idle",
  },
};

const createGameActor = (intermediateMachines: IntermediateMachines) => {
  const gameMachine = setup({
    types: {} as {
      context: Context;
    },
    actors: {
      bet: intermediateMachines.bet,
      autoBet: intermediateMachines.autoBet,
      resumeBet: intermediateMachines.resumeBet,
      replayBet: intermediateMachines.replayBet,
      forceResult: intermediateMachines.forceResult,
    },
  }).createMachine({
    context,
    initial: "rendering",
    states: {
      [STATE_RENDERING]: stateRendering,
      [STATE_IDLE]: stateIdle,
      [STATE_BET]: stateBet,
      [STATE_AUTOBET]: stateAutoBet,
      [STATE_RESUME_BET]: stateResumeBet,
      [STATE_REPLAY_BET]: stateReplayBet,
      [STATE_FORCE_RESULT]: stateForceResult,
    },
  });

  const gameActor = createActor(gameMachine);

  return gameActor;
};
export { createGameActor };
