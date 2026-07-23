// H5 开发环境默认走 vite 代理（/api）；小程序/APP 真机需在 .env 中
// 配置完整后端地址，如 VITE_API_BASE_URL=http://192.168.x.x:8080/api
const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'
const TIMEOUT = 10000

interface RequestConfig {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  data?: any
  header?: Record<string, string>
}

function getErrorMessage(code: string): string {
  const errorMessages: Record<string, string> = {
    UNAUTHORIZED: '登录已过期，请重新登录',
    FORBIDDEN: '没有权限执行此操作',
    VALIDATION_FAILED: '参数校验失败',
    INVALID_CREDENTIALS: '用户名或密码错误',
    USER_DISABLED: '账号已被禁用，请联系管理员',
    USERNAME_EXISTS: '用户名已存在',
    EMAIL_EXISTS: '邮箱已被使用',
    USER_NOT_FOUND: '用户不存在',
    VEHICLE_NOT_FOUND: '车辆不存在',
    VEHICLE_NOT_AVAILABLE: '车辆当前不可用',
    VEHICLE_RESERVATION_CONFLICT: '该车辆在所选时间段已被预约',
    RESERVATION_NOT_FOUND: '预约记录不存在',
    INVALID_STATUS_TRANSITION: '当前状态不允许此操作',
    INTERNAL_ERROR: '系统繁忙，请稍后重试',
    NETWORK_ERROR: '网络异常，请检查网络连接',
  }
  return errorMessages[code] || ''
}

function request<T = any>(config: RequestConfig): Promise<T> {
  return new Promise((resolve, reject) => {
    const token = uni.getStorageSync('token')
    const header: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(config.header || {}),
    }
    if (token) {
      header['Authorization'] = `Bearer ${token}`
    }

    uni.request({
      url: BASE_URL + config.url,
      method: config.method || 'GET',
      data: config.data,
      header,
      timeout: TIMEOUT,
      success: (res) => {
        const statusCode = res.statusCode
        const data = res.data as any

        if (statusCode >= 200 && statusCode < 300) {
          resolve(data)
        } else if (statusCode === 401 && data?.code === 'UNAUTHORIZED') {
          uni.removeStorageSync('token')
          uni.removeStorageSync('userInfo')
          // 清理内存中的消息缓存并断开推送连接，避免泄露给下一个登录账号。
          // 使用动态 import 隔断 request -> socket/store -> api -> request 的循环依赖。
          import('../stores/message').then(({ useMessageStore }) => {
            useMessageStore().reset()
          })
          import('./socket').then(({ disconnectMessageSocket }) => {
            disconnectMessageSocket()
          })
          uni.showToast({ title: '登录已过期，请重新登录', icon: 'none' })
          setTimeout(() => {
            uni.reLaunch({ url: '/pages/login/index' })
          }, 1500)
          reject(data)
        } else {
          const code = data?.code
          let message: string
          if (code && getErrorMessage(code)) {
            message = getErrorMessage(code)
          } else if (statusCode) {
            message = '系统繁忙，请稍后重试'
          } else {
            message = '网络异常，请检查网络连接'
          }
          uni.showToast({ title: message, icon: 'none' })
          reject(data)
        }
      },
      fail: (err) => {
        uni.showToast({ title: '网络异常，请检查网络连接', icon: 'none' })
        reject(err)
      },
    })
  })
}

const http = {
  get<T = any>(url: string, options?: { params?: Record<string, any> }): Promise<T> {
    let fullUrl = url
    if (options?.params) {
      const query = Object.entries(options.params)
        .filter(([, v]) => v !== undefined && v !== null && v !== '')
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
        .join('&')
      if (query) fullUrl += `?${query}`
    }
    return request<T>({ url: fullUrl, method: 'GET' })
  },
  post<T = any>(url: string, data?: any): Promise<T> {
    return request<T>({ url, method: 'POST', data })
  },
  put<T = any>(url: string, data?: any): Promise<T> {
    return request<T>({ url, method: 'PUT', data })
  },
  delete<T = any>(url: string): Promise<T> {
    return request<T>({ url, method: 'DELETE' })
  },
}

export default http
