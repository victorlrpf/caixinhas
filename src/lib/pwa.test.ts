import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { manifest, THEME_COLOR } from './pwa'

const root = join(__dirname, '..', '..')
const publicFile = (src: string) => join(root, 'public', src.replace(/^\//, ''))

/** Lê largura e altura do cabeçalho de um PNG */
function pngSize(file: string) {
  const buf = readFileSync(file)
  return `${buf.readUInt32BE(16)}x${buf.readUInt32BE(20)}`
}

describe('manifesto do app instalável', () => {
  it('abre em tela cheia, em português, a partir do início', () => {
    expect(manifest.display).toBe('standalone')
    expect(manifest.lang).toBe('pt-BR')
    expect(manifest.short_name).toBe('Caixinha')
    expect(manifest.start_url).toBe('/')
    expect(manifest.scope).toBe('/')
    expect(manifest.theme_color).toBe(THEME_COLOR)
  })

  it('a cor do tema é a mesma do index.html', () => {
    const html = readFileSync(join(root, 'index.html'), 'utf8')
    expect(html).toContain(`<meta name="theme-color" content="${THEME_COLOR}" />`)
  })

  it('tem ícones de 192 e 512, comuns e maskable', () => {
    const icons = manifest.icons ?? []
    for (const size of ['192x192', '512x512']) {
      expect(icons.some((i) => i.sizes === size && i.purpose !== 'maskable')).toBe(true)
      expect(icons.some((i) => i.sizes === size && i.purpose === 'maskable')).toBe(true)
    }
  })

  it('cada ícone existe na pasta public e tem o tamanho declarado', () => {
    for (const icon of manifest.icons ?? []) {
      const file = publicFile(icon.src)
      expect(existsSync(file), icon.src).toBe(true)
      expect(pngSize(file), icon.src).toBe(icon.sizes)
    }
  })

  it('o iPhone tem seu ícone de 180 e as marcações de app', () => {
    const html = readFileSync(join(root, 'index.html'), 'utf8')
    expect(html).toContain('rel="apple-touch-icon" href="/apple-touch-icon-180x180.png"')
    expect(html).toContain('name="apple-mobile-web-app-capable" content="yes"')
    expect(html).toContain('viewport-fit=cover')
    expect(pngSize(publicFile('/apple-touch-icon-180x180.png'))).toBe('180x180')
  })
})
