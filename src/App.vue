<script>
import { connectMessageSocket } from './utils/socket'

export default {
  onLaunch() {
    const token = uni.getStorageSync('token')
    if (!token) {
      // 登录守卫：未登录冷启动时直接进入登录页
      uni.reLaunch({ url: '/pages/login/index' })
      return
    }
    connectMessageSocket()
  },
  onShow() {
    console.log('App Show')
  },
  onHide() {
    console.log('App Hide')
  },
}
</script>

<style>
page {
  background-color: #f5f5f5;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Helvetica Neue', Helvetica, Arial, sans-serif;
  color: #333333;
}
</style>
