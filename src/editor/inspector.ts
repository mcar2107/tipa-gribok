import { game } from '../game/state.ts';
import type { Level } from '../game/types.ts';

import type { Selection } from './model.ts';
import { copy, rowAt, tools } from './model.ts';

const themes = { meadow: 'Луг', canyon: 'Каньон', castle: 'Крепость' };
const bonuses = { shield: 'Щит', wings: 'Суперпрыжок' };
const platforms = { grass: 'Трава', balloon: 'Шарики', bridge: 'Хрупкий мост' };
const arcs = { run: 'Ряд', jump: 'Прыжок', spring: 'Пружина' };

export const inspect = (
  panel: HTMLElement,
  selected: Selection | undefined,
  commit: (next: Level, keepFields: boolean) => void,
  clear: () => void,
  remove: () => void
) => {
  const level = game.level;
  const heading = document.createElement('strong');

  const button = (text: string, action: () => void) => {
    const el = document.createElement('button');

    el.textContent = text;
    el.onclick = action;
    panel.append(el);

    return el;
  };

  const field = (
    title: string,
    current: string | number,
    change: (next: Level, value: string) => void,
    options?: Record<string, string>
  ) => {
    const label = document.createElement('label');
    const input = options
      ? document.createElement('select')
      : document.createElement('input');

    label.textContent = title;

    if (input instanceof HTMLSelectElement) {
      for (const [value, name] of Object.entries(options!))
        input.add(new Option(name, value));
    } else {
      input.type = typeof current === 'number' ? 'number' : 'text';
      if (input.type === 'text') input.maxLength = 20;

      input.onkeydown = (event) => {
        if (event.key === 'Enter') input.blur();

        if (event.key === 'Escape') {
          input.value = String(current);
          input.blur();
        }
      };
    }

    input.value = String(current);

    input.onchange = () => {
      if (!input.value.trim()) {
        input.value = String(current);

        return;
      }

      const next = copy(game.level);

      if (input.type === 'text') input.value = input.value.trim().toUpperCase();
      change(next, input.value);
      current = input.value;
      commit(next, input instanceof HTMLInputElement && selected?.[0] !== 'pit');
    };

    label.append(input);
    panel.append(label);
  };

  panel.replaceChildren(heading);
  heading.textContent = selected ? tools[selected[0]] : 'Уровень';

  if (!selected) {
    field('Название', level.name, (next, v) => {
      next.name = v;
    });
    field('Длина, px', game.worldWidth, (next, v) => {
      next.land[next.land.length - 1][1] = Number(v);
    });
    field(
      'Фон',
      level.scenery,
      (next, v) => {
        next.scenery = v as Level['scenery'];
      },
      themes
    );
    field(
      'Музыка',
      level.track,
      (next, v) => {
        next.track = v as Level['track'];
      },
      { ...themes, boss: 'Босс' }
    );
    const info = document.createElement('p');

    info.textContent =
      'Старт и ворота привязаны к краям земли. Чтобы открыть ворота, победи всех противников.';
    panel.append(info);

    return;
  }

  const [kind, i] = selected;

  if (kind === 'pit') {
    const left = level.land[i][1],
      right = level.land[i + 1][0];

    field('Ширина, px', right - left, (next, v) => {
      next.land[i + 1][0] = next.land[i][1] + Number(v);
    });
    field('Левый край', left, (next, v) => {
      next.land[i][1] = Number(v);
    });
    field('Правый край', right, (next, v) => {
      next.land[i + 1][0] = Number(v);
    });
    button('Убрать яму', remove).className = 'danger';
    button('К уровню', clear);

    return;
  }

  const row = rowAt(level, selected);

  const prop = (title: string, index: number, options?: Record<string, string>) => {
    field(
      title,
      row[index] ?? 0,
      (next, v) => {
        const target = kind === 'arena' ? next.arenas[i].patrol : next[kind][i];

        if (kind === 'coinPaths' && index === 3 && v === 'run') target.length = 4;
        if (kind === 'coinPaths' && index === 4 && Number(v) === 0) target.length = 4;
        else target[index] = options ? (v as (typeof target)[number]) : Number(v);
      },
      options
    );
  };

  const span = kind === 'land' || kind === 'enemies' || kind === 'arena';

  prop(span ? 'Левый край' : 'X', 0);
  prop(span ? 'Правый край' : 'Y', 1);
  if (span) prop('Y', 2);
  if (kind === 'enemies' || kind === 'arena') prop('Скорость, px/с', 3);

  if (kind === 'arena') {
    field('Начало боя, X', level.arenas[i].trigger, (next, v) => {
      next.arenas[i].trigger = Number(v);
    });
    field('Здоровье', level.arenas[i].hp, (next, v) => {
      next.arenas[i].hp = Number(v);
    });
  }

  if (kind === 'ledges') {
    prop('Блоков', 2);
    prop('Бонус во втором блоке', 3, bonuses);
  }

  if (kind === 'floats') {
    prop('Ширина', 2);
    prop('Ход, ± px', 3);
    prop('Тип', 4, platforms);
  }

  if (kind === 'coinPaths') {
    prop('Монет', 2);
    prop('Форма', 3, arcs);
    if (row[3] !== 'run') prop('Разрыв после (0 — нет)', 4);
  }

  button('Удалить', remove).className = 'danger';
  button('К уровню', clear);
};
