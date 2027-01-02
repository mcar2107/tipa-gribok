import { clamp, round } from '../constants.ts';
import { parseDraft, problem } from '../game/draft.ts';
import { levels } from '../game/levels.ts';
import { send } from '../game/machine.ts';
import { game } from '../game/state.ts';
import type { Level, Point } from '../game/types.ts';
import { screenEl, view } from '../render/canvas.ts';

import { inspect } from './inspector.ts';
import type { Selection, Tool } from './model.ts';
import {
  copy,
  edgeAt,
  emptyLevel,
  handles,
  hitTest,
  move,
  place,
  remove,
  resize,
  tools,
} from './model.ts';
import { guides, icon, overview } from './render.ts';

const get = <T extends HTMLElement = HTMLButtonElement>(id: string) => {
  return document.getElementById(id) as T;
};

const undo: Level[] = [];
const redo: Level[] = [];
let selected: Selection | undefined;
let tool: Tool = 'select';
let left = 0;
let mounted: HTMLElement | undefined;
let visible = false;

const dragStart = (id: number, point: Point, edge: ReturnType<typeof edgeAt>) => {
  return { id, point, edge, original: game.level, selection: selected };
};

let drag: ReturnType<typeof dragStart> | undefined;

const pan = (x: number) => {
  left = clamp(round(x), 0, Math.max(0, game.worldWidth - view.width));
};

const help = () => {
  if (tool === 'select')
    return selected
      ? handles(game.level, selected).length
        ? 'Тяни за жёлтые края для изменения размера · Delete — удалить'
        : 'Тяни объект или двигай стрелками · Delete — удалить'
      : 'Выбери объект · Тяни фон или крути колесо для прокрутки';
  if (tool === 'erase') return 'Нажми на объект, чтобы удалить его';
  if (tool === 'pit') return 'Нажми на землю, чтобы сделать разрыв';
  if (tool === 'land') return 'Нажми в разрыве, чтобы добавить землю';
  if (tool === 'arena') return 'Нажми на землю, чтобы добавить босса';

  return 'Нажми на карту, чтобы добавить объект';
};

const status = (error = '') => {
  const line = get('editor-help');

  line.textContent = error || help();
  line.classList.toggle('error', !!error);
};

const highlightTool = () => {
  for (const button of Array.from(get('palette').children))
    button.setAttribute(
      'aria-pressed',
      String((button as HTMLElement).dataset.tool === tool)
    );
  screenEl.style.cursor = tool === 'select' ? 'grab' : 'crosshair';
};

const save = (level: Level) => {
  send('layout', level);
  send('saveDraft');
};

const refresh = (error = '', keepFields = false) => {
  get('undo').disabled = !undo.length;
  get('redo').disabled = !redo.length;
  get('draft-state').textContent = game.draftSaved ? '✓ Сохранено' : 'В памяти';
  highlightTool();
  status(error);
  if (!keepFields) inspect(get('inspector'), selected, commit, deselect, deleteSelected);
};

const commit = (next: Level, keepFields = false) => {
  const error = problem(next);

  if (
    !error &&
    selected?.[0] === 'pit' &&
    next.land[selected[1]][1] === next.land[selected[1] + 1][0]
  ) {
    refresh('Ширина ямы должна быть больше нуля');

    return;
  }

  if (error || JSON.stringify(next) === JSON.stringify(game.level)) {
    refresh(error);

    return;
  }

  undo.push(game.level);
  if (undo.length > 80) undo.shift();
  redo.length = 0;
  save(next);
  refresh('', keepFields);
};

const deselect = () => {
  selected = undefined;
  tool = 'select';
  refresh();
};

const deleteSelected = () => {
  if (!selected) return;
  const next = copy(game.level);

  remove(next, selected);
  selected = undefined;
  commit(next);
};

const restore = (from: Level[], to: Level[]) => {
  const level = from.pop();

  if (!level) return;
  to.push(game.level);
  save(level);
  deselect();
};

const replace = (level: Level) => {
  selected = undefined;
  tool = 'select';
  left = 0;
  commit(level);
};

