import { rules } from './game/rules.ts';
import type { Mode } from './game/types.ts';
import { clamp, H, max, min, round, W } from './constants.ts';

// Narrow the camera on tall screens while leaving room for the menus.
export const viewport = (
  cssWidth: number,
  cssHeight: number,
  touch = false,
  mode: Mode = 'play'
) => {
  const aspect = max(1, cssWidth) / max(1, cssHeight);

  if (mode === 'editor') {
    const width = max(1, round(H * aspect));

    return { width, height: H, dx: 0, dy: 0, top: 0 };
  }

  // Keep the full logo on the title screen, then zoom in for the run.
  const frameHeight = touch && aspect > 1 ? (mode === 'title' ? 260 : 216) : H;
  const frameWidth = round((frameHeight * W) / H);
  const width = max(
    320,
    min(frameWidth, round(416 * aspect)),
    round(frameHeight * aspect)
  );
  const height = max(frameHeight, round(width / aspect));

  return {
    width,
    height,
    dx: round((width - W) / 2),
    dy: round((height - H) / 2),
    // Give the extra space above the platforms more room than the soil below.
    top: round((height - H) * (height < H ? 0.5 : 0.7)),
  };
};

export const cameraLift = (view: ReturnType<typeof viewport>, playerY: number) => {
  // Leave room for the two HUD rows and the sprite during high jumps.
  if (view.height >= H) return 0;

  return max(0, 96 - round(playerY) - view.top);
};

export const cameraLeft = (
  camera: number,
  playerX: number,
  worldWidth: number,
  width: number
) => {
  if (width > worldWidth) return round((worldWidth - width) / 2);
  // The simulation stops scrolling one original frame away from the gate.
  const left =
    width < W ? playerX - (rules.camera.follow * width) / W : camera - (width - W) / 2;

  return clamp(round(left), 0, worldWidth - width);
};
