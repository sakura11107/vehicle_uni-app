<template>
  <view class="home-container">
    <view class="header">
      <text class="welcome">欢迎使用车辆预约系统</text>
      <text class="subtitle">快速预约，便捷用车</text>
    </view>

    <view class="quick-actions">
      <view class="action-card" @click="goToCreateReservation">
        <text class="action-icon">+</text>
        <text class="action-text">预约用车</text>
      </view>
      <view class="action-card" @click="goToMyReservations">
        <text class="action-icon">📋</text>
        <text class="action-text">我的预约</text>
      </view>
    </view>

    <uni-section title="可用车辆" type="line">
      <template v-slot:right>
        <text class="section-more" @click="goToCreateReservation">查看更多</text>
      </template>
      <uni-load-more v-if="loading" status="loading" />
      <uni-list v-else>
        <uni-list-item
          v-for="vehicle in vehicles"
          :key="vehicle.id"
          :title="vehicle.plateNumber"
          :note="`${vehicle.brand} ${vehicle.model}`"
          clickable
          @click="goToCreateReservation"
        >
          <template v-slot:footer>
            <uni-tag
              :text="getStatusText(vehicle.status)"
              :type="vehicle.status === 1 ? 'success' : vehicle.status === 2 ? 'warning' : 'error'"
              size="small"
            />
          </template>
        </uni-list-item>
        <view v-if="vehicles.length === 0" class="empty">
          <text>暂无可用车辆</text>
        </view>
      </uni-list>
    </uni-section>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { getVehicleList } from '../../api/vehicle'
import type { Vehicle } from '../../types/vehicle'

const vehicles = ref<Vehicle[]>([])
const loading = ref(false)

onShow(() => {
  loadVehicles()
})

async function loadVehicles() {
  loading.value = true
  try {
    const res = await getVehicleList({ page: 1, size: 5, status: 1 })
    vehicles.value = res.data.records
  } catch (error) {
    console.error('Failed to load vehicles:', error)
  } finally {
    loading.value = false
  }
}

function getStatusText(status: number) {
  const statusMap: Record<number, string> = {
    1: '空闲中',
    2: '已预约',
    3: '维保中',
  }
  return statusMap[status] || '未知'
}

function goToCreateReservation() {
  uni.navigateTo({ url: '/pages/reservation/create' })
}

function goToMyReservations() {
  uni.switchTab({ url: '/pages/reservation/list' })
}
</script>

<style scoped>
.home-container {
  min-height: 100vh;
  background: #f5f5f5;
  padding-bottom: 100rpx;
}
.header {
  background: linear-gradient(135deg, #4A90D9 0%, #357ABD 100%);
  padding: 30rpx 20rpx;
}
.welcome {
  font-size: 20rpx;
  font-weight: bold;
  color: #ffffff;
  display: block;
  margin-bottom: 8rpx;
}
.subtitle {
  font-size: 14rpx;
  color: #ffffff;
  opacity: 0.8;
  display: block;
}
.quick-actions {
  display: flex;
  padding: 16rpx;
}
.action-card {
  flex: 1;
  background: #ffffff;
  border-radius: 8rpx;
  padding: 20rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
  margin-right: 12rpx;
}
.action-card:last-child {
  margin-right: 0;
}
.action-icon {
  font-size: 32rpx;
  margin-bottom: 8rpx;
}
.action-text {
  font-size: 14rpx;
  color: #333333;
}
.section-more {
  font-size: 13rpx;
  color: #4A90D9;
}
.empty {
  text-align: center;
  padding: 40rpx;
  color: #999999;
}
</style>
