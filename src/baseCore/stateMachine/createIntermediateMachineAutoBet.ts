import type { IntermediateMachineBet } from "@/types/pm.types.xstate";
import { fromPromise, setup } from "xstate";
import BetState from "../state/betState";
import ConfigState from "../state/configState";
import ModalState from "../state/modalState";
import { context, type Context } from "./primaryMachineContext";
import { getErrorMessage } from "@/constants/constants";

const init = fromPromise(async () => {
  BetState.resetTotalWin();
});

const checkInsufficientFunds = fromPromise(async () => {
  if (BetState.isBetCostAvailable()) return "continue";

  BetState.autoSpinsState.update(0);
  ModalState.modal = {
    name: "autoSpinMessage",
    message: getErrorMessage({ error: "ERR_IPB" }),
    code: "ERR_IPB",
  };
  throw Error("End auto bet with insufficientFunds");
});

const checkAutoSpinsCounter = fromPromise(async () => {
  if (BetState.autoSpinsState.current > 0) return "continue";

  throw Error("End auto bet with autoSpinsCounter being 0");
});

const updateAutoSpinsCounter = fromPromise(async () => {
  const newValue = BetState.autoSpinsState.current - 1;
  BetState.autoSpinsState.update(newValue);
});

export const createIntermediateMachineAutoBet = ({ bet }: { bet: IntermediateMachineBet }) => {
  const machine = setup({
    types: {} as {
      context: Context;
    },
    actors: {
      init,
      checkInsufficientFunds,
      // checkLossLimit,
      // checkIfSingleWinLimit,
      checkAutoSpinsCounter,
      bet,
      updateAutoSpinsCounter,
    },
  }).createMachine({
    context,
    id: "autoBet",
    initial: "init",
    states: {
      init: {
        invoke: {
          id: "init",
          src: "init",
          onDone: "checkInsufficientFunds",
          onError: "end",
        },
      },
      checkInsufficientFunds: {
        invoke: {
          id: "checkInsufficientFunds",
          src: "checkInsufficientFunds",
          onDone: "checkAutoSpinsCounter",
          onError: "end",
        },
      },
      // checkLossLimit: {
      //   invoke: {
      //     id: "checkLossLimit",
      //     src: "checkLossLimit",
      //     onDone: "checkIfSingleWinLimit",
      //     onError: "end",
      //   },
      // },
      // checkIfSingleWinLimit: {
      //   invoke: {
      //     id: "checkIfSingleWinLimit",
      //     src: "checkIfSingleWinLimit",
      //     onDone: "checkAutoSpinsCounter",
      //     onError: "end",
      //   },
      // },
      checkAutoSpinsCounter: {
        invoke: {
          id: "checkAutoSpinsCounter",
          src: "checkAutoSpinsCounter",
          onDone: "playing",
          onError: "end",
        },
      },
      playing: {
        invoke: {
          id: "bet",
          src: "bet",
          onDone: "updateAutoSpinsCounter",
        },
      },
      updateAutoSpinsCounter: {
        invoke: {
          id: "updateAutoSpinsCounter",
          src: "updateAutoSpinsCounter",
          onDone: "checkInsufficientFunds",
        },
      },
      end: {
        type: "final",
      },
    },
  });

  return machine;
};
