import { defineStore } from 'pinia'
import { ref } from 'vue'
import * as messageApi from '../api/message'
import type { ConversationResponse, MessageResponse } from '../types/message'

export const useMessageStore = defineStore('message', () => {
  const conversations = ref<ConversationResponse[]>([])
  const unreadCount = ref(0)
  const currentChatUserId = ref<number | null>(null)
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

  async function fetchChatHistory(userId: number, append = false) {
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

  async function loadMoreHistory(userId: number) {
    if (chatMessages.value.length >= chatTotal.value) return
    chatPage.value++
    await fetchChatHistory(userId, true)
  }

  async function send(userId: number, content: string) {
    const res = await messageApi.sendMessage({ receiverId: userId, content })
    const msg = res.data
    chatMessages.value.push(msg)
    const conv = conversations.value.find((c) => c.userId === userId)
    if (conv) {
      conv.lastMessage = msg.content
      conv.lastMessageTime = msg.createdTime
    } else {
      conversations.value.unshift({
        userId,
        userName: msg.receiverName,
        lastMessage: msg.content,
        lastMessageTime: msg.createdTime,
        unreadCount: 0,
      })
    }
  }

  async function markAsRead(userId: number) {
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

  async function openChat(userId: number) {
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

  /**
   * 清空全部消息状态。退出登录或登录态失效时调用，
   * 防止会话缓存泄露给下一个登录账号。
   */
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
