import { readFile } from 'node:fs/promises'
import { extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const distDirectory = fileURLToPath(new URL('../dist/', import.meta.url))

const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.woff2': 'font/woff2',
}

function cacheControl(pathname) {
  if (pathname === '/' || pathname === '/index.html' || pathname === '/sw.js'
    || pathname === '/registerSW.js' || pathname === '/manifest.webmanifest') {
    return 'no-cache'
  }
  if (pathname.startsWith('/assets/')) return 'public, max-age=31536000, immutable'
  return 'public, max-age=3600'
}

export async function serveStaticFile(request, response, pathname) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return false

  let relativePath
  try {
    relativePath = pathname === '/' ? 'index.html' : decodeURIComponent(pathname.slice(1))
  } catch {
    return false
  }
  if (relativePath.includes('\\') || relativePath.split('/').some((part) => !part || part.startsWith('.'))) {
    return false
  }

  const filePath = resolve(distDirectory, relativePath)
  let content
  try {
    content = await readFile(filePath)
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'EISDIR' || error.code === 'ENOTDIR') return false
    throw error
  }

  response.writeHead(200, {
    'Content-Type': contentTypes[extname(filePath).toLowerCase()] ?? 'application/octet-stream',
    'Content-Length': content.length,
    'Cache-Control': cacheControl(pathname),
  })
  response.end(request.method === 'HEAD' ? undefined : content)
  return true
}
