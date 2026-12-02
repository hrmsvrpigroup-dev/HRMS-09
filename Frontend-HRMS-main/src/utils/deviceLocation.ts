export interface CapturedDeviceInfo {
  device: 'Mobile' | 'Tablet' | 'Laptop / PC'
  os: string
  model?: string
  browser?: string
  lat?: number
  lng?: number
  address?: string
  locationSource?: 'GPS' | 'NETWORK'
}

function parseDeviceModelFromUA(ua: string): string | undefined {
  if (/iPhone/i.test(ua)) return 'iPhone'
  if (/iPad/i.test(ua)) return 'iPad'
  // Android UA typically contains: (Linux; Android 13; SM-S918B Build/...) or (Linux; Android 10; K)
  const androidMatch = ua.match(/Android[^;]*;\s*([^;)]+?)(?:\s+Build\/|;|\))/i)
  if (androidMatch && androidMatch[1]) {
    const candidate = androidMatch[1].trim()
    if (candidate && candidate !== 'K' && candidate.length > 1 && !/^wv$/i.test(candidate)) {
      return candidate
    }
  }
  return undefined
}

function detectBrowserFromUA(ua: string): string | undefined {
  if (/EdgA|EdgiOS|Edg\//i.test(ua)) return 'Edge'
  if (/OPR\/|Opera/i.test(ua)) return 'Opera'
  if (/SamsungBrowser/i.test(ua)) return 'Samsung Internet'
  if (/CriOS|Chrome\//i.test(ua) && !/Edg/i.test(ua)) return 'Chrome'
  if (/FxiOS|Firefox\//i.test(ua)) return 'Firefox'
  if (/Safari\//i.test(ua) && !/Chrome|CriOS/i.test(ua)) return 'Safari'
  return undefined
}

export async function detectDeviceAndOs(): Promise<{
  device: 'Mobile' | 'Tablet' | 'Laptop / PC'
  os: string
  model?: string
  browser?: string
}> {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : ''
  const maxTouch = typeof navigator !== 'undefined' ? navigator.maxTouchPoints || 0 : 0
  const minScreen =
    typeof window !== 'undefined' && window.screen
      ? Math.min(window.screen.width, window.screen.height)
      : 1024

  let os = 'Other'
  if (/Android/i.test(ua)) os = 'Android'
  else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS'
  else if (/Windows/i.test(ua)) os = 'Windows'
  else if (/Macintosh|Mac OS X/i.test(ua)) os = 'Mac'
  else if (/Linux/i.test(ua)) os = 'Linux'

  let isMobile = /Android|iPhone|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua)
  let isTablet = /iPad|Tablet/i.test(ua)
  let model = parseDeviceModelFromUA(ua)
  const browser = detectBrowserFromUA(ua)

  // iPadOS Safari / Desktop-mode iOS reports "Macintosh" with touch points
  if (os === 'Mac' && maxTouch > 1) {
    os = 'iPadOS'
    isTablet = true
    model = model || 'iPad'
  }

  // Android Chrome/WebView in "Desktop site" mode reports "X11; Linux x86_64" with touch points & small screen
  if (os === 'Linux' && maxTouch > 1 && minScreen <= 900) {
    os = 'Android'
    isMobile = true
  }

  // Use User-Agent Client Hints API (Chromium/Android/Edge/Windows) for exact device & model
  const uaData = typeof navigator !== 'undefined' ? (navigator as any).userAgentData : undefined
  if (uaData) {
    if (typeof uaData.mobile === 'boolean' && uaData.mobile) {
      isMobile = true
    }
    if (uaData.platform) {
      const p = String(uaData.platform)
      if (/android/i.test(p)) os = 'Android'
      else if (/ios/i.test(p)) os = 'iOS'
      else if (/windows/i.test(p)) os = 'Windows'
      else if (/mac/i.test(p) && maxTouch <= 1) os = 'Mac'
      else if (/linux/i.test(p) && maxTouch <= 1) os = 'Linux'
    }
    if (typeof uaData.getHighEntropyValues === 'function') {
      try {
        const hints = await uaData.getHighEntropyValues(['model', 'platform'])
        if (hints?.model && String(hints.model).trim()) {
          model = String(hints.model).trim()
        }
        if (hints?.platform) {
          const hp = String(hints.platform)
          if (/android/i.test(hp)) {
            os = 'Android'
            isMobile = true
          }
        }
      } catch {
        // Ignore if browser blocks high-entropy hints
      }
    }
  }

  const device: 'Mobile' | 'Tablet' | 'Laptop / PC' = isMobile
    ? 'Mobile'
    : isTablet
    ? 'Tablet'
    : 'Laptop / PC'

  return { device, os, ...(model ? { model } : {}), ...(browser ? { browser } : {}) }
}

function getPositionPromise(options: PositionOptions): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options)
  })
}

export async function captureDeviceAndLocation(): Promise<CapturedDeviceInfo> {
  const base = await detectDeviceAndOs()

  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return base
  }

  let pos: GeolocationPosition | null = null
  let locationSource: 'GPS' | 'NETWORK' = 'GPS'

  try {
    pos = await getPositionPromise({
      enableHighAccuracy: true,
      timeout: 6000,
      maximumAge: 120000,
    })
  } catch {
    // Fallback to fast network/Wi-Fi geolocation when high-accuracy GPS times out indoors
    try {
      locationSource = 'NETWORK'
      pos = await getPositionPromise({
        enableHighAccuracy: false,
        timeout: 5000,
        maximumAge: 300000,
      })
    } catch {
      pos = null
    }
  }

  if (!pos) {
    return base
  }

  const lat = Math.round(pos.coords.latitude * 1e6) / 1e6
  const lng = Math.round(pos.coords.longitude * 1e6) / 1e6
  let address: string | undefined

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 3000)
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
      { signal: controller.signal }
    )
    clearTimeout(timer)
    if (res.ok) {
      const data = await res.json()
      const addr = data?.address || {}
      const parts = [
        addr.suburb || addr.neighbourhood || addr.road,
        addr.city || addr.town || addr.village || addr.state_district,
      ].filter(Boolean)
      if (parts.length > 0) {
        address = parts.join(', ')
      } else if (typeof data?.display_name === 'string') {
        address = data.display_name.split(',').slice(0, 2).join(',').trim()
      }
    }
  } catch {
    // Reverse geocoding is optional; lat/lng is still preserved
  }

  return { ...base, lat, lng, locationSource, ...(address ? { address } : {}) }
}

export interface ParsedLoginMeta {
  method: string
  device: string
  os?: string
  model?: string
  browser?: string
  lat?: number
  lng?: number
  address?: string
  locationSource?: string
}

export function parseLoginMethodMeta(raw?: string | null): ParsedLoginMeta {
  if (!raw) {
    return { method: 'WEBCAM', device: 'Laptop / PC' }
  }
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw)
      return {
        method: parsed.method || 'WEBCAM',
        device: parsed.device || 'Laptop / PC',
        os: parsed.os,
        model: parsed.model,
        browser: parsed.browser,
        lat: typeof parsed.lat === 'number' ? parsed.lat : undefined,
        lng: typeof parsed.lng === 'number' ? parsed.lng : undefined,
        address: parsed.address,
        locationSource: parsed.locationSource,
      }
    } catch {
      // fall through to legacy handling
    }
  }
  if (raw === 'MOBILE_QR') {
    return { method: 'MOBILE_QR', device: 'Mobile' }
  }
  return { method: raw, device: 'Laptop / PC' }
}
