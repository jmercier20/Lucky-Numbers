class GameModelComponent {
	private static instance: GameModelComponent;
	private _balance: number = 1000.0;
	private _betAmount: number = 10.0;

	private constructor() {}

	public static getInstance(): GameModelComponent {
		if (!GameModelComponent.instance) {
			GameModelComponent.instance = new GameModelComponent();
		}
		return GameModelComponent.instance;
	}
}

const GameModel = GameModelComponent.getInstance();
export default GameModel;
