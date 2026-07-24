import { Client } from '@stomp/stompjs'
import type { IMessage } from '@stomp/stompjs'
import { useMessageStore } from '../stores/message'
import type { MessageResponse } from '../types/message'

/**
 * 站内消息实时推送客户端（STOMP over WebSocket，全平台）。
 *
 * 后端 SockJS 端点自带原生 WebSocket 子路径 `/ws/websocket`，
 * 该路径直接收发 STOMP 帧、无 SockJS 协议封装，因此可以使用
 * uni.connectSocket（H5/小程序/APP 全端支持）建立连接，
 * 无需 sockjs-client（小程序无 DOM/XHR，无法运行 SockJS）。
 */

const RECONNECT_DELAY = 5000

let client: Client | null = null

/**
 * 将 uni.connectSocket 的返回值适配成 STOMP 需要的 WebSocket 形态。
 *
 * H5 模式下 uni.connectSocket 返回原生 WebSocket（onopen 小写），
 * 小程序/APP 返回 SocketTask（onOpen 大写），
 * 部分平台还可能返回 Promise。此适配层统一处理。
 */
class UniStompSocket {
  url: string
  onopen: (() => void) | null = null
  onmessage: ((ev: { data?: string | ArrayBuffer }) => void) | null = null
  onclose: (() => void) | null = null
  onerror: ((ev: any) => void) | null = null

  readyState = 0

  private rawSocket: any = null

  constructor(url: string) {
    this.url = url
  }

  async init(): Promise<this> {
    const raw = uni.connectSocket({ url: this.url })
    // 部分平台返回 Promise<SocketTask>
    const task: any = typeof raw?.then === 'function' ? await raw : raw

    this.rawSocket = task

    // 检测是 SocketTask（大写 onOpen）还是原生 WebSocket（小写 onopen）
    if (typeof task.onOpen === 'function') {
      // SocketTask（小程序 / APP）
      task.onOpen(() => {
        this.readyState = 1
        this.onopen?.()
      })
      task.onMessage((res: any) => {
        this.onmessage?.({ data: res.data })
      })
      task.onClose(() => {
        this.readyState = 3
        this.onclose?.()
      })
      task.onError((err: any) => {
        this.onerror?.(err)
      })
    } else if (typeof task.onopen === 'function') {
      // 原生 WebSocket（H5）
      task.onopen = () => {
        this.readyState = 1
        this.onopen?.()
      }
      task.onmessage = (ev: MessageEvent) => {
        this.onmessage?.({ data: ev.data })
      }
      task.onclose = () => {
        this.readyState = 3
        this.onclose?.()
      }
      task.onerror = (ev: Event) => {
        this.onerror?.(ev)
      }
    } else {
      console.error('[socket] uni.connectSocket 返回的对象无 onOpen/onopen 方法:', task)
    }

    return this
  }

  send(data: string) {
    const s = this.rawSocket
    if (!s) return
    // SocketTask: send({ data })  原生 WebSocket: send(data)
    if (typeof s.send === 'function') {
      try { s.send({ data }) } catch { s.send(data) }
    }
  }

  close() {
    const s = this.rawSocket
    this.rawSocket = null
    this.readyState = 3
    if (typeof s?.close === 'function') {
      // WebSocket.close() 无参数 vs SocketTask.close({})
      try { s.close({}) } catch { s.close() }
    }
  }
}

function resolveWsUrl(): string {
  const envUrl = import.meta.env.VITE_WS_URL
  if (envUrl) return envUrl
  // #ifdef H5
  const protocol = location.protocol === 'https:' ? 'wss' : 'ws'
  return `${protocol}://${location.host}/ws/websocket`
  // #endif
  // #ifndef H5
  console.warn('[socket] 非 H5 平台需在 .env 中配置 VITE_WS_URL，消息推送未启动')
  return ''
  // #endif
}

/**
 * 建立消息推送连接。重复调用安全（已连接时直接返回）。
 * 需本地已有 token（登录成功后或 App 启动时调用）。
 */
export function connectMessageSocket() {
  if (client?.active) return
  const token = uni.getStorageSync('token')
  if (!token) return

  const url = resolveWsUrl()
  if (!url) return

  client = new Client({
    webSocketFactory: () => new UniStompSocket(url).init() as unknown as WebSocket,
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
