import { readFile } from 'node:fs/promises';

import { rspack } from '@rspack/core';

import { config } from './rspack.ts';

const smoke = process.argv.includes('--smoke');
const template = await readFile('index.html', 'utf8');
const marker = '<!-- GAME -->';

if (!template.includes(marker)) throw new Error('Missing game placeholder in index.html');

const compiler = rspack({
  ...config,
  mode: 'production',
  entry: smoke ? './tests/webkit.ts' : config.entry,
  optimization: { minimize: !smoke },
  performance: false,
});

compiler.hooks.thisCompilation.tap('StandaloneHTML', (compilation) => {
  compilation.hooks.processAssets.tap(
    { name: 'StandaloneHTML', stage: rspack.Compilation.PROCESS_ASSETS_STAGE_SUMMARIZE },
    () => {
      const asset = compilation.getAsset('game.js');

      if (!asset) throw new Error('Missing game.js in Rspack output');
      const script = asset.source
        .source()
        .toString()
        .replaceAll(/<\/script/gi, '<\\/script');
      const html = template.replace(marker, () => {
        return '<script>' + script + '</script>';
      });

      compilation.emitAsset(
        smoke ? 'smoke.html' : 'game.html',
        new rspack.sources.RawSource(html)
      );
      compilation.deleteAsset(asset.name);
    }
  );
});
compiler.run((error, stats) => {
  compiler.close((closeError) => {
    if (error || closeError) throw error || closeError;
    if (stats?.hasErrors()) throw new Error(stats.toString('errors-only'));
    console.info(stats?.toString('minimal'));
  });
});
