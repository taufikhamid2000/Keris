import {readFileSync,readdirSync} from 'node:fs'
const src=new URL('../src/',import.meta.url)
const CODE=/^(Key|Digit|Arrow|Shift|Control|Escape|Space|Slash|Tab)/
export function literals(){
  const out=new Set()
  for(const f of readdirSync(src).filter(f=>f.endsWith('.js')&&f!=='words.js')){
    const s=readFileSync(new URL(f,src),'utf8')
    for(const m of s.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)){
      const v=m[1]
      if(!/^[A-Z\[“…]/.test(v)||CODE.test(v)||/[#<>=_]|\w\(/.test(v)||/[{}]/.test(v.replace(/\{\w+\}/g,'')))continue
      if(!/[a-z]/.test(v)&&!/^[A-Z ]{4,}$/.test(v))continue
      if(/^[A-Z][a-z]+$/.test(v)&&!SINGLE.has(v))continue
      out.add(v.replace(/\\'/g,"'"))
    }
  }
  return out
}
export const SINGLE=new Set(['Takedown','Next','Goodbye','Goal','Parry','Boat','Orders','Morning','Daylight','Night','Auto','High','Balanced','Low','Stone','Pepper','Torch','Mother','Rice','Fruit','Spices','Cloth','Porcelain','Fisherman','Ferryman','Trade','Eat','Action','Keyboard','Controller','Touch','Click','Shield','Blade','Compass','Figure','Strike','Roll','Stow','Take','Catfish','Mackerel','Scad','Stingray','Grouper','Gold','Line','Strain','Measuring…','Adjusting…'])
export function page(){
  const s=readFileSync(new URL('shell.html',src),'utf8').replace(/<style>[\s\S]*?<\/style>|<script>[\s\S]*?<\/script>|<svg[\s\S]*?<\/svg>/g,'')
  const out=new Set()
  for(const m of s.matchAll(/>([^<]+)</g)){const v=m[1].replace(/&nbsp;/g,' ').trim();if(/[a-z]/.test(v)&&!/^(Bahasa Melayu|English)$/.test(v))out.add(v)}
  for(const m of s.matchAll(/(?:title|aria-label)="([^"]+)"/g))out.add(m[1])
  return out
}
