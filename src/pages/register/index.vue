<template>
  <view class="register-container">
    <view class="status-bar"></view>
    <view class="form-section">
      <text class="title">用户注册</text>
      <uni-forms ref="registerForm" :modelValue="{ username, email, password, confirmPassword }">
        <uni-forms-item label="账号" name="username">
          <uni-easyinput v-model="username" placeholder="请输入账号" />
        </uni-forms-item>
        <uni-forms-item label="邮箱" name="email">
          <uni-easyinput v-model="email" placeholder="请输入邮箱" />
        </uni-forms-item>
        <uni-forms-item label="密码" name="password">
          <uni-easyinput v-model="password" type="password" placeholder="请输入密码" />
        </uni-forms-item>
        <uni-forms-item label="确认密码" name="confirmPassword">
          <uni-easyinput v-model="confirmPassword" type="password" placeholder="请再次输入密码" />
        </uni-forms-item>
      </uni-forms>
      <button class="register-btn" @click="handleRegister" :loading="loading">注册</button>
      <view class="login-link">
        <text class="link-text">已有账号？</text>
        <text class="link" @click="goToLogin">立即登录</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useUserStore } from '../../stores/user'

const userStore = useUserStore()

const username = ref('')
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const loading = ref(false)

async function handleRegister() {
  if (!username.value || !email.value || !password.value || !confirmPassword.value) {
    uni.showToast({ title: '请填写完整信息', icon: 'none' })
    return
  }
  if (password.value !== confirmPassword.value) {
    uni.showToast({ title: '两次输入的密码不一致', icon: 'none' })
    return
  }
  if (password.value.length < 6) {
    uni.showToast({ title: '密码长度不能少于6位', icon: 'none' })
    return
  }
  loading.value = true
  try {
    await userStore.register({
      username: username.value,
      email: email.value,
      password: password.value,
    })
    uni.showToast({ title: '注册成功', icon: 'success' })
    setTimeout(() => {
      uni.navigateBack()
    }, 1000)
  } catch (error) {
    console.error('Register failed:', error)
  } finally {
    loading.value = false
  }
}

function goToLogin() {
  uni.navigateBack()
}
</script>

<style scoped>
.register-container {
  min-height: 100vh;
  background: #f5f5f5;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20rpx;
}
.status-bar {
  height: var(--status-bar-height);
}
.form-section {
  width: 100%;
  max-width: 400rpx;
  background: #ffffff;
  border-radius: 12rpx;
  padding: 24rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.1);
  margin-top: 40rpx;
}
.title {
  text-align: center;
  font-size: 20rpx;
  font-weight: bold;
  color: #333333;
  margin-bottom: 24rpx;
  display: block;
}
.register-btn {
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
.login-link {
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
