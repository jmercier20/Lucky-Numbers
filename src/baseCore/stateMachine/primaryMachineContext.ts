import type { PMBaseBet } from "@/types/pm.types.xstate";

export type Context = {
  bet: PMBaseBet | null;
  rawBet: PMBaseBet | null;
};

export const context = {
  bet: null,
  rawBet: null,
};
