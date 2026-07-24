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
 * 将 uni 的 SocketTask 适配成 STOMP 需要的 WebSocket 形态。
 *
 * uni.connectSocket 在部分平台（小程序）返回 Promise<SocketTask>，
 * 因此构造后需要 await init() 保证 socketTask 已就绪。
 */
class UniStompSocket {
  url: string
  onopen: (() => void) | null = null
  onmessage: ((ev: { data?: string | ArrayBuffer }) => void) | null = null
  onclose: (() => void) | null = null
  onerror: ((ev: any) => void) | null = null

  readyState = 0

  private socketTask: UniNamespace.SocketTask | null = null

  constructor(url: string) {
    this.url = url
  }

  /** 异步初始化：等待 uni.connectSocket 返回 SocketTask 并绑定事件 */
  async init(): Promise<this> {
    const raw = uni.connectSocket({ url: this.url })
    // 部分平台返回 Promise<SocketTask>，部分直接返回 SocketTask
    const task: UniNamespace.SocketTask = typeof (raw as any)?.then === 'function'
      ? await (raw as Promise<any>)
      : raw as unknown as UniNamespace.SocketTask

    this.socketTask = task

    task.onOpen(() => {
      this.readyState = 1
      this.onopen?.()
    })
    task.onMessage((res) => {
      this.onmessage?.({ data: res.data })
    })
    task.onClose(() => {
      this.readyState = 3
      this.onclose?.()
    })
    task.onError((err) => {
      this.onerror?.(err)
    })

    return this
  }

  send(data: string) {
    this.socketTask?.send({ data })
  }

  close() {
    const task = this.socketTask
    this.socketTask = null
    this.readyState = 3
    task?.close({})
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
    webSocketFactory: () => {
      const socket = new UniStompSocket(url)
      // @stomp/stompjs Client 会在 connect 后立即调用 onopen / send / close，
      // 因此这里返回一个 thenable，让 Client 等待初始化完成。
      return socket.init() as unknown as WebSocket
    },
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
