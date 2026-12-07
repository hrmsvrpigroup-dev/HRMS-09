import axios from 'axios'

import { useAuthStore } from '../store/auth.store'

const isLiveDomain =
  typeof window !== 'undefined' && window.location.hostname.includes('hrmsvrpigroup.com')
const LIVE_API_URL = isLiveDomain ? '/api' : 'https://hrms-09-2.onrender.com/api'
const RESOLVED_API_URL = isLiveDomain ? '/api' : (import.meta.env.VITE_API_URL || LIVE_API_URL)

const api = axios.create({
  baseURL: RESOLVED_API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 45000,
})

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Track if a refresh is already in progress to avoid multiple simultaneous refresh calls
let isRefreshing = false
let failedQueue: Array<{ resolve: (token: string) => void; reject: (err: unknown) => void }> = []

// Circuit breaker to prevent retry storms when Cloudflare/Render returns 429 or drops preflights
// (browsers hide 429 status behind ERR_NETWORK when CORS headers are missing on the edge response).
let consecutiveNetworkErrors = 0
let retryCooldownUntil = 0

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error)
    } else {
      prom.resolve(token!)
    }
  })
  failedQueue = []
}

api.interceptors.response.use(
  (res) => {
    consecutiveNetworkErrors = 0
    retryCooldownUntil = 0
    return res
  },
  async (error) => {
    const originalRequest = error.config

    if (!originalRequest) {
      return Promise.reject(error)
    }

    // 1. Retry transient gateway errors (502/503/504) and isolated network drops,
    // but trip a short cooldown if multiple requests fail together (prevents 429/CORS floods).
    const isRateLimited = error.response?.status === 429
    if (isRateLimited) {
      retryCooldownUntil = Date.now() + 20000
      return Promise.reject(error)
    }

    const isNetworkOrGatewayError =
      !error.response ||
      error.code === 'ERR_NETWORK' ||
      [502, 503, 504].includes(error.response?.status)

    if (isNetworkOrGatewayError) {
      consecutiveNetworkErrors += 1
      if (consecutiveNetworkErrors >= 3) {
        retryCooldownUntil = Date.now() + 15000
      }

      // When error.response is missing (e.g. CORS-blocked 429 or dropped preflight),
      // cap at 1 retry and respect the global cooldown so we don't flood the edge proxy.
      const maxRetries = error.response ? 2 : 1
      const inCooldown = Date.now() < retryCooldownUntil

      if (!inCooldown && !originalRequest._skipRetry && (originalRequest._retryCount || 0) < maxRetries) {
        originalRequest._retryCount = (originalRequest._retryCount || 0) + 1
        const jitterMs = Math.floor(Math.random() * 800)
        const delayMs = originalRequest._retryCount * 3000 + jitterMs
        await new Promise((resolve) => setTimeout(resolve, delayMs))
        return api(originalRequest)
      }
    }

    // 2. Only attempt refresh on 401, and not on the refresh/login endpoints themselves
    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/refresh') &&
      !originalRequest.url?.includes('/auth/login')
    ) {
      const { refreshToken, setAuth, logout, user } = useAuthStore.getState()

      if (!refreshToken) {
        logout()
        window.location.href = '/login'
        return Promise.reject(error)
      }

      if (isRefreshing) {
        // Queue this request until the refresh completes
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`
            return api(originalRequest)
          })
          .catch((err) => Promise.reject(err))
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        const refreshUrl = `${import.meta.env.VITE_API_URL || LIVE_API_URL}/auth/refresh`
        let response
        try {
          response = await axios.post(refreshUrl, { refreshToken }, { timeout: 20000 })
        } catch (firstErr: any) {
          const st = firstErr?.response?.status
          const isTransient = !firstErr?.response || firstErr?.code === 'ERR_NETWORK' || [502, 503, 504].includes(st)
          if (!isTransient) throw firstErr
          await new Promise((resolve) => setTimeout(resolve, 2500))
          response = await axios.post(refreshUrl, { refreshToken }, { timeout: 20000 })
        }

        const { accessToken: newAccessToken, refreshToken: newRefreshToken } = response.data.data

        // Update store with new tokens (keep existing user object)
        if (user) {
          setAuth(user, newAccessToken, newRefreshToken)
        }

        processQueue(null, newAccessToken)
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
        return api(originalRequest)
      } catch (refreshError: any) {
        processQueue(refreshError, null)
        // Only force logout when the server explicitly rejects the refresh token (401/403/422).
        // Never log out employees on transient 502/503/504/429/network hiccups.
        const refreshStatus = refreshError?.response?.status
        if (refreshStatus === 401 || refreshStatus === 403 || refreshStatus === 422) {
          logout()
          window.location.href = '/login'
        }
        return Promise.reject(refreshError)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  }
)

export default api
