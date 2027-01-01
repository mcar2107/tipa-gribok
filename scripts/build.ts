import { build } from 'esbuild'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

const smoke = process.argv.includes('--smoke')
const result = await build({
  entryPoints: [smoke ? 'tests/webkit.ts' : 'src/main.ts'],
  bundle: true,
  write: false,
  format: 'iife',
  target: 'safari15',
  loader: { '.mp3': 'base64' },
  charset: 'utf8',
  minify: !smoke,
})
const template = await readFile('index.html', 'utf8')
const script = result.outputFiles[0].text.replaceAll(/<\/script/gi, '<\\/script')
const html = template.replace('/* GAME */', () => script)
await mkdir('dist', { recursive: true })
await writeFile(smoke ? 'dist/smoke.html' : 'dist/game.html', html)
