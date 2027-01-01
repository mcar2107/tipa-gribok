import { expect, test } from '@jest/globals';

import { H, W } from '../../src/constants.ts';
import { buttonAt } from '../../src/game/screens.ts';
import { cameraLeft, cameraLift, viewport } from '../../src/viewport.ts';

test('16:9 keeps the original frame and camera', () => {
  expect(viewport(1920, 1080)).toEqual({ width: W, height: H, dx: 0, dy: 0, top: 0 });
  expect(cameraLeft(325, 520, 2190, W)).toBe(325);
});

test.each([
  [3440, 1440],
  [1280, 800],
  [1024, 768],
  [600, 600],
  [390, 844],
])('the frame and button positions adapt to %i × %i', (w, h) => {
  const view = viewport(w, h);
  const { width, height } = view;

  expect(Math.abs(width - (height * w) / h)).toBeLessThan(1);
  expect(width).toBeGreaterThanOrEqual(320);
  expect(height).toBeGreaterThanOrEqual(H);
  expect(buttonAt('title', width / 2, height / 2 + 9, view)).toBe('go');
  expect(buttonAt('play', width - 24, 20, view)).toBe('pause');
  expect(buttonAt('pause', width - 55, 20, view)).toBe('music');
  expect(buttonAt('pause', width / 2 + 68, height / 2 + 58, view)).toBe('quit');
});

test.each([
  [568, 320],
  [844, 390],
  [1024, 768],
])('touch zoom keeps the frame proportional and buttons aligned at %i × %i', (w, h) => {
  const title = viewport(w, h, true, 'title');
  const view = viewport(w, h, true);
  const { width, height } = view;

  expect(title.width).toBeGreaterThanOrEqual(460);
  expect(buttonAt('title', title.width / 2, title.height / 2 + 9, title)).toBe('go');
  expect(title.height / height).toBeCloseTo(1.2, 2);
  expect(viewport(w, h, true, 'pause')).toEqual(view);
  expect(Math.abs(width - (height * w) / h)).toBeLessThan(1);
  expect(width).toBeGreaterThanOrEqual(384);
  expect(height).toBeGreaterThan(234 + view.top);
  expect(buttonAt('play', width - 24, 20, view)).toBe('pause');
  expect(buttonAt('pause', width - 55, 20, view)).toBe('music');
  expect(buttonAt('pause', width / 2, height / 2 + 23, view)).toBe('go');
});

test('high jumps stay below the HUD without moving the camera on ordinary jumps', () => {
  const view = viewport(844, 390, true);

  expect(cameraLift(view, 144)).toBe(0);
  expect(cameraLift(view, 60) + view.top + 60).toBe(96);
  expect(cameraLift(viewport(844, 390), 60)).toBe(0);
});

test('the portrait rotation prompt keeps its original frame', () => {
  expect(viewport(390, 844, true)).toEqual(viewport(390, 844));
});

test('the camera reaches both ends of a level on narrow and wide screens', () => {
  const world = 2190;

  for (const width of [320, 416, W, 960]) {
    expect(cameraLeft(0, 57, world, width)).toBe(0);
    expect(cameraLeft(world - W, world - 47, world, width)).toBe(world - width);
  }

  expect(cameraLeft(0, 57, world, world + 100)).toBe(-50);
});
