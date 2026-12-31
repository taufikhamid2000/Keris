import { taste } from "./taste.js";
const BIG = /h1|#years|#place|#load|#phone/;

function grow(rules) {
  for (const r of rules) {
    if (r.cssRules?.length) grow(r.cssRules);
    const size = r.style?.getPropertyValue("font-size");
    if (size && /px/.test(size) && !size.includes("--text") && !BIG.test(r.selectorText)) r.style.setProperty("font-size", `calc(${size} * var(--text,1))`, r.style.getPropertyPriority("font-size"));
  }
}
export function lettering() {
  for (const s of document.styleSheets) grow(s.cssRules);
  document.documentElement.style.setProperty("--text", taste.text / 100);
}
