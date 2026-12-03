import crypto from 'crypto'
import fs from 'fs'
import http from 'http'
import os from 'os'
import path from 'path'
import {
  describe,
  test,
  expect,
  beforeAll,
  afterAll,
  beforeEach,
  afterEach,
} from 'vitest'
import { UI } from '../constants/index.js'
import { DEPENDENCIES } from '../constants/dependencies.js'
import {
  renderAssets,
  renderLinked,
  renderEmbedded,
  inlineCssUrls,
  escapeClosingTag,
  createFetch,
} from './assets.js'

function sri(text) {
  return `sha384-${crypto.createHash('sha384').update(text).digest('base64')}`
}

// Local server standing in for the CDNs. Tests set `files` and read `hits`.
let server
let baseUrl
let files = {}
let hits = []
let cachePath
let tempDirs = []

beforeAll(async () => {
  server = http.createServer((req, res) => {
    hits.push(req.url)
    const file = files[req.url]
    if (!file) {
      res.writeHead(404).end()
      return
    }
    const serveFile = () => {
      res.writeHead(200, {
        'Content-Type': file.type || 'application/octet-stream',
        'Cache-Control':
          file.cacheControl || 'public, max-age=31536000, immutable',
      })
      res.end(file.body)
    }
    if (file.delay) {
      setTimeout(serveFile, file.delay)
      return
    }
    serveFile()
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

afterAll(async () => {
  await new Promise((resolve) => server.close(resolve))
})

beforeEach(() => {
  files = {}
  hits = []
  cachePath = fs.mkdtempSync(path.join(os.tmpdir(), 'ogh-cache-'))
  tempDirs.push(cachePath)
})

afterEach(() => {
  for (const dir of tempDirs) {
    fs.rmSync(dir, { recursive: true, force: true })
  }
  tempDirs = []
})

describe('renderLinked', () => {
  test('renders a script tag with SRI', () => {
    const html = renderLinked({
      type: 'js',
      url: 'https://cdn.example/a.js',
      integrity: 'sha384-abc',
    })
    expect(html).toBe(
      '<script src="https://cdn.example/a.js" integrity="sha384-abc" crossorigin="anonymous"></script>',
    )
  })

  test('renders a stylesheet link without SRI and escapes &', () => {
    const html = renderLinked({
      type: 'css',
      url: 'https://fonts.example/css?a=1&b=2',
    })
    expect(html).toBe(
      '<link rel="stylesheet" href="https://fonts.example/css?a=1&amp;b=2">',
    )
  })
})

describe('default CDN output', () => {
  test('renders pinned CDN tags without fetching', async () => {
    const assets = await renderAssets(DEPENDENCIES[UI.REDOC], { cachePath })
    expect(assets.redocJs).toBe(
      '<script src="https://cdn.jsdelivr.net/npm/redoc@2.5.4/bundles/redoc.standalone.js" integrity="sha384-w447zOpYfw/1Tv/5AK9NfHTlQIqE3RVR6KY62jCyy9zNDgO64cMwGGP1Fj0zJVf5" crossorigin="anonymous"></script>',
    )
    expect(assets.materials).toContain(
      'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20,400,0,0&amp;icon_names=search',
    )
    expect(hits).toEqual([])
  })
})

describe('renderEmbedded', () => {
  test('inlines JS and escapes closing script tags', async () => {
    const body = 'var s = "</script>";'
    files['/a.js'] = { body, type: 'application/javascript' }
    const html = await renderEmbedded(
      { type: 'js', url: `${baseUrl}/a.js`, integrity: sri(body) },
      createFetch(cachePath),
    )
    expect(html).toBe('<script>var s = "<\\/script>";</script>')
  })

  test('fails when the integrity hash does not match', async () => {
    files['/a.js'] = { body: 'tampered' }
    await expect(
      renderEmbedded(
        { type: 'js', url: `${baseUrl}/a.js`, integrity: sri('original') },
        createFetch(cachePath, { retry: false }),
      ),
    ).rejects.toThrow(/integrity check failed/)
  })

  test('fails on HTTP errors', async () => {
    await expect(
      renderEmbedded(
        { type: 'js', url: `${baseUrl}/missing.js` },
        createFetch(cachePath),
      ),
    ).rejects.toThrow(/Failed to download .*missing\.js: 404/)
  })

  test('fails fast when a download times out', async () => {
    files['/slow.js'] = { body: 'console.log(1)', delay: 500 }
    await expect(
      renderEmbedded(
        { type: 'js', url: `${baseUrl}/slow.js` },
        createFetch(cachePath, { timeout: 20, retry: false }),
      ),
    ).rejects.toThrow(/Failed to download .*slow\.js/)
  })

  test('reuses a stale cached asset without a network request', async () => {
    files['/offline.js'] = {
      body: 'console.log(1)',
      cacheControl: 'public, max-age=0',
    }
    const dep = { type: 'js', url: `${baseUrl}/offline.js` }
    const fetch = createFetch(cachePath, { retry: false })

    await renderEmbedded(dep, fetch)
    files = {}
    const html = await renderEmbedded(dep, fetch)

    expect(html).toBe('<script>console.log(1)</script>')
    expect(hits).toEqual(['/offline.js'])
  })

  test('serves a second build from the cache', async () => {
    const body = 'console.log(1)'
    files['/lib.js'] = { body, type: 'application/javascript' }
    const dep = { type: 'js', url: `${baseUrl}/lib.js`, integrity: sri(body) }

    await renderEmbedded(dep, createFetch(cachePath))
    files = {}
    const html = await renderEmbedded(dep, createFetch(cachePath))

    expect(html).toBe(`<script>${body}</script>`)
    expect(hits).toEqual(['/lib.js'])
  })
})

describe('inlineCssUrls', () => {
  test('keeps fragments and quoted parentheses in font URLs', async () => {
    files['/f/a(b).woff2'] = { body: 'FONT', type: 'font/woff2' }
    files['/img/icon.svg'] = { body: '<svg/>', type: 'image/svg+xml' }
    const css = [
      `@font-face { src: url("${baseUrl}/f/a(b).woff2") format('woff2'); }`,
      '.icon { background: url("../img/icon.svg"); }',
    ].join('\n')
    const result = await inlineCssUrls(
      css,
      `${baseUrl}/css/style.css`,
      createFetch(cachePath),
    )
    expect(result).toContain(
      `url("data:font/woff2;base64,${Buffer.from('FONT').toString('base64')}")`,
    )
    expect(result).toContain(
      `url("data:image/svg+xml;base64,${Buffer.from('<svg/>').toString('base64')}")`,
    )
    expect(hits).toEqual(['/f/a(b).woff2', '/img/icon.svg'])
  })

  test('replaces font urls with data URIs and keeps existing data URIs', async () => {
    files['/f/a.woff2'] = { body: 'FONT', type: 'font/woff2' }
    files['/img/icon.svg'] = { body: '<svg/>' }
    const css = [
      `@font-face { src: url(${baseUrl}/f/a.woff2) format('woff2'); }`,
      '.icon { background: url("../img/icon.svg"); }',
      '.x { background: url(data:image/png;base64,AAAA); }',
    ].join('\n')
    const result = await inlineCssUrls(
      css,
      `${baseUrl}/css/style.css`,
      createFetch(cachePath),
    )
    expect(result).toContain(
      `url("data:font/woff2;base64,${Buffer.from('FONT').toString('base64')}")`,
    )
    // the server sends application/octet-stream, so the type is kept as is
    expect(result).toContain(
      `url("data:application/octet-stream;base64,${Buffer.from('<svg/>').toString('base64')}")`,
    )
    expect(result).toContain('url(data:image/png;base64,AAAA)')
  })
})

describe('renderAssets', () => {
  test('returns linked tags by default without fetching', async () => {
    const assets = await renderAssets(
      { lib: { type: 'js', url: `${baseUrl}/lib.js` } },
      { cachePath },
    )
    expect(assets.lib).toBe(`<script src="${baseUrl}/lib.js"></script>`)
    expect(hits).toEqual([])
  })

  test('inlines JS and CSS with its fonts when embedded', async () => {
    const font = Buffer.from('FONT').toString('base64')
    files['/lib.js'] = { body: 'console.log(1)' }
    files['/style.css'] = {
      body: `@font-face { src: url(/f/a.woff2); }`,
      type: 'text/css',
    }
    files['/f/a.woff2'] = { body: 'FONT', type: 'font/woff2' }

    const assets = await renderAssets(
      {
        js: { type: 'js', url: `${baseUrl}/lib.js` },
        css: { type: 'css', url: `${baseUrl}/style.css` },
      },
      { embedded: true, cachePath },
    )

    expect(assets.js).toBe('<script>console.log(1)</script>')
    expect(assets.css).toBe(
      `<style>@font-face { src: url("data:font/woff2;base64,${font}"); }</style>`,
    )
  })
})

describe('escapeClosingTag', () => {
  test('is case-insensitive', () => {
    expect(escapeClosingTag('a</STYLE>b', 'style')).toBe('a<\\/STYLE>b')
  })
})
