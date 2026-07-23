<template>
  <view class="login-container">
    <view class="status-bar"></view>
    <view class="logo-section">
      <text class="logo">🚗</text>
      <text class="title">车辆预约系统</text>
    </view>
    <view class="form-section">
      <uni-forms ref="loginForm" :modelValue="{ username, password }">
        <uni-forms-item label="账号" name="username">
          <uni-easyinput v-model="username" placeholder="请输入账号" />
        </uni-forms-item>
        <uni-forms-item label="密码" name="password">
          <uni-easyinput v-model="password" type="password" placeholder="请输入密码" />
        </uni-forms-item>
      </uni-forms>
      <button class="login-btn" @click="handleLogin" :loading="loading">登录</button>
      <view class="register-link">
        <text class="link-text">还没有账号？</text>
        <text class="link" @click="goToRegister">立即注册</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useUserStore } from '../../stores/user'
import { connectMessageSocket } from '../../utils/socket'

const userStore = useUserStore()

const username = ref('')
const password = ref('')
const loading = ref(false)

async function handleLogin() {
  if (!username.value || !password.value) {
    uni.showToast({ title: '请输入账号和密码', icon: 'none' })
    return
  }
  loading.value = true
  try {
    await userStore.login({ username: username.value, password: password.value })
    connectMessageSocket()
    uni.showToast({ title: '登录成功', icon: 'success' })
    setTimeout(() => {
      uni.switchTab({ url: '/pages/home/index' })
    }, 1000)
  } catch (error) {
    console.error('Login failed:', error)
  } finally {
    loading.value = false
  }
}

function goToRegister() {
  uni.navigateTo({ url: '/pages/register/index' })
}
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #4A90D9 0%, #357ABD 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20rpx;
}
.status-bar {
  height: var(--status-bar-height);
}
.logo-section {
  text-align: center;
  margin-top: 60rpx;
  margin-bottom: 40rpx;
}
.logo {
  font-size: 64rpx;
  display: block;
  margin-bottom: 16rpx;
}
.title {
  color: #ffffff;
  font-size: 24rpx;
  font-weight: bold;
}
.form-section {
  width: 100%;
  max-width: 400rpx;
  background: #ffffff;
  border-radius: 12rpx;
  padding: 24rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.1);
}
.login-btn {
  margin-top: 24rpx;
  height: 44rpx;
  border-radius: 22rpx;
  font-size: 16rpx;
  background: #4A90D9;
  color: #ffffff;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
}
.register-link {
  text-align: center;
  margin-top: 16rpx;
}
.link-text {
  font-size: 14rpx;
  color: #666666;
}
.link {
  font-size: 14rpx;
  color: #4A90D9;
  margin-left: 4rpx;
}
</style>
