import boss from '../assets/music/boss.mp3';
import canyon from '../assets/music/canyon.mp3';
import castle from '../assets/music/castle.mp3';
import meadow from '../assets/music/meadow.mp3';

import { music } from './game/music.ts';

const assets = { meadow, canyon, castle, boss };

export const tracks = music.map(({ name }) => {
  return assets[name];
});
