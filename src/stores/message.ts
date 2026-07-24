import { defineStore } from 'pinia'
import { ref } from 'vue'
import * as messageApi from '../api/message'
import type { ConversationResponse, MessageResponse } from '../types/message'
import { useUserStore } from './user'

export const useMessageStore = defineStore('message', () => {
  const userStore = useUserStore()
  const conversations = ref<ConversationResponse[]>([])
  const unreadCount = ref(0)
  const currentChatUserId = ref<string | null>(null)
  const chatMessages = ref<MessageResponse[]>([])
  const chatTotal = ref(0)
  const chatPage = ref(1)
  const chatLoading = ref(false)

  function addMessage(msg: MessageResponse) {
    unreadCount.value++
    const conv = conversations.value.find((c) => c.userId === msg.senderId)
    if (conv) {
      conv.lastMessage = msg.content
      conv.lastMessageTime = msg.createdTime
      conv.unreadCount++
    } else {
      conversations.value.unshift({
        userId: msg.senderId,
        userName: msg.senderName,
        lastMessage: msg.content,
        lastMessageTime: msg.createdTime,
        unreadCount: 1,
      })
    }
    if (currentChatUserId.value === msg.senderId) {
      chatMessages.value.push(msg)
    }
  }

  async function fetchConversations() {
    const res = await messageApi.getConversations()
    const serverConvs = res.data.records
    const merged = [...conversations.value]
    for (const serverConv of serverConvs) {
      const index = merged.findIndex((local) => local.userId === serverConv.userId)
      if (index >= 0) {
        merged[index] = serverConv
      } else {
        merged.push(serverConv)
      }
    }
    conversations.value = merged
  }

  async function fetchUnreadCount() {
    const res = await messageApi.getUnreadCount()
    unreadCount.value = res.data
  }

  async function fetchChatHistory(userId: string, append = false) {
    if (!append) {
      chatPage.value = 1
      chatMessages.value = []
    }
    chatLoading.value = true
    try {
      const res = await messageApi.getChatHistory(userId, chatPage.value)
      const records = [...res.data.records].reverse()
      if (append) {
        chatMessages.value = [...records, ...chatMessages.value]
      } else {
        chatMessages.value = records
      }
      chatTotal.value = res.data.total
    } catch (error) {
      if (!append) {
        chatMessages.value = []
      }
      throw error
    } finally {
      chatLoading.value = false
    }
  }

  async function loadMoreHistory(userId: string) {
    if (chatMessages.value.length >= chatTotal.value) return
    chatPage.value++
    await fetchChatHistory(userId, true)
  }

  async function send(userId: string, content: string) {
    // 发消息后端只投 MQ，响应为 null，不再依赖返回的消息体
    await messageApi.sendMessage({ receiverId: userId, content })
    // 乐观更新：自己发出的消息直接加到列表
    const now = new Date().toISOString()
    const msg: MessageResponse = {
      id: `temp-${Date.now()}`, // 临时 ID，后续 WS 刷新会覆盖
      senderId: userStore.currentUserId!,
      receiverId: userId,
      content,
      isRead: false,
      createdTime: now,
      senderName: userStore.userInfo?.username || '',
      receiverName: '',
    }
    chatMessages.value.push(msg)
    const conv = conversations.value.find((c) => c.userId === userId)
    if (conv) {
      conv.lastMessage = content
      conv.lastMessageTime = now
    } else {
      conversations.value.unshift({
        userId,
        userName: '',
        lastMessage: content,
        lastMessageTime: now,
        unreadCount: 0,
      })
    }
  }

  async function markAsRead(userId: string) {
    const conv = conversations.value.find((c) => c.userId === userId)
    const countToDecrement = conv ? conv.unreadCount : 0
    await messageApi.markAsRead(userId)
    if (conv) {
      unreadCount.value -= countToDecrement
      conv.unreadCount = 0
    }
  }

  async function markAllAsRead() {
    await messageApi.markAllAsRead()
    unreadCount.value = 0
    conversations.value.forEach((c) => (c.unreadCount = 0))
  }

  async function openChat(userId: string) {
    currentChatUserId.value = userId
    try {
      await fetchChatHistory(userId)
      await markAsRead(userId)
    } catch (error) {
      console.error('Failed to open chat:', error)
    }
  }

  function closeChat() {
    currentChatUserId.value = null
    chatMessages.value = []
  }

  function reset() {
    conversations.value = []
    unreadCount.value = 0
    currentChatUserId.value = null
    chatMessages.value = []
    chatTotal.value = 0
    chatPage.value = 1
    chatLoading.value = false
  }

  return {
    conversations,
    unreadCount,
    currentChatUserId,
    chatMessages,
    chatTotal,
    chatLoading,
    addMessage,
    fetchConversations,
    fetchUnreadCount,
    fetchChatHistory,
    loadMoreHistory,
    send,
    markAsRead,
    markAllAsRead,
    openChat,
    closeChat,
    reset,
  }
})
