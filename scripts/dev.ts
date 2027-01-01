import { rspack } from '@rspack/core'
import { RspackDevServer } from '@rspack/dev-server'
import { config } from './rspack.ts'

const compiler = rspack({
  ...config,
  mode: 'development',
  devtool: 'cheap-module-source-map',
  plugins: [new rspack.HtmlRspackPlugin({ template: './index.html' })],
})
const server = new RspackDevServer(
  {
    host: '127.0.0.1',
    port: Number(process.env.PORT || 5173),
    static: false,
    hot: false,
    liveReload: true,
    watchFiles: ['index.html'],
  },
  compiler,
)
await server.start()
