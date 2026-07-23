import http from '../utils/request'
import type { MessageResponse, ConversationResponse, MessageCreateRequest, PageResponse } from '../types/message'
import type { ApiResponse } from '../types/user'

export function getConversations(page = 1, size = 20) {
  return http.get<ApiResponse<PageResponse<ConversationResponse>>>('/messages/conversations', { params: { page, size } })
}

export function getUnreadCount() {
  return http.get<ApiResponse<number>>('/messages/unread-count')
}

export function getChatHistory(userId: number, page = 1, size = 10) {
  return http.get<ApiResponse<PageResponse<MessageResponse>>>(`/messages/${userId}`, { params: { page, size } })
}

export function sendMessage(data: MessageCreateRequest) {
  return http.post<ApiResponse<MessageResponse>>('/messages', data)
}

export function markAsRead(userId: number) {
  return http.put<ApiResponse<void>>(`/messages/${userId}/read`)
}

export function markAllAsRead() {
  return http.put<ApiResponse<void>>('/messages/read-all')
}
