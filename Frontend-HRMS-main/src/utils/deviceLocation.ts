export interface CapturedDeviceInfo {
  device: 'Mobile' | 'Laptop / PC'
  os: string
  lat?: number
  lng?: number
  address?: string
}

export function detectDeviceAndOs(): { device: 'Mobile' | 'Laptop / PC'; os: string } {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : ''
  const isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua)

  let os = 'Other'
  if (/Android/i.test(ua)) os = 'Android'
  else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS'
  else if (/Windows/i.test(ua)) os = 'Windows'
  else if (/Macintosh|Mac OS X/i.test(ua)) os = 'Mac'
  else if (/Linux/i.test(ua)) os = 'Linux'

  return {
    device: isMobile ? 'Mobile' : 'Laptop / PC',
    os,
  }
}

export async function captureDeviceAndLocation(): Promise<CapturedDeviceInfo> {
  const base = detectDeviceAndOs()

  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return base
  }

  try {
    const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 4000,
        maximumAge: 60000,
      })
    })

    const lat = Math.round(pos.coords.latitude * 1e6) / 1e6
    const lng = Math.round(pos.coords.longitude * 1e6) / 1e6
    let address: string | undefined

    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 2500)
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

    return { ...base, lat, lng, ...(address ? { address } : {}) }
  } catch {
    return base
  }
}

export interface ParsedLoginMeta {
  method: string
  device: string
  os?: string
  lat?: number
  lng?: number
  address?: string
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
        lat: typeof parsed.lat === 'number' ? parsed.lat : undefined,
        lng: typeof parsed.lng === 'number' ? parsed.lng : undefined,
        address: parsed.address,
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