const position = (event: PointerEvent): Point => {
  const rect = screenEl.getBoundingClientRect();

  return {
    x: left + round(((event.clientX - rect.left) * view.width) / rect.width),
    y: round(((event.clientY - rect.top) * view.height) / rect.height) - view.top,
  };
};

export const press = (event: PointerEvent) => {
  if (drag || event.button !== 0) return;
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  const point = position(event);

  if (tool !== 'select' && tool !== 'erase') {
    const next = copy(game.level);

    try {
      const target = place(next, tool, point);
      const error = problem(next);

      if (error) return status(error);
      selected = target;
      tool = 'select';
      commit(next);
    } catch (error) {
      status((error as Error).message);
    }

    return;
  }

  const edge = tool === 'select' ? edgeAt(game.level, selected, point) : undefined;

  if (!edge) selected = hitTest(game.level, point);

  if (tool === 'erase') {
    deleteSelected();

    return;
  }

  if (event.isTrusted) screenEl.setPointerCapture(event.pointerId);
  drag = dragStart(event.pointerId, point, edge);
  refresh();
};

export const motion = (event: PointerEvent) => {
  const point = position(event);

  get('coords').textContent = 'X ' + point.x + '   Y ' + point.y;

  if (!drag || drag.id !== event.pointerId) {
    if (tool === 'select')
      screenEl.style.cursor = edgeAt(game.level, selected, point)
        ? 'ew-resize'
        : hitTest(game.level, point)
          ? 'move'
          : 'grab';

    return;
  }

  const dx = point.x - drag.point.x;
  const dy = point.y - drag.point.y;

  if (!drag.selection) {
    pan(left - dx);

    return;
  }

  const next = copy(drag.original);

  if (drag.edge) resize(next, drag.selection, drag.edge, dx);
  else move(next, drag.selection, dx, dy, true);
  const error = problem(next);

  if (error) return status(error);
  send('layout', next);

  if (drag.edge) {
    const [kind, i] = drag.selection;
    const value =
      kind === 'coinPaths' || kind === 'ledges'
        ? next[kind][i][2] + ' шт.'
        : handles(next, drag.selection).map(([, x]) => {
            return x;
          });

    status();
    get('editor-help').textContent =
      typeof value === 'string'
        ? value
        : 'Ширина ' + Math.abs(value[0] - (value[1] ?? 0)) + ' px';
  }
};

export const release = (event: PointerEvent) => {
  if (!drag || drag.id !== event.pointerId) return;
  const { original } = drag;

  drag = undefined;
  if (game.level === original) return;
  const next = game.level;

  send('layout', original);
  if (event.type === 'pointerup') commit(next);
  else refresh();
};

const textError = (error: unknown) => {
  get('json-error').textContent =
    error instanceof SyntaxError ? 'Проверьте синтаксис JSON' : (error as Error).message;
};

const bindJSON = () => {
  const modal = get('json-modal');
  const source = get<HTMLTextAreaElement>('json-text');
  const file = get<HTMLInputElement>('json-file');

  get('json-open').onclick = () => {
    source.value = JSON.stringify(game.level, null, 2);
    get('json-error').textContent = '';
    modal.hidden = false;
    source.focus();
    source.select();
  };

  get('json-close').onclick = () => {
    modal.hidden = true;
  };

  get('json-apply').onclick = () => {
    try {
      replace(parseDraft(source.value));
      modal.hidden = true;
    } catch (error) {
      textError(error);
    }
  };

  get('json-download').onclick = () => {
    const json = JSON.stringify(game.level, null, 2);
    const native = Reflect.get(window, 'webkit')?.messageHandlers?.saveLevel;

    if (native) {
      native.postMessage(json);

      return;
    }

    const link = document.createElement('a');

    link.download = 'level.json';
    link.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    link.click();
    setTimeout(() => {
      URL.revokeObjectURL(link.href);
    }, 1000);
  };

  file.onchange = () => {
    const item = file.files?.[0];

    if (!item) return;
    file.value = '';
    void item
      .text()
      .then((json) => {
        source.value = json;
        get('json-error').textContent = '';
      })
      .catch(textError);
  };
};

