import os from 'node:os'
import path from 'node:path'
import makeFetchHappen from 'make-fetch-happen'

const xdgCacheHome = process.env.XDG_CACHE_HOME

// Locate the cross-platfrom cache directory
const cacheBase =
  process.platform === 'win32'
    ? process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local')
    : process.platform === 'darwin'
      ? path.join(os.homedir(), 'Library', 'Caches')
      : xdgCacheHome && path.isAbsolute(xdgCacheHome)
        ? xdgCacheHome
        : path.join(os.homedir(), '.cache')

// Downloads are cached here and reused by later --embedded builds.
export const DEFAULT_CACHE_PATH = path.join(cacheBase, 'openapi-generate-html')

// Google Fonts picks the font format from the User-Agent. Without a browser
// UA it serves TTF; with one it serves the much smaller WOFF2.
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'

/**
 * Render every dependency of a UI to an HTML snippet.
 * Returns { [name]: '<script ...>' | '<link ...>' | '<style>...</style>' }.
 */
export async function renderAssets(
  dependencies,
  { embedded = false, cachePath = DEFAULT_CACHE_PATH } = {},
) {
  const fetch = createFetch(cachePath)
  const entries = await Promise.all(
    Object.entries(dependencies).map(async ([name, dep]) => [
      name,
      embedded ? await renderEmbedded(dep, fetch) : renderLinked(dep),
    ]),
  )
  return Object.fromEntries(entries)
}

export function renderLinked(dep) {
  const sri = dep.integrity
    ? ` integrity="${dep.integrity}" crossorigin="anonymous"`
    : ''
  if (dep.type === 'css') {
    return `<link rel="stylesheet" href="${escapeAttr(dep.url)}"${sri}>`
  }
  if (dep.type === 'js') {
    return `<script src="${escapeAttr(dep.url)}"${sri}></script>`
  }
  throw new Error(`Unknown dependency type "${dep.type}" for ${dep.url}`)
}

export function createFetch(cachePath = DEFAULT_CACHE_PATH, options = {}) {
  return makeFetchHappen.defaults({
    cachePath: cachePath,
    cache: 'force-cache',
    retry: { retries: 2 },
    headers: { 'User-Agent': USER_AGENT },
    ...options,
  })
}

export async function renderEmbedded(dep, fetch = createFetch()) {
  // make-fetch-happen rejects with code EINTEGRITY when the hash differs.
  const { buffer } = await download(fetch, dep.url, dep.integrity)
  const text = buffer.toString('utf-8')
  if (dep.type === 'css') {
    const css = await inlineCssUrls(text, dep.url, fetch)
    return `<style>${escapeClosingTag(css, 'style')}</style>`
  }
  if (dep.type === 'js') {
    return `<script>${escapeClosingTag(text, 'script')}</script>`
  }
  throw new Error(`Unknown dependency type "${dep.type}" for ${dep.url}`)
}

/**
 * Replace every url(...) in a stylesheet (fonts, images) with a data: URI,
 * so the stylesheet needs no network access.
 */
export async function inlineCssUrls(css, baseUrl, fetch = createFetch()) {
  // Quoted URLs may contain ")", so each quote style has its own branch.
  const pattern = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^'")]*))\s*\)/g
  const refOf = (match) => (match[1] ?? match[2] ?? match[3]).trim()
  const urls = new Set()
  for (const match of css.matchAll(pattern)) {
    const ref = refOf(match)
    if (!ref.startsWith('data:') && !ref.startsWith('#')) {
      urls.add(ref)
    }
  }

  const dataUris = new Map()
  await Promise.all(
    [...urls].map(async (ref) => {
      const absolute = new URL(ref, baseUrl).toString()
      const { buffer, contentType } = await download(fetch, absolute)
      const mime = contentType || guessMime(absolute)
      dataUris.set(ref, `data:${mime};base64,${buffer.toString('base64')}`)
    }),
  )

  return css.replace(pattern, (whole, doubleQuoted, singleQuoted, bare) => {
    const dataUri = dataUris.get((doubleQuoted ?? singleQuoted ?? bare).trim())
    return dataUri ? `url("${dataUri}")` : whole
  })
}

// A literal "</script" inside inline JS would end the <script> element early.
// "<\/script" means the same thing in JS strings, regexes and comments.
export function escapeClosingTag(content, tag) {
  return content.replace(new RegExp(`</(${tag})`, 'gi'), '<\\/$1')
}

async function download(fetch, url, integrity) {
  try {
    const response = await fetch(url, integrity ? { integrity } : {})
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`)
    }
    const contentType = (response.headers.get('content-type') || '')
      .split(';')[0]
      .trim()
    return { buffer: Buffer.from(await response.arrayBuffer()), contentType }
  } catch (error) {
    const reason =
      error.code === 'EINTEGRITY'
        ? `integrity check failed (expected ${integrity})`
        : error.message
    throw new Error(`Failed to download ${url}: ${reason}`, { cause: error })
  }
}

function guessMime(url) {
  const ext = new URL(url).pathname.split('.').pop().toLowerCase()
  return (
    {
      woff2: 'font/woff2',
      woff: 'font/woff',
      ttf: 'font/ttf',
      otf: 'font/otf',
      svg: 'image/svg+xml',
      png: 'image/png',
      gif: 'image/gif',
    }[ext] || 'application/octet-stream'
  )
}

function escapeAttr(value) {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
}
