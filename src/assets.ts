export const SYMBOL_ASSETS: { alias: string; src: string }[] = [
	{ alias: 'CH', src: 'https://pixijs.io/examples/examples/assets/eggHead.png' },
	{ alias: 'LE', src: 'https://pixijs.io/examples/examples/assets/flowerTop.png' },
	{ alias: 'OR', src: 'https://pixijs.io/examples/examples/assets/bunny.png' },
	{ alias: 'BL', src: 'https://pixijs.io/examples/examples/assets/helmlok.png' },
	{ alias: 'ST', src: 'https://pixijs.io/examples/examples/assets/skully.png' },
];

//  symbols
for (let i = 1; i < 25; i++) {
	const element = { alias: `${i}_blue`, src: `/assets/img/symbols/${i}_blue.png` };
	const element1 = { alias: `${i}_purple`, src: `/assets/img/symbols/${i}_purple.png` };
	const element2 = { alias: `${i}_gray`, src: `/assets/img/symbols/${i}_gray.png` };
	const element3 = { alias: `${i}_orange`, src: `/assets/img/symbols/${i}_orange.png` };
	const element4 = { alias: `${i}_green`, src: `/assets/img/symbols/${i}_green.png` };
	const element5 = { alias: `${i}_red`, src: `/assets/img/symbols/${i}_red.png` };
	SYMBOL_ASSETS.push(element, element1, element2, element3, element4, element5);
}

export const UI_ASSETS: { alias: string; src: string }[] = [
	{ alias: 'bg', src: '/assets/img/bg.png' },
	{ alias: 'logo', src: '/assets/img/logo.png' },
	{ alias: 'guiBg', src: '/assets/img/tab_bar.png' },
	{ alias: 'menu_disable', src: '/assets/img/menu_disable.png' },
	{ alias: 'menu_regular', src: '/assets/img/menu_regular.png' },
	{ alias: 'menu_press', src: '/assets/img/menu_press.png' },
	{ alias: 'play_disable', src: '/assets/img/play_disable.png' },
	{ alias: 'play_regular', src: '/assets/img/play_regular.png' },
	{ alias: 'play_press', src: '/assets/img/play_press.png' },
	{ alias: 'stop_disable', src: '/assets/img/stop_disable.png' },
	{ alias: 'stop_regular', src: '/assets/img/stop_regular.png' },
	{ alias: 'stop_press', src: '/assets/img/stop_press.png' },
	{ alias: 'arrow_down_default', src: '/assets/img/arrow_down_default.png' },
	{ alias: 'arrow_down_disable', src: '/assets/img/arrow_down_disable.png' },
	{ alias: 'arrow_down_hover', src: '/assets/img/arrow_down_hover.png' },
	{ alias: 'arrow_up_default', src: '/assets/img/arrow_up_default.png' },
	{ alias: 'arrow_up_disable', src: '/assets/img/arrow_up_disable.png' },
	{ alias: 'arrow_up_hover', src: '/assets/img/arrow_up_hover.png' },
	{ alias: 'btn_on_active', src: '/assets/img/btn_on_active.png' },
	{ alias: 'btn_on_regular', src: '/assets/img/btn_on_regular.png' },
	{ alias: 'btn_off_disable', src: '/assets/img/btn_off_disable.png' },
	{ alias: 'frame_outer', src: '/assets/img/frame_outer.png' },
	{ alias: 'reel', src: '/assets/img/reel.png' },
	{ alias: 'respin_active', src: '/assets/img/respin_active.png' },
	{ alias: 'respin_disable', src: '/assets/img/respin_disable.png' },
	{ alias: 'selected_numbers_frame', src: '/assets/img/selected_numbers_frame.png' },
	{ alias: 'btn', src: '/assets/img/btn.png' },

	// ui
	{ alias: 'bgUI', src: '/assets/img/ui/bg.png' },
	{ alias: 'btnSpinActive', src: '/assets/img/ui/btn_spin_active.png' },
	{ alias: 'btnSpinDisabled', src: '/assets/img/ui/btn_spin_disabled.png' },
	{ alias: 'btnSpinHover', src: '/assets/img/ui/btn_spin_hover.png' },
	{ alias: 'btnSpinPress', src: '/assets/img/ui/btn_spin_press.png' },
	{ alias: 'iconAutospin', src: '/assets/img/ui/icon_autospin.png' },
	{ alias: 'iconMenu', src: '/assets/img/ui/icon_menu.png' },
	{ alias: 'iconMenuClose', src: '/assets/img/ui/icon_menu_close.png' },
	{ alias: 'iconMinus', src: '/assets/img/ui/icon_minus.png' },
	{ alias: 'iconPlus', src: '/assets/img/ui/icon_plus.png' },
	{ alias: 'panelUI', src: '/assets/img/ui/panel.png' },
	{ alias: 'panelBalance', src: '/assets/img/ui/panel_balance.png' },
	{ alias: 'panelBet', src: '/assets/img/ui/panel_bet.png' },

	// reels
	{ alias: 'hit', src: '/assets/img/hit.png' },
	{ alias: 'match', src: '/assets/img/match.png' },
	{ alias: 'spot', src: '/assets/img/spot.png' },
	{ alias: `lucky`, src: `/assets/img/symbols/special/lucky_leaf.png` },
	{ alias: `treasure`, src: `/assets/img/symbols/special/treasure.png` },

	{ alias: `divider`, src: `/assets/img/divider.png` },
	{ alias: `icon_info`, src: `/assets/img/icon_info.png` },
	{ alias: `icon_info_close`, src: `/assets/img/icon_info_close.png` },
];

// export const SYMBOLS: { alias: string; src: string }[] = SYMBOL_ASSETS;
