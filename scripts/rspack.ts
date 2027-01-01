import type { Configuration } from '@rspack/core';

export const config: Configuration = {
  entry: './src/main.ts',
  target: 'browserslist:Safari >= 15',
  output: { filename: 'game.js', publicPath: '' },
  module: {
    rules: [
      {
        test: /\.ts$/,
        loader: 'builtin:swc-loader',
        options: { jsc: { parser: { syntax: 'typescript' } } },
      },
      {
        test: /\.mp3$/,
        type: 'asset/inline',
        // Web Audio decodes raw base64 without the data URL prefix.
        generator: {
          dataUrl: (content: Buffer) => {
            return content.toString('base64');
          },
        },
      },
    ],
  },
};
