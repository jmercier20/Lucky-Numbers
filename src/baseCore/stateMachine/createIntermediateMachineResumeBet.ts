import type { PrimaryMachines } from "@/types/pm.types.xstate";
import { setup, assign } from "xstate";
import { context, type Context } from "./primaryMachineContext";

export const createIntermediateMachineResumeBet = (actors: {
  resumeGame: PrimaryMachines["resumeGame"];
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
    id: "resumeBet",
    initial: "resumeGame",
    states: {
      resumeGame: {
        invoke: {
          id: "resumeGame",
          src: "resumeGame",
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
