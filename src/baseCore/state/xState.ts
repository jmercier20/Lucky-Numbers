import {
  STATE_AUTOBET,
  STATE_BET,
  STATE_FORCE_RESULT,
  STATE_IDLE,
  STATE_RENDERING,
  STATE_RESUME_BET,
} from "@/constants/xstate.constants";
import { matchesState, type StateValue } from "xstate";

class XStateController {
  value: StateValue = "";

  matchesState(state: string) {
    return matchesState(state, this.value);
  }
  get isRendering() {
    return this.matchesState(STATE_RENDERING);
  }

  get isIdle() {
    return this.matchesState(STATE_IDLE);
  }

  get isBetting() {
    return this.matchesState(STATE_BET);
  }

  get isAutoBetting() {
    return this.matchesState(STATE_AUTOBET);
  }

  get isResumingBet() {
    return this.matchesState(STATE_RESUME_BET);
  }

  get isForcingResult() {
    return this.matchesState(STATE_FORCE_RESULT);
  }

  get isPlaying() {
    return !this.matchesState(STATE_RENDERING) && !this.matchesState(STATE_IDLE);
  }
}
const XState = new XStateController();
export default XState;
