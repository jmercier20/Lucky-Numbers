export const SLOT_MACHINE_EVENTS = {
	SPIN_PREPARED: 'spinPrepared',
	STATE_CHANGED: 'stateChanged',
} as const;

export const ENGINE_STATE = {
	SPINNING: 'spinning',
	READY: 'ready',
	EVALUATING: 'evaluating',
	RESULT: 'result',
} as const;

export const UI_EVENTS = {
	PLAY_BUTTON_CLICKED: 'playButtonClicked',
} as const;
