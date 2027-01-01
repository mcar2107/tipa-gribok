import { rules } from './game/rules.ts';
import { clamp, H, max, min, round, W } from './constants.ts';

// Narrow the camera on tall screens while leaving room for the menus.
export const viewport = (cssWidth: number, cssHeight: number) => {
  const aspect = max(1, cssWidth) / max(1, cssHeight);
  const width = max(320, min(W, round(416 * aspect)), round(H * aspect));
  const height = max(H, round(width / aspect));

  return {
    width,
    height,
    dx: round((width - W) / 2),
    dy: round((height - H) / 2),
    // Give the extra space above the platforms more room than the soil below.
    top: round((height - H) * 0.7),
  };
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
