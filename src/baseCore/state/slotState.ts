export type TSlotState = "static" | "infinite-spin" | "final-spin";
export class SlotStateController {
  state: TSlotState = "static";
  isPreSpinning = false;
}

const SlotState = new SlotStateController();
export default SlotState;
