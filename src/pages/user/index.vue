<template>
  <view class="user-container">
    <view class="user-header">
      <view class="avatar">
        <text class="avatar-text">{{ userInfo?.username?.charAt(0) || 'U' }}</text>
      </view>
      <view class="user-info">
        <text class="username">{{ userInfo?.username || '未登录' }}</text>
        <text class="email">{{ userInfo?.email || '' }}</text>
      </view>
    </view>

    <view class="menu-section">
      <uni-list>
        <uni-list-item
          title="我的预约"
          showArrow
          clickable
          @click="goToMyReservations"
        >
          <template v-slot:header>
            <uni-icons type="calendar" size="20" style="margin-right: 12rpx;" />
          </template>
        </uni-list-item>
        <uni-list-item
          title="消息中心"
          showArrow
          clickable
          @click="goToMessages"
        >
          <template v-slot:header>
            <uni-icons type="chat" size="20" style="margin-right: 12rpx;" />
          </template>
          <template v-slot:footer>
            <uni-badge
              v-if="unreadCount > 0"
              :text="unreadCount > 99 ? '99+' : String(unreadCount)"
              type="error"
              size="small"
            />
          </template>
        </uni-list-item>
      </uni-list>
    </view>

    <button class="logout-btn" @click="handleLogout">退出登录</button>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useUserStore } from '../../stores/user'
import { useMessageStore } from '../../stores/message'
import { disconnectMessageSocket } from '../../utils/socket'
import { storeToRefs } from 'pinia'

const userStore = useUserStore()
const messageStore = useMessageStore()
const { userInfo } = storeToRefs(userStore)
const { unreadCount } = storeToRefs(messageStore)

onShow(async () => {
  if (userStore.isLoggedIn) {
    await messageStore.fetchUnreadCount()
  }
})

function goToMyReservations() {
  uni.switchTab({ url: '/pages/reservation/list' })
}

function goToMessages() {
  uni.switchTab({ url: '/pages/message/list' })
}

function handleLogout() {
  uni.showModal({
    title: '确认退出',
    content: '确定要退出登录吗？',
    success: (res) => {
      if (res.confirm) {
        disconnectMessageSocket()
        messageStore.reset()
        userStore.logout()
        uni.reLaunch({ url: '/pages/login/index' })
      }
    },
  })
}
</script>

<style scoped>
.user-container {
  min-height: 100vh;
  background: #f5f5f5;
  padding-bottom: 100rpx;
}
.user-header {
  background: linear-gradient(135deg, #4A90D9 0%, #357ABD 100%);
  padding: 30rpx 20rpx;
  display: flex;
  align-items: center;
}
.avatar {
  width: 60rpx;
  height: 60rpx;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 16rpx;
}
.avatar-text {
  font-size: 28rpx;
  color: #ffffff;
  font-weight: bold;
}
.user-info {
  color: #ffffff;
}
.username {
  font-size: 18rpx;
  font-weight: bold;
  display: block;
  margin-bottom: 4rpx;
}
.email {
  font-size: 13rpx;
  opacity: 0.8;
  display: block;
}
.menu-section {
  margin: 16rpx;
  border-radius: 12rpx;
  overflow: hidden;
}
.logout-btn {
  margin: 20rpx 16rpx;
  height: 44rpx;
  border-radius: 22rpx;
  font-size: 16rpx;
  background: #ffffff;
  color: #ff4d4f;
  border: 1rpx solid #ff4d4f;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