const mount = () => {
  mounted = document.body;
  const palette = get('palette');
  const templates = get<HTMLSelectElement>('templates');
  const map = get<HTMLCanvasElement>('overview');

  const seek = (e: PointerEvent) => {
    const rect = map.getBoundingClientRect();

    pan(((e.clientX - rect.left) / rect.width) * game.worldWidth - view.width / 2);
  };

  palette.replaceChildren();

  for (const key of Object.keys(tools) as Tool[]) {
    const button = document.createElement('button');

    button.dataset.tool = key;
    button.append(icon(key), tools[key]);

    button.onclick = () => {
      selected = undefined;
      tool = key;
      refresh();
    };

    palette.append(button);
  }

  templates.length = 2;
  levels.forEach((level, i) => {
    templates.add(new Option(level.name, String(i)));
  });

  templates.onchange = () => {
    replace(
      templates.value === 'empty' ? emptyLevel() : copy(levels[Number(templates.value)])
    );
    templates.selectedIndex = 0;
    templates.blur();
  };

  get('undo').onclick = () => {
    restore(undo, redo);
  };

  get('redo').onclick = () => {
    restore(redo, undo);
  };

  get('editor-back').onclick = () => {
    send('menu');
  };

  get('preview').onclick = () => {
    send('unlock');
    send('preview');
  };

  map.onpointerdown = (e) => {
    if (e.isTrusted) map.setPointerCapture(e.pointerId);
    seek(e);
  };

  map.onpointermove = (e) => {
    if (map.hasPointerCapture(e.pointerId)) seek(e);
  };

  screenEl.onwheel = (e) => {
    if (game.mode !== 'editor' || drag) return;
    e.preventDefault();
    pan(left + ((e.deltaX || e.deltaY) * view.width) / screenEl.clientWidth);
  };

  bindJSON();
};

export const editorKey = (e: KeyboardEvent) => {
  if (drag) return;

  if (!get('json-modal').hidden) {
    if (e.code === 'Escape') get('json-modal').hidden = true;

    return;
  }

  if (
    (e.target instanceof HTMLInputElement && e.target.type !== 'checkbox') ||
    e.target instanceof HTMLSelectElement
  )
    return;

  if (e.code === 'KeyZ' && (e.metaKey || e.ctrlKey)) {
    e.preventDefault();
    if (e.shiftKey) restore(redo, undo);
    else restore(undo, redo);

    return;
  }

  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Escape' && (selected || tool !== 'select')) return deselect();
  if (e.code === 'Delete' || e.code === 'Backspace') return deleteSelected();

  if (e.code.startsWith('Arrow')) {
    e.preventDefault();
    const dx = Number(e.code === 'ArrowRight') - Number(e.code === 'ArrowLeft');
    const dy = Number(e.code === 'ArrowDown') - Number(e.code === 'ArrowUp');
    const step = e.shiftKey ? 16 : 1;

    if (!selected) return pan(left + (dx || dy) * 32);
    const next = copy(game.level);

    move(next, selected, dx * step, dy * step);
    commit(next);

    return;
  }

  if (e.code === 'KeyP') send('unlock');
  send('down', e.code, e.repeat);
};

export const syncEditor = () => {
  const active = game.mode === 'editor';

  if (active === visible && (!active || mounted === document.body)) return;
  visible = active;
  document.body.classList.toggle('editing', active);

  if (!active) {
    drag = undefined;
    screenEl.style.cursor = 'default';

    return;
  }

  // A draft kept alive by HMR may still use the single-boss format.
  if (!game.level.arenas) send('layout', parseDraft(JSON.stringify(game.level)));
  if (mounted !== document.body) mount();
  refresh();
};

export const editorView = () => {
  pan(left);

  return left;
};

export const drawGuides = () => {
  guides(left, selected, get<HTMLInputElement>('show-grid').checked);
  overview(get<HTMLCanvasElement>('overview'), left);
};
