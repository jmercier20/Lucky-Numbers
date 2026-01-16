import { GAME_EVENTS } from "@/constants/events.constants";
import globalEventEmitter from "@/helpers/GlobalEventEmitters";
import type { PrimaryMachines } from "@/types/pm.types.xstate";
import { assign, fromPromise, setup } from "xstate";
import { context, type Context } from "./primaryMachineContext";

const onReplayEnd = fromPromise(async () => {
  globalEventEmitter.emit(GAME_EVENTS.SHOW_REPLAY_AGAIN);
});

export const createIntermediateMachineReplayBet = (actors: {
  replayGame: PrimaryMachines["replayGame"];
  playGame: PrimaryMachines["playGame"];
}) => {
  const machine = setup({
    types: {} as {
      context: Context;
    },
    actors: {
      ...actors,
      onReplayEnd,
    },
  }).createMachine({
    context,
    id: "replayGame",
    initial: "configureReplay",
    states: {
      configureReplay: {
        invoke: {
          id: "replayGame",
          src: "replayGame",
          onDone: [
            {
              actions: assign(({ context: _, event }) => event.output),
              target: "play",
            },
          ],
          onError: [
            {
              target: "end",
            },
          ],
        },
      },
      play: {
        invoke: {
          id: "playGame",
          src: "playGame",
          input: ({ context }) => ({
            bet: context.bet,
          }),
          onDone: [
            {
              target: "onReplayEnd",
            },
          ],
        },
      },
      onReplayEnd: {
        invoke: {
          id: "onReplayEnd",
          src: "onReplayEnd",
          onDone: [
            {
              target: "end",
            },
          ],
        },
      },
      end: {
        type: "final",
      },
    },
  });

  return machine;
};
