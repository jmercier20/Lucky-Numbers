# GUI System Documentation

Система пользовательского интерфейса для слот-машины, построенная на Pixi.js с компонентной архитектурой.

## Архитектура

### BaseComponent

Базовый класс для всех UI компонентов. Наследуется от Pixi.js Container.

**Функции:**

- Управление состоянием (включен/выключен)
- Интеграция с глобальным EventEmitter
- Уникальная идентификация компонента

### Компоненты

#### Button

Интерактивная кнопка с поддержкой различных состояний.

**Состояния:**

- Normal - обычное состояние
- Hover - при наведении
- Pressed - при нажатии
- Disabled - выключенная кнопка

**Пример использования:**

```typescript
const spinButton = new Button('spin_button', {
	normalTexture: Texture.from('spin_normal.png'),
	hoverTexture: Texture.from('spin_hover.png'),
	pressedTexture: Texture.from('spin_pressed.png'),
	onClick: () => {
		// Логика нажатия
	},
});
```

#### TextComponent

Компонент для отображения текста с возможностью стилизации.

**Пример использования:**

```typescript
const balanceText = new TextComponent('balance', {
	text: 'Balance: $100.00',
	style: {
		fontFamily: 'Arial',
		fontSize: 24,
		fill: 0xffffff,
	},
});
```

#### SpriteComponent

Компонент для отображения спрайтов (фон, декорации, иконки).

**Пример использования:**

```typescript
const background = new SpriteComponent('bg', {
	texture: Texture.from('background.png'),
	anchor: { x: 0.5, y: 0.5 },
});
```

### GUIManager

Центральный менеджер для управления всеми UI компонентами.

**Функции:**

- Добавление/удаление компонентов
- Управление состоянием компонентов
- Обработка глобальных событий игры
- Управление слоями отображения

## Взаимодействие с игровым движком

Взаимодействие происходит через глобальный EventEmitter:

### События от GUI к движку:

- `spin_requested` - запрос на запуск спина
- `bet_changed` - изменение ставки
- `button_[id]_clicked` - нажатие кнопки

### События от движка к GUI:

- `balance_updated` - обновление баланса
- `spin_started` / `spin_ended` - состояние спина
- `win_amount_updated` - обновление выигрыша

## Пример интеграции

```typescript
// В main.ts или Game.ts
import { MainGameUI } from './gui/MainGameUI';

const app = new Application({...});
const gameUI = new MainGameUI(app);

// Обновление баланса из игрового движка
globalEventEmitter.emit('balance_updated', newBalance);
```

## Добавление новых компонентов

1. Создайте класс, наследующий BaseComponent
2. Реализуйте абстрактные методы initialize() и destroy()
3. Добавьте компонент в GUIManager
4. Экспортируйте из index.ts

## Стилизация

Используйте Pixi.js TextStyle для настройки текста и стандартные свойства Pixi.js для спрайтов (tint, alpha, scale, etc.).
