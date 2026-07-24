<template>
  <view class="chat-container">
    <scroll-view
      scroll-y
      class="message-list"
      :scroll-into-view="scrollToMessage"
      @scrolltoupper="onLoadMoreHistory"
    >
      <view
        v-for="msg in chatMessages"
        :key="msg.id"
        :id="'msg-' + msg.id"
        :class="['message-item', { 'message-self': msg.senderId === currentUserId }]"
      >
        <view class="message-bubble">
          <text class="message-content">{{ msg.content }}</text>
          <text class="message-time">{{ formatTime(msg.createdTime) }}</text>
        </view>
      </view>
      <view v-if="chatMessages.length === 0" class="empty">
        <text>暂无消息</text>
      </view>
    </scroll-view>

    <view class="input-bar">
      <uni-easyinput
        v-model="messageText"
        placeholder="输入消息..."
        confirmType="send"
        @confirm="sendMessage"
        :styles="{ borderRadius: '18rpx' }"
      />
      <button class="send-btn" @click="sendMessage" :disabled="!messageText.trim()">发送</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onUnmounted, nextTick } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useMessageStore } from '../../stores/message'
import { useUserStore } from '../../stores/user'
import { storeToRefs } from 'pinia'

const messageStore = useMessageStore()
const userStore = useUserStore()
const { chatMessages } = storeToRefs(messageStore)
const currentUserId = computed(() => userStore.currentUserId)

const chatUserId = ref('')
const chatUserName = ref('')
const messageText = ref('')
const scrollToMessage = ref('')

onLoad((options: any) => {
  chatUserId.value = options.userId as string
  chatUserName.value = decodeURIComponent((options.userName as string) || '')
  messageStore.openChat(chatUserId.value).then(async () => {
    await nextTick()
    scrollToBottom()
  })

  // Set navigation bar title
  uni.setNavigationBarTitle({ title: chatUserName.value })
})

onUnmounted(() => {
  messageStore.closeChat()
})

async function sendMessage() {
  if (!messageText.value.trim()) return
  try {
    await messageStore.send(chatUserId.value, messageText.value.trim())
    messageText.value = ''
    await nextTick()
    scrollToBottom()
  } catch (error) {
    console.error('Failed to send message:', error)
  }
}

async function onLoadMoreHistory() {
  if (messageStore.chatLoading) return
  try {
    await messageStore.loadMoreHistory(chatUserId.value)
  } catch (error) {
    console.error('Failed to load more history:', error)
  }
}

function scrollToBottom() {
  if (chatMessages.value.length > 0) {
    scrollToMessage.value = 'msg-' + chatMessages.value[chatMessages.value.length - 1].id
  }
}

function formatTime(time: string) {
  if (!time) return ''
  const date = new Date(time)
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}
</script>

<style scoped>
.chat-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #f5f5f5;
}
.message-list {
  flex: 1;
  padding: 12rpx;
}
.message-item {
  display: flex;
  margin-bottom: 12rpx;
}
.message-self {
  justify-content: flex-end;
}
.message-bubble {
  max-width: 70%;
  background: #ffffff;
  border-radius: 12rpx;
  padding: 10rpx 14rpx;
  box-shadow: 0 1rpx 4rpx rgba(0, 0, 0, 0.05);
}
.message-self .message-bubble {
  background: #4A90D9;
}
.message-content {
  font-size: 14rpx;
  color: #333333;
  word-break: break-all;
}
.message-self .message-content {
  color: #ffffff;
}
.message-time {
  font-size: 11rpx;
  color: #999999;
  margin-top: 4rpx;
  text-align: right;
}
.message-self .message-time {
  color: rgba(255, 255, 255, 0.7);
}
.empty {
  text-align: center;
  padding: 40rpx;
  color: #999999;
}
.input-bar {
  display: flex;
  align-items: center;
  padding: 8rpx 12rpx;
  background: #ffffff;
  border-top: 1rpx solid #e5e5e5;
}
.send-btn {
  margin-left: 8rpx;
  height: 36rpx;
  border-radius: 18rpx;
  font-size: 14rpx;
  background: #4A90D9;
  color: #ffffff;
  border: none;
  padding: 0 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
