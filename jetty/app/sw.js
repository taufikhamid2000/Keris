const NAME = 'keris', HOME = new URL('./', location.href), MARKS = new Map(SAVED), PAGES = ['', 'market/']
const ALIAS = { 'index.html': '', market: 'market/', 'market/index.html': 'market/' }
const key = (path, mark) => new URL(`${path}?${mark}`, HOME).href
const keep = async (path, mark, body, type) => (await caches.open(NAME)).put(key(path, mark), new Response(body, { headers: { 'content-type': type } }))
const kept = async (path, mark) => {
  try {
    return await (await caches.open(NAME)).match(key(path, mark))
  } catch {
  }
}
const markOf = async (path, body) => {
  if (PAGES.includes(path)) return new TextDecoder().decode(body).match(/<!--keris ([0-9a-f]{8})-->/)?.[1]
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', body)).slice(0, 4)].map((n) => n.toString(16).padStart(2, '0')).join('')
}

const fetchOne = async (path, mark) => {
  const plain = new URL(path, HOME).href
  const tries = [[path.startsWith('assets/v1/') ? key(path, mark) : plain, 'force-cache'], [`${plain}?${mark}-${Date.now()}`, 'reload']]
  for (const [url, cache] of tries) {
    const r = await fetch(url, { cache, priority: 'low' })
    if (!r.ok) continue
    const body = await r.arrayBuffer()
    if (await markOf(path, body) === mark) return keep(path, mark, body, r.headers.get('content-type') ?? '')
  }
  throw new Error('wrong file for ' + path)
}
const missing = async () => {
  const have = new Set((await (await caches.open(NAME)).keys()).map((r) => r.url))
  return SAVED.filter(([path, mark]) => !have.has(key(path, mark)))
}
const save = async () => {
  for (let left = await missing(); left.length; left = await missing()) {
    const next = async () => {
      while (left.length) await fetchOne(...left.shift())
    }
    await Promise.all([next(), next(), next(), next()])
  }
}
const tidy = async () => {
  const cache = await caches.open(NAME), wanted = new Set(SAVED.map((f) => key(...f)))
  for (const r of await cache.keys()) if (!wanted.has(r.url)) await cache.delete(r)
}

const latest = async (e, path) => {
  const stop = new AbortController()
  let timer = setTimeout(() => stop.abort(), 3000)
  try {
    const r = await fetch(e.request, { cache: 'no-cache', signal: stop.signal })
    if (r.type === 'opaqueredirect') return r
    if (!r.ok) throw new Error(r.status)
    clearTimeout(timer)
    timer = setTimeout(() => stop.abort(), 8000)
    const body = await r.arrayBuffer(), mark = await markOf(path, body)
    if (mark && !await kept(path, mark)) e.waitUntil(keep(path, mark, body, 'text/html; charset=utf-8').catch(() => {}))
    return new Response(body, { headers: r.headers })
  } finally {
    clearTimeout(timer)
  }
}
const open = async (e, path, saved) => {
  const old = await kept(path, MARKS.get(path))
  if (!old) return fetch(e.request)
  return saved ? old : latest(e, path).catch(() => old)
}
const testing = (url) => {
  const q = url && new URL(url).searchParams
  return !!q && (q.has('test') || q.has('still'))
}

addEventListener('install', (e) => e.waitUntil(save().then(() => skipWaiting())))
addEventListener('activate', (e) => e.waitUntil(clients.claim()))
addEventListener('message', (e) => e.waitUntil((async () => {
  await save()
  const windows = await clients.matchAll({ type: 'window', includeUncontrolled: true })
  if (e.data === MARKS.get('') && windows.length < 2 && !registration.installing && !registration.waiting) await tidy()
  e.source.postMessage('saved')
})()))
addEventListener('fetch', (e) => {
  const { request } = e, url = new URL(request.url)
  if (request.method !== 'GET' || !url.href.startsWith(HOME.href)) return
  const asked = url.pathname.slice(HOME.pathname.length), path = ALIAS[asked] ?? asked
  if (request.mode === 'navigate') {
    if (PAGES.includes(path) && !testing(url)) e.respondWith(open(e, path, url.searchParams.has('saved')))
    return
  }
  if (testing(request.referrer) || PAGES.includes(path)) return
  const mark = path.startsWith('assets/') && url.search.slice(1).split('-')[0] || MARKS.get(path)
  if (mark) e.respondWith(kept(path, mark).then((r) => r ?? fetch(request)))
})
