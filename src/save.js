const KEY='keris-save-v1'
export function save(state){try{localStorage.setItem(KEY,JSON.stringify(state))}catch{}}
export function load(){try{const s=JSON.parse(localStorage.getItem(KEY));return s?.v===1?s:null}catch{return null}}
export function wipe(){try{localStorage.removeItem(KEY)}catch{}}
const PREFS='keris-prefs',PLAIN={sens:1,invert:false}
export function prefs(){try{return {...PLAIN,...JSON.parse(localStorage.getItem(PREFS))}}catch{return {...PLAIN}}}
export function keepPrefs(p){try{localStorage.setItem(PREFS,JSON.stringify(p))}catch{}}
