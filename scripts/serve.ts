import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname } from 'node:path'
const types: Record<string, string> = {
  '.txt': 'text/plain',
  '.html': 'text/html',
  '.json': 'application/json',
}
createServer(async (req, res) => {
  try {
    const path = resolve(
      'dist',
      '.' + decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname),
    )
    const file = path === resolve('dist') ? path + '/index.html' : path
    if (!file.startsWith(resolve('dist') + '/')) throw Error('Bad path')
    const bytes = await readFile(file)
    res.setHeader(
      'Content-Type',
      (types[extname(file)] || 'application/octet-stream') + '; charset=utf-8',
    )
    res.end(bytes)
  } catch {
    res.writeHead(404)
    res.end('Not found')
  }
}).listen(4173, '127.0.0.1', () => console.log('http://127.0.0.1:4173'))
