import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { pathToFileURL } from 'node:url'
await fs.mkdir('build', { recursive: true })
const server = spawn(process.execPath, ['scripts/serve.ts'])
try {
  await once(server.stdout, 'data')
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
  })
  try {
    const p = await browser.newPage({ viewport: { width: 1380, height: 1030 } })
    const errors: string[] = []
    p.setDefaultTimeout(8000)
    p.on('pageerror', (e) => {
      console.error(e)
      errors.push(e.message)
    })
    const base = 'http://127.0.0.1:4173/'
    await p.goto(base)
    await p.locator('.item').first().waitFor({ timeout: 5000 })
    assert.equal(await p.locator('.item').count(), 17)
    await p.screenshot({ path: 'build/desktop.png' })
    await p.locator('#preset').selectOption('banking')
    assert.equal(await p.locator('.item input:checked').count(), 2)
    await p.locator('#reset').click()
    await p.locator('#locations').click()
    await p.locator('#city').fill('Paris')
    assert.ok((await p.locator('#cityList').innerText()).includes('Paris'))
    await p.locator('#close').click()
    await p.locator('dialog').waitFor({ state: 'hidden' })
    await p.setViewportSize({ width: 390, height: 844 })
    await p.screenshot({ path: 'build/mobile.png' })
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await p.goto(base + '?geoip-ir&geosite-ir&non-repetitive&sort=ip-first')
    assert.equal(await p.locator('.item input:checked').count(), 2)
    await p.locator('#preview').click()
    assert.match(await p.locator('#lines').innerText(), /^\d+\.\d+\.\d+\.\d+\//)
    await p.keyboard.press('Escape')
    assert.match(await p.locator('#mirror').inputValue(), /iran-core-ip-first.txt/)
    const [download] = await Promise.all([
      p.waitForEvent('download'),
      p.locator('#download').click(),
    ])
    assert.equal(
      await fs.readFile(await download.path(), 'utf8'),
      await fs.readFile('dist/v1/glinet/ir/iran-core-ip-first.txt', 'utf8'),
    )
    await p.locator('#dedupe').uncheck()
    assert.equal(await p.locator('#copy').isVisible(), false)
    await p.locator('#group').selectOption('Finance')
    assert.equal(await p.locator('.item').count(), 4)
    await p.locator('#search').fill('bankmellat.ir')
    assert.equal(await p.locator('.item').count(), 1)
    await p.locator('#country').selectOption('fr')
    await p.getByText(/geoip:fr ·/).waitFor()
    await p.locator('#country').selectOption('world')
    await p.getByText('Global routing rules', { exact: true }).last().waitFor()
    await p.locator('#search').fill('geosite:category-bank-ir')
    await p.getByText(/geosite:category-bank-ir ·/).waitFor()
    await p.setViewportSize({ width: 1380, height: 1120 })
    await p.locator('#dedupe').check()
    await p.locator('[data-topic="Social"]').click()
    await p.locator('#region').selectOption('ir')
    await p.getByText(/geosite:category-social-media-ir ·/).waitFor()
    await p.locator('#region').selectOption('all')
    for (const id of ['geosite:meta ·', 'geoip:twitter ·', 'geosite:category-social-media-ir ·']) {
      await p.locator('.item').filter({ hasText: id }).locator('input').check()
    }
    assert.match(await p.locator('#rawLink').inputValue(), /sets\/social-ip-first.txt/)
    await p.evaluate(() => scrollTo(0, 0))
    await p.screenshot({ path: 'build/social.png' })
    await p.locator('#clean').uncheck()
    assert.ok(await p.locator('#copy').isHidden())
    await p.locator('#preview').click()
    assert.match(await p.locator('#lines').innerText(), /^# geoip:twitter/)
    await p.locator('#close').click()
    await p.locator('[data-core="xray"]').click()
    assert.ok(await p.locator('#refs').isVisible())
    await p.reload()
    await p.locator('#refs').waitFor()
    const [tags] = await Promise.all([p.waitForEvent('download'), p.locator('#refs').click()])
    assert.match(await fs.readFile(await tags.path(), 'utf8'), /^geoip:twitter\n/)
    await p.context().setOffline(true)
    await p.goto(pathToFileURL('dist/atlas-offline.html').href)
    await p.locator('#country').selectOption('de')
    await p.getByText(/geoip:de ·/).waitFor()
    assert.deepEqual(errors, [])
    console.log('Desktop, mobile, share state, download parity, lookup, offline OK')
  } finally {
    await browser.close()
  }
} finally {
  server.kill()
}
