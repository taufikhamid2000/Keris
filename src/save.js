const KEY='keris-save-v1'
export function save(state){try{localStorage.setItem(KEY,JSON.stringify(state))}catch{}}
export function load(){try{const s=JSON.parse(localStorage.getItem(KEY));return s?.v===1?s:null}catch{return null}}
export function wipe(){try{localStorage.removeItem(KEY)}catch{}}
