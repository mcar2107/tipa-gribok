import { rspack } from '@rspack/core';
import { RspackDevServer } from '@rspack/dev-server';

import { config } from './rspack.ts';

const compiler = rspack({
  ...config,
  mode: 'development',
  entry: ['./scripts/template.ts', './src/main.ts'],
  module: {
    rules: [...(config.module?.rules ?? []), { test: /\.html$/, type: 'asset/source' }],
  },
  devtool: 'cheap-module-source-map',
  plugins: [new rspack.HtmlRspackPlugin({ template: './index.html' })],
});
const server = new RspackDevServer(
  {
    host: '127.0.0.1',
    port: Number(process.env.PORT || 5173),
    static: false,
    hot: 'only',
    liveReload: false,
  },
  compiler
);

await server.start();
