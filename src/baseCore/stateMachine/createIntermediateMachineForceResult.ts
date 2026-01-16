import { setup, assign } from "xstate";
import { context, type Context } from "./primaryMachineContext";
import type { PrimaryMachines } from "@/types/pm.types.xstate";

export const createIntermediateMachineForceResult = (actors: {
  forceGame: PrimaryMachines["forceGame"];
  playGame: PrimaryMachines["playGame"];
  endGame: PrimaryMachines["endGame"];
}) => {
  const machine = setup({
    types: {} as {
      context: Context;
    },
    actors,
  }).createMachine({
    context,
    id: "bet",
    initial: "fetching",
    states: {
      fetching: {
        invoke: {
          id: "forceGame",
          src: "forceGame",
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
