import {readFileSync, writeFileSync, mkdirSync} from 'node:fs'
const music=['meadow','canyon','castle','boss'].map(id=>readFileSync('assets/music/'+id+'.mp3').toString('base64'))
const game=readFileSync('src/game.js','utf8').replace('GAME_MUSIC',()=>JSON.stringify(music))
mkdirSync('dist',{recursive:true})
writeFileSync('dist/game.html',readFileSync('index.html','utf8').replace('/* GAME */',()=>game))
