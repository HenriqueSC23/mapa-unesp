import type { Page } from '@playwright/test'

const tilePng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAAAAAA6fptVAAAACklEQVR4nGNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==',
  'base64',
)

export async function simularTiles(page: Page, indisponivel = false) {
  await page.route('https://tile.openstreetmap.org/**', async (route) => {
    if (indisponivel) await route.abort()
    else await route.fulfill({ contentType: 'image/png', body: tilePng })
  })
}
