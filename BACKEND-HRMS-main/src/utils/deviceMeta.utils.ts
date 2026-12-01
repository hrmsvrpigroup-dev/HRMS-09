import { Request } from 'express'

export interface ClientDeviceInfo {
  device?: string
  os?: string
  lat?: number
  lng?: number
  address?: string
}

export function buildLoginMetadata(
  req: Request,
  baseMethod: string,
  deviceInfo?: ClientDeviceInfo
): string {
  const ua = String(req.headers['user-agent'] || '')
  const isMobileUa = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua)

  let detectedOs = 'Other'
  if (/Android/i.test(ua)) detectedOs = 'Android'
  else if (/iPhone|iPad|iPod/i.test(ua)) detectedOs = 'iOS'
  else if (/Windows/i.test(ua)) detectedOs = 'Windows'
  else if (/Macintosh|Mac OS X/i.test(ua)) detectedOs = 'Mac'
  else if (/Linux/i.test(ua)) detectedOs = 'Linux'

  const device = deviceInfo?.device || (isMobileUa ? 'Mobile' : 'Laptop / PC')
  const os = deviceInfo?.os || detectedOs

  const meta: Record<string, any> = {
    method: baseMethod,
    device,
    os,
  }

  if (typeof deviceInfo?.lat === 'number' && typeof deviceInfo?.lng === 'number') {
    meta.lat = deviceInfo.lat
    meta.lng = deviceInfo.lng
  }
  if (deviceInfo?.address) {
    meta.address = String(deviceInfo.address).slice(0, 140)
  }

  return JSON.stringify(meta)
}

