import { Client } from '@stomp/stompjs'
import type { IMessage } from '@stomp/stompjs'
import { useMessageStore } from '../stores/message'
import type { MessageResponse } from '../types/message'

/**
 * 站内消息实时推送客户端（STOMP over WebSocket，全平台）。
 *
 * - H5：直接用原生 WebSocket（uni.connectSocket 在 H5 只返回 ok 字符串）
 * - 小程序/APP：用 uni.connectSocket 拿到 SocketTask 后适配
 */

const RECONNECT_DELAY = 5000

let client: Client | null = null

function resolveWsUrl(): string {
  const envUrl = import.meta.env.VITE_WS_URL
  if (envUrl) return envUrl
  // #ifdef H5
  const protocol = location.protocol === 'https:' ? 'wss' : 'ws'
  return `${protocol}://${location.host}/ws/websocket`
  // #endif
  // #ifndef H5
  return ''
  // #endif
}

/** 将 SocketTask 适配成 WebSocket 形态（小程序/APP 专用） */
class UniStompSocket {
  url: string
  onopen: (() => void) | null = null
  onmessage: ((ev: { data?: string | ArrayBuffer }) => void) | null = null
  onclose: (() => void) | null = null
  onerror: ((ev: any) => void) | null = null
  readyState = 0
  private socketTask: any = null

  constructor(url: string) { this.url = url }

  async init(): Promise<this> {
    const raw = uni.connectSocket({ url: this.url })
    const task: any = typeof raw?.then === 'function' ? await raw : raw
    this.socketTask = task
    if (typeof task.onOpen === 'function') {
      task.onOpen(() => { this.readyState = 1; this.onopen?.() })
      task.onMessage((res: any) => { this.onmessage?.({ data: res.data }) })
      task.onClose(() => { this.readyState = 3; this.onclose?.() })
      task.onError((err: any) => { this.onerror?.(err) })
    }
    return this
  }

  send(data: string) { this.socketTask?.send?.({ data }) }
  close() { const s = this.socketTask; this.socketTask = null; this.readyState = 3; s?.close?.({}) }
}

/**
 * 根据平台选择 WebSocket 工厂：
 *  H5 有原生 WebSocket → 直接 new WebSocket(url)
 *  小程序/APP          → UniStompSocket 适配 uni.connectSocket
 */
function createWebSocket(url: string): WebSocket {
  // #ifdef H5
  return new WebSocket(url)
  // #endif
  // #ifndef H5
  return new UniStompSocket(url).init() as unknown as WebSocket
  // #endif
}

/**
 * 建立消息推送连接。重复调用安全（已连接时直接返回）。
 */
export function connectMessageSocket() {
  if (client?.active) return
  const token = uni.getStorageSync('token')
  if (!token) return

  const url = resolveWsUrl()
  if (!url) return

  client = new Client({
    webSocketFactory: () => createWebSocket(url),
    connectHeaders: { Authorization: `Bearer ${token}` },
    reconnectDelay: RECONNECT_DELAY,
    beforeConnect: () => {
      const latest = uni.getStorageSync('token')
      if (client) {
        client.connectHeaders = latest ? { Authorization: `Bearer ${latest}` } : {}
      }
    },
    onConnect: () => {
      const messageStore = useMessageStore()
      client?.subscribe('/user/queue/messages', (frame: IMessage) => {
        try {
          const msg = JSON.parse(frame.body) as MessageResponse
          messageStore.addMessage(msg)
        } catch (error) {
          console.error('[socket] 消息解析失败:', error)
        }
      })
    },
    onStompError: (frame) => {
      console.error('[socket] STOMP 错误:', frame.headers['message'])
    },
    onWebSocketError: (event) => {
      console.error('[socket] WebSocket 错误:', event)
    },
    debug: () => {},
  })

  client.activate()
}

/** 断开消息推送连接。退出登录或登录态失效时调用。 */
export function disconnectMessageSocket() {
  const current = client
  client = null
  if (current) {
    current.deactivate().catch((error) => {
      console.error('[socket] 断开连接失败:', error)
    })
  }
}
