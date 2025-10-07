import { Game } from './Game';

const mount = document.getElementById('app')!;
const game = new Game(mount);
await game.init();
// eslint-disable-next-line @typescript-eslint/no-explicit-any
Object.assign(window as any, { game });
