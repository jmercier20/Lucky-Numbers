import { getErrorMessage } from "@/constants/constants";
import { requestForceResult } from "@/packages/rgs-requests/rgs-requests";
import { ServerService } from "@/services/server-service.service";
import type { BetMode } from "@/types/bet";
import type { PMBaseBet } from "@/types/pm.types.xstate";
import { fromPromise } from "xstate";
import BetState from "../state/betState";
import ForceState from "../state/forceState";
import ModalState from "../state/modalState";
import UrlState from "../state/urlState";

type Options<TBet extends PMBaseBet> = {
  onResumeGameActive: (lastBetData: TBet) => TBet;
  onReplayGame: (replayGameData: TBet) => Promise<void>;
  onResumeGameInactive: (lastBetData: TBet) => void;
  onNewGameStart: () => Promise<void> | undefined;
  onNewGameError: () => any;
  onPlayGame: (bet: TBet) => Promise<void>;
  checkIsBonusGame: (bet: TBet) => boolean;
};

function createPrimaryMachines<TBet extends PMBaseBet>(options: Options<TBet>) {
  const {
    onResumeGameActive,
    onResumeGameInactive,
    onNewGameStart,
    onNewGameError,
    onPlayGame,
    checkIsBonusGame,
  } = options;

  let balanceAmountFromApiHolder: null | number = null;

  const BET_TYPE_METHODS_MAP = {
    noWin: {
      newGame: async () => undefined,
      endGame: async () => undefined,
    },
    singleRoundWin: {
      newGame: async () => {
        const endRoundData = await ServerService.handleRequestEndRound();
        if (endRoundData?.balance) {
          balanceAmountFromApiHolder = endRoundData.balance.amount;
        }
      },
      endGame: async () => {
        if (balanceAmountFromApiHolder !== null) {
          BetState.setBalanceAmount(balanceAmountFromApiHolder);
          balanceAmountFromApiHolder = null;
        }
      },
    },
    bonusWin: {
      newGame: async () => undefined,
      endGame: async () => {
        const data = await ServerService.handleRequestEndRound();
        if (data?.balance) {
          BetState.setBalanceAmount(data.balance.amount);
          balanceAmountFromApiHolder = null;
        }
      },
    },
  } as const;

  const getBetType: (args: { bet: TBet }) => keyof typeof BET_TYPE_METHODS_MAP = ({ bet }) => {
    const isBonusGame = checkIsBonusGame(bet);

    if (bet.active === true) {
      if (isBonusGame) return "bonusWin";
    }

    if (bet.payoutMultiplier && bet.payoutMultiplier > 0) {
      if (isBonusGame) return "bonusWin";
      return "singleRoundWin";
    }

    return "noWin";
  };

  // newGame
  const newGame = fromPromise(async () => {
    await onNewGameStart();
    const data = await ServerService.handleRequestBet({ onError: onNewGameError });
    if (data) {
      if (data.balance) {
        BetState.setBalanceAmount(data.balance.amount);
      }

      const bet = data.round as TBet;
      const betType = getBetType({ bet });
      await BET_TYPE_METHODS_MAP[betType].newGame();

      return { bet };
    }

    return { bet: null };
  });

  // resumeGame
  const resumeGame = fromPromise(async () => {
    const lastBetData = BetState.lastBet as TBet;

    if (lastBetData && lastBetData.active) {
      BetState.lastBet = null;

      //End Round resumed active bet
      const bet = lastBetData as TBet;
      const betType = getBetType({ bet });
      await BET_TYPE_METHODS_MAP[betType].newGame();

      return { bet: onResumeGameActive(lastBetData), rawBet: lastBetData };
    }

    if (lastBetData && lastBetData.state && lastBetData.state.length > 0) {
      onResumeGameInactive(lastBetData);
    }

    throw new Error("inactive Bet");
  });

  const replayGame = fromPromise(async () => {
    const replayBetData = BetState.replayBet;

    if (replayBetData && replayBetData.state) {
      BetState.setBetAmountDirect(replayBetData.amount);
      BetState.activeBetMode = replayBetData.mode;

      const bet = {
        state: replayBetData.state,
        payoutMultiplier: replayBetData.payoutMultiplier,
      } as TBet;

      return { bet };
    }
    return { bet: null };
  });

  // playGame
  const playGame = fromPromise<void, { bet: TBet | null }>(async ({ input }) => {
    if (ForceState.force && ForceState.forceType !== "pastBets" && input.bet) {
      ForceState.pastBets = [...ForceState.pastBets, input.bet];
    }
    if (input.bet) {
      await onPlayGame(input.bet);
    }
  });

  // endGame
  const endGame = fromPromise<void, { bet: TBet | null; rawBet: TBet | null }>(
    async ({ input }) => {
      const targetBet = input.rawBet || input.bet;
      if (targetBet) {
        const betType = getBetType({ bet: targetBet });
        await BET_TYPE_METHODS_MAP[betType].endGame();
      }
    }
  );

  // forceGame
  const forceGame = fromPromise(async () => {
    await onNewGameStart();

    try {
      const forceWithApi = async () => {
        const result = await requestForceResult({
          rgsUrl: UrlState.rgsUrl,
          mode: ForceState.forceBetModeKey.toUpperCase(),
          search: {
            bookID:
              ForceState.forceSearch.bookID === undefined
                ? undefined
                : Number(ForceState.forceSearch.bookID),
            kind:
              ForceState.forceSearch.kind === "Any"
                ? undefined
                : Number(ForceState.forceSearch.kind),
            symbol:
              ForceState.forceSearch.symbol === "Any" ? undefined : ForceState.forceSearch.symbol,
            hasWild:
              ForceState.forceSearch.hasWild === "Any"
                ? undefined
                : ForceState.forceSearch.hasWild === "True",
            wildMult:
              ForceState.forceSearch.wildMult === "Any"
                ? undefined
                : Number(ForceState.forceSearch.wildMult),
            gameType:
              ForceState.forceSearch.gameType === "Any"
                ? undefined
                : ForceState.forceSearch.gameType,
          },
        });
        return result;
      };

      const forceWithJson = () => {
        const forceJsonObject = JSON.parse(ForceState.forceJson);

        return {
          round: {
            mode: ForceState.forceBetModeKey.toUpperCase(),
            payoutMultiplier: 2,
            state: forceJsonObject.events,
          },
          error: null,
          balance: null,
        };
      };

      const forceWithPastBets = () => {
        return {
          round: ForceState.selectedPastBet,
          error: null,
          balance: null,
        };
      };

      const FORCE_FUNCTION_MAP = {
        api: forceWithApi,
        json: forceWithJson,
        pastBets: forceWithPastBets,
      };

      const data = await FORCE_FUNCTION_MAP[ForceState.forceType]();

      if (data?.error) {
        throw data;
      }

      if (data?.round?.state && data?.round?.state?.length > 0) {
        if (data?.balance?.amount !== undefined) {
          BetState.setBalanceAmount(data.balance.amount);
        }

        BetState.setBetAmountFromOptions(data.round.amount ?? BetState.betAmountAPI);
        if (data.round.mode) {
          BetState.activeBetMode = data.round.mode as BetMode;
        }

        return { bet: data.round as TBet, rawBet: null };
      } else {
        throw {
          message: "Empty state in data.round",
        };
      }
    } catch ({ error, message }: any) {
      onNewGameError();
      BetState.autoSpinsState.current = 0;
      ModalState.modal = { name: "error", message: getErrorMessage({ error }), code: error };
      throw error;
    }
  });

  return {
    newGame,
    playGame,
    endGame,
    replayGame,
    resumeGame,
    forceGame,
  };
}

export { createPrimaryMachines };
