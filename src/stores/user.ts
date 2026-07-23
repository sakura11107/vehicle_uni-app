import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import * as authApi from '../api/auth'
import type { UserInfo } from '../types/user'

export const useUserStore = defineStore('user', () => {
  const token = ref<string>(uni.getStorageSync('token') || '')
  const userInfo = ref<UserInfo | null>(null)

  try {
    const saved = uni.getStorageSync('userInfo')
    if (saved) userInfo.value = JSON.parse(saved)
  } catch {}

  const isLoggedIn = computed(() => !!token.value)
  const currentUserId = computed(() => userInfo.value?.id ?? null)
  const isAdmin = computed(() => userInfo.value?.role === 2)
  const isManagerOrAdmin = computed(() => (userInfo.value?.role ?? 0) >= 1)

  function setToken(newToken: string) {
    token.value = newToken
    uni.setStorageSync('token', newToken)
  }

  function clearToken() {
    token.value = ''
    uni.removeStorageSync('token')
  }

  async function login(params: { username: string; password: string }) {
    const res = await authApi.login(params)
    setToken(res.data.token)
    userInfo.value = res.data.user
    uni.setStorageSync('userInfo', JSON.stringify(res.data.user))
    return res
  }

  async function register(params: { username: string; email: string; password: string }) {
    const res = await authApi.register(params)
    return res
  }

  function logout() {
    clearToken()
    userInfo.value = null
    uni.removeStorageSync('userInfo')
  }

  return {
    token,
    userInfo,
    isLoggedIn,
    currentUserId,
    isAdmin,
    isManagerOrAdmin,
    setToken,
    clearToken,
    login,
    register,
    logout,
  }
})
