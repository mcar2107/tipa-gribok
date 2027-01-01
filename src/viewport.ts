import { rules } from './game/rules.ts';
import { clamp, H, max, min, round, W } from './constants.ts';

// Narrow the camera on tall screens while leaving room for the menus.
export const viewport = (cssWidth: number, cssHeight: number, touch = false) => {
  const aspect = max(1, cssWidth) / max(1, cssHeight);
  // Zoom in by about 11% on touch screens and keep the landscape logo on one line.
  const frameHeight = touch && aspect > 1 ? 260 : H;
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
