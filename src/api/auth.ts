import http from '../utils/request'
import type { ApiResponse } from '../types/user'

export function login(params: { username: string; password: string }) {
  return http.post<ApiResponse<{ token: string; user: any }>>('/auth/login', params)
}

export function register(params: { username: string; email: string; password: string }) {
  return http.post<ApiResponse<void>>('/auth/register', params)
}
