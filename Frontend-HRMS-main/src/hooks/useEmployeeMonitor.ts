import { useEffect, useRef, useState } from 'react'
import { attendanceApi } from '../api/attendance.api'
import api from '../api/axios'
import { useAuthStore } from '../store/auth.store'

export function useEmployeeMonitor() {
  const user = useAuthStore((state) => state.user)
  const [isMonitoring, setIsMonitoring] = useState(false)
  const [monitorError, setMonitorError] = useState<string | null>(null)
  
  const mediaStreamRef = useRef<MediaStream | null>(null)
  const mouseMovesRef = useRef<number>(0)
  const idleSecondsRef = useRef<number>(0)
  const intervalRef = useRef<any>(null)
  const clockStatusRef = useRef<any>(null)
  const isRequestingRef = useRef<boolean>(false)
  const cleanupListenersRef = useRef<(() => void) | null>(null)
  const usingSystemDetectorRef = useRef<boolean>(false)
  const systemDetectorRef = useRef<any>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  // Start monitoring: Track activity/idle metrics without capturing or uploading screenshots
  const startMonitoring = async () => {
    if (isMonitoring || isRequestingRef.current) return
    isRequestingRef.current = true

    try {
      setMonitorError(null)
      isRequestingRef.current = false
      setIsMonitoring(true)

      // Reset activity references
      mouseMovesRef.current = 0
      idleSecondsRef.current = 0

      // Activity events tracker (tracks mouse, keyboard, clicks etc.)
      const activityEvents = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'click']
      const trackActivity = () => {
        mouseMovesRef.current += 1
        idleSecondsRef.current = 0
      }
      activityEvents.forEach(e => window.addEventListener(e, trackActivity, { passive: true }))
      cleanupListenersRef.current = () => {
        activityEvents.forEach(e => window.removeEventListener(e, trackActivity))
      }

      usingSystemDetectorRef.current = false
      systemDetectorRef.current = null
      abortControllerRef.current = new AbortController()

      const setupIdleDetector = async () => {
        if ('IdleDetector' in window) {
          try {
            const status = await navigator.permissions.query({ name: 'idle-detection' as any })
            if (status.state === 'granted') {
              const detector = new (window as any).IdleDetector()
              detector.addEventListener('change', () => {
                if (detector.userState === 'active') {
                  idleSecondsRef.current = 0
                }
              })
              await detector.start({
                threshold: 60000,
                signal: abortControllerRef.current!.signal,
              })
              systemDetectorRef.current = detector
              usingSystemDetectorRef.current = true
            }
          } catch {
            // Ignore optional IdleDetector errors
          }
        }
      }

      await setupIdleDetector()

      // Track idle counter every 30 seconds without capturing screenshots
      const CAPTURE_INTERVAL = 30
      const monitoringInterval = setInterval(() => {
        if (usingSystemDetectorRef.current && systemDetectorRef.current && systemDetectorRef.current.userState === 'active') {
          idleSecondsRef.current = 0
        }
        if (!usingSystemDetectorRef.current && (document.visibilityState === 'hidden' || !document.hasFocus())) {
          idleSecondsRef.current = 0
        }
        idleSecondsRef.current += CAPTURE_INTERVAL
        mouseMovesRef.current = 0
      }, CAPTURE_INTERVAL * 1000)

      intervalRef.current = monitoringInterval
    } catch (err: any) {
      isRequestingRef.current = false
      console.error('Failed to start activity monitoring:', err)
      setIsMonitoring(false)
    }
  }

  // Stop screen stream and trackers
  const stopMonitoring = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop())
      mediaStreamRef.current = null
    }
    if (cleanupListenersRef.current) {
      cleanupListenersRef.current()
      cleanupListenersRef.current = null
    }
    if (abortControllerRef.current) {
      try {
        abortControllerRef.current.abort()
      } catch (e) {}
      abortControllerRef.current = null
    }
    usingSystemDetectorRef.current = false
    systemDetectorRef.current = null
    setIsMonitoring(false)
  }

  // Utility to grab screenshot from video stream
  const captureFrame = (stream: MediaStream): Promise<string> => {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video')
      video.srcObject = stream
      video.muted = true
      video.playsInline = true
      
      video.onloadedmetadata = () => {
        video.play()
        
        // Grab screenshot after video playing begins
        setTimeout(() => {
          try {
            const canvas = document.createElement('canvas')
            canvas.width = video.videoWidth || 1280
            canvas.height = video.videoHeight || 720
            
            const ctx = canvas.getContext('2d')
            if (ctx) {
              // Paint the frame to context
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
              
              // Downscale quality to prevent huge payloads
              const base64 = canvas.toDataURL('image/jpeg', 0.5)
              resolve(base64)
            } else {
              reject(new Error('Canvas context could not be created'))
            }
            
            // Clean up resources
            video.srcObject = null
            video.remove()
          } catch (e) {
            reject(e)
          }
        }, 300)
      }

      video.onerror = (e) => reject(e)
    })
  }

  // Check clock-in status to trigger screen share flow
  useEffect(() => {
    if (user?.role !== 'EMPLOYEE') return

    const checkShiftStatus = async () => {
      try {
        const res = await attendanceApi.getTodayStatus()
        const status = res.data.data
        const clockedIn = !!status?.clockIn
        const clockedOut = !!status?.clockOut

        if (clockedIn && !clockedOut) {
          if (!mediaStreamRef.current && !isRequestingRef.current) {
            await startMonitoring()
          }
        } else {
          if (mediaStreamRef.current) {
            stopMonitoring()
          }
        }
      } catch (err) {
        console.error('Error auto-syncing monitor shift:', err)
      }
    }

    // Initial check
    checkShiftStatus()

    // Sync state check periodically
    clockStatusRef.current = setInterval(checkShiftStatus, 15000)

    return () => {
      if (clockStatusRef.current) clearInterval(clockStatusRef.current)
      stopMonitoring()
    }
  }, [user])

  // Prevent closing tab while screen monitoring is running
  useEffect(() => {
    if (!isMonitoring) return

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = 'Workforce monitoring is active. Please clock out before closing this tab.'
      return e.returnValue
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
    }
  }, [isMonitoring])

  return { isMonitoring, monitorError, startMonitoring, stopMonitoring }
}
