// Set VITE_GOATCOUNTER_SITE to the verified account name at build time.
export function startAnalytics(site?: string) {
  if (!site || !/^[a-z0-9][a-z0-9-]{0,48}[a-z0-9]$/.test(site)) return
  const path = '/World-through-their-eyes/'
  if (location.origin !== 'https://polik9000.github.io' ||
      (location.pathname !== path && location.pathname !== path + 'index.html')) return
  if (navigator.doNotTrack === '1' ||
      ('globalPrivacyControl' in navigator && navigator.globalPrivacyControl)) return

  // Shared links contain observer positions and scenario state. Count only the atlas.
  const pixel = new Image()
  pixel.referrerPolicy = 'no-referrer'
  pixel.src = `https://${site}.goatcounter.com/count?p=${path}&rnd=${Date.now()}`
}
