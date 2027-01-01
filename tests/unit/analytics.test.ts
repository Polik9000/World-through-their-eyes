import { afterEach, expect, it, vi } from 'vitest'
import { startAnalytics } from '../../src/lib/analytics'

const atlas = 'https://polik9000.github.io/World-through-their-eyes/'
function visit(url = atlas, privacy = {}) {
  const Image = vi.fn()
  vi.stubGlobal('Image', Image)
  vi.stubGlobal('location', new URL(url))
  vi.stubGlobal('navigator', privacy)
  return Image
}

afterEach(() => { vi.unstubAllGlobals() })

it('stays off without a site, on previews and when visitors opt out', () => {
  const image = visit()
  startAnalytics()
  startAnalytics('site.example')
  expect(image).not.toHaveBeenCalled()
  for (const request of [
    () => visit('https://example.test/World-through-their-eyes/'),
    () => visit(atlas + 'preview/'),
    () => visit(atlas, { doNotTrack: '1' }),
    () => visit(atlas, { globalPrivacyControl: true }),
  ]) {
    const preview = request()
    startAnalytics('test-only')
    expect(preview).not.toHaveBeenCalled()
  }
})

it('counts one atlas pageview without shared observer data', () => {
  const image = visit(atlas + '?lat=49.2&lon=36.9#role=merchant')
  startAnalytics('test-only')
  expect(image).toHaveBeenCalledTimes(1)
  expect(image.mock.instances[0]).toMatchObject({
    referrerPolicy: 'no-referrer',
    src: expect.stringMatching(/^https:\/\/test-only\.goatcounter\.com\/count\?p=\/World-through-their-eyes\/&rnd=\d+$/),
  })
})
