import { game } from './state.ts';
import type { Enemy, Hint } from './types.ts';

type Banner = [text: string, y: number, highlight?: boolean];

const visible = ({ range: [left, right], until, unusedAt }: Hint) => {
  if (game.player.x <= left || game.player.x >= right) return false;
  if (until !== undefined && game.time >= until) return false;

  return (
    unusedAt === undefined ||
    game.ledges.some((row) => {
      return row.left === unusedAt && !row.used;
    })
  );
};

export const currentHint = (remaining: Enemy[]): Banner | undefined => {
  const { x } = game.player;
  const { hints, name } = game.level;

  if (!remaining.length) return ['ВОРОТА ОТКРЫТЫ!  →', 49, true];
  if (
    x > game.worldWidth - 245 &&
    remaining.every((enemy) => {
      return enemy.x < x - 55;
    })
  )
    return ['← ОСТАЛОСЬ СОПЕРНИКОВ: ' + remaining.length, 49, true];

  const hint = hints.find(visible);

  if (hint) return [hint.text ?? name, hint.y ?? 45, hint.highlight];
  const boss = game.nearestBoss('left');
  const arena = boss?.arena;

  if (!boss || !arena) return;
  if (boss.charge > arena.attack[1]) return [arena.warning, 45, true];

  return [arena.hints[boss.hp - 1] ?? name, 49];
};
