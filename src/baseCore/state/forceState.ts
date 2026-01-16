import type { BaseBet } from "@/types/bet";

export const FORCE_TYPE_LIST = ["api", "json", "pastBets"] as const;
export type ForceTypeType = (typeof FORCE_TYPE_LIST)[number];
export type BetModeKey = string;
export interface ForceResultSearch {
  bookID?: number;
  kind?: string;
  symbol?: string;
  hasWild?: string;
  wildMult?: string;
  gameType?: string;
}

export class ForceStateController {
  selectedPastBetIndex: number;
  pastBets: BaseBet[];
  force: boolean;
  forceType: ForceTypeType;
  forceBetModeKey: BetModeKey;
  forceSearch: ForceResultSearch;
  forceJson: string;

  constructor() {
    // explicit initialization for erasableSyntaxOnly
    this.selectedPastBetIndex = 0;
    this.pastBets = [];
    this.force = false;
    this.forceType = "api";
    this.forceBetModeKey = "BASE";
    this.forceSearch = {
      bookID: undefined,
      kind: "Any",
      symbol: "Any",
      hasWild: "Any",
      wildMult: "Any",
      gameType: "Any",
    };
    this.forceJson = "";
  }

  // ==========================================
  // DERIVED (read-only getters)
  // ==========================================
  get selectedPastBet(): BaseBet | undefined {
    return this.pastBets[this.selectedPastBetIndex];
  }

  // ==========================================
  // MUTATION METHODS (optional)
  // ==========================================

  setForceMode(value: boolean) {
    this.force = value;
  }

  setForceType(type: ForceTypeType) {
    this.forceType = type;
  }

  setForceBetModeKey(mode: BetModeKey) {
    this.forceBetModeKey = mode;
  }

  setForceSearch(search: Partial<ForceResultSearch>) {
    this.forceSearch = {
      ...this.forceSearch,
      ...search,
    };
  }

  setForceJson(json: string) {
    this.forceJson = json;
  }

  setPastBets(bets: BaseBet[]) {
    this.pastBets = bets;
  }

  setSelectedPastBetIndex(idx: number) {
    this.selectedPastBetIndex = idx;
  }
}

const ForceState = new ForceStateController();
export default ForceState;
