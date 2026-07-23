<template>
  <view class="message-list-container">
    <scroll-view scroll-y class="scroll-container">
      <uni-list>
        <uni-list-item
          v-for="conv in conversations"
          :key="conv.userId"
          :title="conv.userName"
          :note="conv.lastMessage || '暂无消息'"
          :rightText="formatTime(conv.lastMessageTime)"
          clickable
          @click="goToChat(conv.userId, conv.userName)"
        >
          <template v-slot:footer>
            <uni-badge
              v-if="conv.unreadCount > 0"
              :text="conv.unreadCount > 99 ? '99+' : String(conv.unreadCount)"
              type="error"
              size="small"
            />
          </template>
        </uni-list-item>
      </uni-list>

      <view v-if="conversations.length === 0" class="empty">
        <text>暂无会话</text>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app'
import { useMessageStore } from '../../stores/message'
import { storeToRefs } from 'pinia'

const messageStore = useMessageStore()
const { conversations } = storeToRefs(messageStore)

onShow(async () => {
  await loadConversations()
  await messageStore.fetchUnreadCount()
})

async function loadConversations() {
  try {
    await messageStore.fetchConversations()
  } catch (error) {
    console.error('Failed to load conversations:', error)
  }
}

function formatTime(time: string) {
  if (!time) return ''
  const date = new Date(time)
  const now = new Date()
  const diff = now.getTime() - date.getTime()

  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  if (date.toDateString() === now.toDateString()) {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  }
  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  if (date.toDateString() === yesterday.toDateString()) {
    return '昨天'
  }
  return `${date.getMonth() + 1}/${date.getDate()}`
}

function goToChat(userId: number, userName: string) {
  uni.navigateTo({ url: `/pages/message/chat?userId=${userId}&userName=${encodeURIComponent(userName)}` })
}
</script>

<style scoped>
.message-list-container {
  min-height: 100vh;
  background: #f5f5f5;
  padding-bottom: 100rpx;
}
.scroll-container {
  height: calc(100vh - 100rpx);
}
.empty {
  text-align: center;
  padding: 40rpx;
  color: #999999;
}
</style>
