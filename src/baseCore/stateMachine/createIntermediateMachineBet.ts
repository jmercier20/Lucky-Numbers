import { setup, fromPromise, assign } from "xstate";

import BetState from "../state/betState";
import type { PrimaryMachines } from "@/types/pm.types.xstate";
import { context, type Context } from "./primaryMachineContext";

const checkSpaceHold = fromPromise(async () => {
  if (BetState.isSpaceHold) {
    if (BetState.activeBetModeMeta.type === "buy") {
      BetState.activeBetMode = "base";
      return;
    }

    return;
  }
  throw Error("end bet");
});

export const createIntermediateMachineBet = ({
  newGame,
  playGame,
  endGame,
}: {
  newGame: PrimaryMachines["newGame"];
  playGame: PrimaryMachines["playGame"];
  endGame: PrimaryMachines["endGame"];
}) => {
  const machine = setup({
    types: {} as {
      context: Context;
    },
    actors: {
      newGame,
      playGame,
      endGame,
      checkSpaceHold,
    },
  }).createMachine({
    context,
    id: "bet",
    initial: "fetching",
    states: {
      fetching: {
        invoke: {
          id: "newGame",
          src: "newGame",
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
              target: "ending",
            },
          ],
        },
      },
      ending: {
        invoke: {
          id: "endGame",
          src: "endGame",
          input: ({ context }) => ({
            bet: context.bet,
            rawBet: context.rawBet,
          }),
          onDone: [
            {
              target: "checkSpaceHold",
            },
          ],
        },
      },
      checkSpaceHold: {
        invoke: {
          id: "checkSpaceHold",
          src: "checkSpaceHold",
          onDone: "fetching",
          onError: "end",
        },
      },
      end: {
        type: "final",
      },
    },
  });

  return machine;
};
