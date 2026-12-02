import { Request } from 'express'

export interface ClientDeviceInfo {
  device?: string
  os?: string
  model?: string
  browser?: string
  lat?: number
  lng?: number
  address?: string
  locationSource?: string
}

function getClientIp(req: Request): string | null {
  const fwd = req.headers['x-forwarded-for']
  const raw = Array.isArray(fwd) ? fwd[0] : typeof fwd === 'string' ? fwd.split(',')[0] : req.ip || ''
  const ip = raw.trim().replace(/^::ffff:/, '')
  if (!ip || ip === '127.0.0.1' || ip === '::1' || ip.startsWith('192.168.') || ip.startsWith('10.')) {
    return null
  }
  return ip
}

async function lookupApproxIpLocation(ip: string): Promise<{ lat?: number; lng?: number; address?: string } | null> {
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 1500)
    const res = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, { signal: controller.signal })
    clearTimeout(timer)
    if (!res.ok) return null
    const data: any = await res.json()
    if (!data || data.success === false) return null
    const address = [data.city, data.region].filter(Boolean).join(', ')
    return {
      lat: typeof data.latitude === 'number' ? Math.round(data.latitude * 1e6) / 1e6 : undefined,
      lng: typeof data.longitude === 'number' ? Math.round(data.longitude * 1e6) / 1e6 : undefined,
      ...(address ? { address } : {}),
    }
  } catch {
    return null
  }
}

export async function buildLoginMetadata(
  req: Request,
  baseMethod: string,
  deviceInfo?: ClientDeviceInfo
): Promise<string> {
  const ua = String(req.headers['user-agent'] || '')
  const chMobile = String(req.headers['sec-ch-ua-mobile'] || '')
  const chPlatform = String(req.headers['sec-ch-ua-platform'] || '').replace(/"/g, '')
  const chModel = String(req.headers['sec-ch-ua-model'] || '').replace(/"/g, '')

  const isMobileUa =
    chMobile === '?1' ||
    /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua)

  let detectedOs = 'Other'
  if (/android/i.test(chPlatform) || /Android/i.test(ua)) detectedOs = 'Android'
  else if (/ios/i.test(chPlatform) || /iPhone|iPad|iPod/i.test(ua)) detectedOs = 'iOS'
  else if (/windows/i.test(chPlatform) || /Windows/i.test(ua)) detectedOs = 'Windows'
  else if (/mac/i.test(chPlatform) || /Macintosh|Mac OS X/i.test(ua)) detectedOs = 'Mac'
  else if (/linux/i.test(chPlatform) || /Linux/i.test(ua)) detectedOs = 'Linux'

  const device = deviceInfo?.device || (isMobileUa ? 'Mobile' : 'Laptop / PC')
  const os = deviceInfo?.os || detectedOs
  const model = deviceInfo?.model || (chModel ? chModel : undefined)

  const meta: Record<string, any> = {
    method: baseMethod,
    device,
    os,
    ...(model ? { model: String(model).slice(0, 60) } : {}),
    ...(deviceInfo?.browser ? { browser: String(deviceInfo.browser).slice(0, 40) } : {}),
  }

  if (typeof deviceInfo?.lat === 'number' && typeof deviceInfo?.lng === 'number') {
    meta.lat = deviceInfo.lat
    meta.lng = deviceInfo.lng
    meta.locationSource = deviceInfo.locationSource || 'GPS'
    if (deviceInfo.address) {
      meta.address = String(deviceInfo.address).slice(0, 140)
    }
  } else {
    // Fallback: approximate city from public IP if browser geolocation was denied/unavailable
    const ip = getClientIp(req)
    if (ip) {
      const ipLoc = await lookupApproxIpLocation(ip)
      if (ipLoc) {
        if (typeof ipLoc.lat === 'number') meta.lat = ipLoc.lat
        if (typeof ipLoc.lng === 'number') meta.lng = ipLoc.lng
        if (ipLoc.address) meta.address = ipLoc.address
        meta.locationSource = 'IP'
      }
    }
  }

  return JSON.stringify(meta)
}
