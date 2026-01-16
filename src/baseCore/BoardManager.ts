import { SLOT_SYMBOL_SIZE } from "@/constants/game.constants";
import { Container, Graphics } from "pixi.js";
import type { BoardSymbol } from "./BoardSymbol";

export interface BoardManagerProps {
  withDebug?: boolean;
  parentContainer: Container;
  layout?: any;
}

export class BoardManager {
  private props: BoardManagerProps;

  staticBoard: Container;
  animatedBoard: Container;

  // boardMask: BoardMask;
  boardMask: Graphics;
  private debugMaskContainer?: Graphics;

  constructor(props: BoardManagerProps) {
    this.props = props;

    const { withDebug } = this.props;

    this.staticBoard = new Container();
    this.boardMask = new Graphics();
    this.boardMask.rect(0, 0, SLOT_SYMBOL_SIZE * 5 - 5, SLOT_SYMBOL_SIZE * 5);
    this.boardMask.fill({ color: 0xff0000, alpha: 0.5 });
    this.staticBoard.mask = this.boardMask;
    this.staticBoard.addChild(this.boardMask);
    this.staticBoard.label = "static_board";

    this.animatedBoard = new Container({ sortableChildren: true });
    this.animatedBoard.label = "animated_board";

    if (withDebug) {
      this.debugMaskContainer = new Graphics();
      this.debugMaskContainer.rect(0, 0, SLOT_SYMBOL_SIZE * 5 - 5, SLOT_SYMBOL_SIZE * 5);
      this.debugMaskContainer.fill({ color: "blue", alpha: 0.1 });
      this.staticBoard.addChild(this.debugMaskContainer);
    }

    this.props.parentContainer.addChild(this.staticBoard, this.animatedBoard);
  }

  liftSymbol(symbol: Container) {
    if (symbol.parent) {
      symbol.parent.removeChild(symbol);
    }

    this.animatedBoard.addChild(symbol);
  }

  returnSymbol(symbol: BoardSymbol) {
    if (symbol.parent) {
      symbol.parent.removeChild(symbol);
    }

    symbol.reel.addChild(symbol);
  }

  returnContainer(symbol: Container, staticBoard: Container) {
    if (symbol.parent) {
      symbol.parent.removeChild(symbol);
    }

    staticBoard.addChild(symbol);
  }

  async animateOutside(symbol: BoardSymbol, animateFn: () => Promise<any>) {
    this.liftSymbol(symbol);
    await animateFn();
    this.returnSymbol(symbol);
  }
}
