import useAuthStore from "@/stores/useAuthStore"
import { acceptLanguageHeader, getApiLocale } from "@/libs/getApiLocale"
import axios, {
    AxiosError,
    HttpStatusCode,
    type AxiosResponse,
    type CreateAxiosDefaults,
    type InternalAxiosRequestConfig,
} from "axios"
import queryString from "query-string"

const getBaseUrl = (): string => {
    if (import.meta.env.VITE_API_URL) return import.meta.env.VITE_API_URL
    if (typeof window !== "undefined") return window.location.origin
    return ""
}

const onRequest = (config: InternalAxiosRequestConfig): InternalAxiosRequestConfig => {
    const accessToken = useAuthStore.getState().accessToken
    const refreshToken = useAuthStore.getState().refreshToken

    if (refreshToken) config.headers["X-Refresh-Token"] = refreshToken
    if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`

    const locale = getApiLocale()
    config.headers["Accept-Language"] = acceptLanguageHeader(locale)

    if (config.method?.toLowerCase() === "get") {
      const params =
        config.params && typeof config.params === "object"
          ? { ...(config.params as Record<string, unknown>) }
          : {}
      if (params.lang === undefined) {
        params.lang = locale
      }
      config.params = params
    }

    return config
}

const onRequestError = (error: AxiosError): Promise<AxiosError> => {
    return Promise.reject(error)
}

const onResponse = (response: AxiosResponse): AxiosResponse => {
    return response
}

const PUBLIC_AUTH_PATHS = [
    "/api/v1/auth/sign-in",
    "/api/v1/auth/sign-up",
    "/api/v1/auth/refresh-token",
    "/api/v1/auth/request-password-reset",
    "/api/v1/auth/reset-password",
    "/api/v1/auth/activate-account",
    "/api/v1/auth/activation/resend",
    "/api/v1/auth/oauth/",
    // The organization application form has no login at all: a 401 there means the tracking
    // link expired, not that a session needs refreshing. Bouncing an anonymous
    // visitor to /sign-in would throw away everything they typed.
    "/api/v1/organization-applications",
    // Invitation links are opened from an email, often by someone not signed in.
    "/api/v1/organization-invitations",
    // Area names for the application form.
    "/api/v1/areas",
]

const isPublicAuthRequest = (url?: string): boolean =>
    !!url && PUBLIC_AUTH_PATHS.some((path) => url.includes(path))

const onResponseError = async (error: any): Promise<any> => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean }
    if (error.response?.status === 401 && !originalRequest._retry && !isPublicAuthRequest(originalRequest.url)) {
        originalRequest._retry = true
        
        const refreshTokenVal = useAuthStore.getState().refreshToken
        
        if (refreshTokenVal) {
            try {
                // Call refresh token API directly with raw axios to avoid interceptor loop
                const response = await axios.post(
                    `${getBaseUrl()}/api/v1/auth/refresh-token`,
                    { refreshToken: refreshTokenVal }
                )
                
                if (response.data?.data) {
                    const { access_token: newAccessToken, refresh_token: newRefreshToken } = response.data.data
                    
                    // Update store
                    useAuthStore.getState().setAccessToken(newAccessToken)
                    useAuthStore.getState().setRefreshToken(newRefreshToken || refreshTokenVal)
                    
                    // Update cookie
                    if (typeof document !== "undefined") {
                        document.cookie = `refresh_token=${newRefreshToken || refreshTokenVal}; path=/; Max-Age=2592000; Secure; SameSite=Lax`
                    }
                    
                    // Update current request and retry
                    originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
                    
                    return axiosClient(originalRequest)
                }
            } catch (refreshError) {
                // If refresh fails, log out
                useAuthStore.getState().setLogoutSuccess()
                if (typeof document !== "undefined") {
                    document.cookie = "refresh_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT"
                }
                if (typeof window !== "undefined") {
                    const redirect = encodeURIComponent(window.location.pathname + window.location.search)
                    window.location.href = `/sign-in?redirect=${redirect}`
                }
                return Promise.reject(refreshError)
            }
        } else {
            useAuthStore.getState().setLogoutSuccess()
            if (typeof window !== "undefined") {
                const redirect = encodeURIComponent(window.location.pathname + window.location.search)
                window.location.href = `/sign-in?redirect=${redirect}`
            }
        }
    }

    return Promise.reject(
        typeof error.response?.data === "object" &&
            error.response.status !== HttpStatusCode.NotFound
            ? { ...error.response.data, status: error.response.status }
            : error
    )
}

const config: CreateAxiosDefaults = {
    baseURL: getBaseUrl(),
    timeout: 120000,
    headers: {
        "Content-Type": "application/json",
    },
    paramsSerializer: (params) => queryString.stringify(params, { arrayFormat: "comma" }),
}
const axiosClient = axios.create(config)
axiosClient.interceptors.request.use(onRequest, onRequestError)
axiosClient.interceptors.response.use(onResponse, onResponseError)

export default axiosClient
