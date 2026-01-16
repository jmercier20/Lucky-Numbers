import { GAME_EVENTS } from "@/constants/events.constants";
import globalEventEmitter from "@/helpers/GlobalEventEmitters";

type ModalErrorState = {
  name: string;
  message?: string;
  code?: string;
};
class ModalStateController {
  private _modal: ModalErrorState | null = null;

  set modal(value: ModalErrorState) {
    this._modal = value;
    globalEventEmitter.emit(GAME_EVENTS.MODAL_CHANGE, value);
  }

  get modal(): ModalErrorState | null {
    return this._modal;
  }
}

//TODO show errors
const ModalState = new ModalStateController();
export default ModalState;
