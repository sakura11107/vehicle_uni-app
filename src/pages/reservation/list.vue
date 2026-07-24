<template>
  <view class="list-container">
    <view class="tabs">
      <view
        v-for="(tab, index) in tabs"
        :key="tab.name"
        :class="['tab', activeTab === index ? 'tab-active' : '']"
        @click="onTabChange(index)"
      >
        <text class="tab-text">{{ tab.name }}</text>
      </view>
    </view>

    <scroll-view
      scroll-y
      class="scroll-container"
      @scrolltolower="onLoadMore"
    >
      <uni-list>
        <uni-list-item
          v-for="item in reservations"
          :key="item.id"
          :title="`${item.vehicleBrand} ${item.vehicleModel}`"
          :note="`车牌号：${item.vehiclePlateNumber}`"
          :rightText="formatTime(item.startTime)"
          clickable
          @click="goToDetail(item.id || '')"
        >
          <template v-slot:footer>
            <uni-tag
              :text="getStatusText(item.status || 0)"
              :type="getUniTagType(item.status || 0)"
              size="small"
            />
          </template>
        </uni-list-item>
      </uni-list>

      <view v-if="!loading && reservations.length === 0" class="empty">
        <text>暂无预约记录</text>
      </view>

      <uni-load-more v-if="loading" status="loading" />

      <uni-load-more v-if="reservations.length >= total && reservations.length > 0" status="noMore" />
    </scroll-view>

    <uni-fab
      :pattern="{ icon: 'plus' }"
      @fabClick="goToCreate"
    />
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { getReservationList } from '../../api/reservation'
import type { Reservation } from '../../types/reservation'

const reservations = ref<Reservation[]>([])
const page = ref(1)
const total = ref(0)
const loading = ref(false)
const activeTab = ref(0)

const tabs = [
  { name: '全部', value: null },
  { name: '申请中', value: 0 },
  { name: '已审核', value: 1 },
  { name: '已还车', value: 4 },
  { name: '已取消', value: 2 },
  { name: '已拒绝', value: 5 },
]

onShow(() => {
  page.value = 1
  loadReservations()
})

function loadReservations(append = false) {
  if (loading.value) return
  loading.value = true
  const status = tabs[activeTab.value].value
  getReservationList({
    page: page.value,
    size: 10,
    status: status,
  }).then((res) => {
    if (append) {
      reservations.value = [...reservations.value, ...res.data.records]
    } else {
      reservations.value = res.data.records
    }
    total.value = res.data.total
  }).catch((error) => {
    console.error('Failed to load reservations:', error)
  }).finally(() => {
    loading.value = false
  })
}

function onTabChange(index: number) {
  activeTab.value = index
  page.value = 1
  loadReservations()
}

function onLoadMore() {
  if (reservations.value.length >= total.value) return
  page.value++
  loadReservations(true)
}

function getStatusText(status: number) {
  const statusMap: Record<number, string> = {
    0: '申请中',
    1: '已通过',
    2: '已取消',
    4: '已还车',
    5: '已拒绝',
  }
  return statusMap[status] || '未知'
}

function getUniTagType(status: number): string {
  const typeMap: Record<number, string> = {
    0: 'warning',
    1: 'success',
    2: 'default',
    4: 'primary',
    5: 'error',
  }
  return typeMap[status] || 'default'
}

function formatTime(time: string) {
  if (!time) return ''
  const date = new Date(time)
  return `${date.getMonth() + 1}/${date.getDate()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

function goToDetail(id: string) {
  uni.navigateTo({ url: `/pages/reservation/detail?id=${id}` })
}

function goToCreate() {
  uni.navigateTo({ url: '/pages/reservation/create' })
}
</script>

<style scoped>
.list-container {
  min-height: 100vh;
  background: #f5f5f5;
  padding-bottom: 100rpx;
}
.tabs {
  display: flex;
  background: #ffffff;
  border-bottom: 1rpx solid #f5f5f5;
}
.tab {
  flex: 1;
  padding: 12rpx;
  text-align: center;
}
.tab-active {
  border-bottom: 2rpx solid #4A90D9;
}
.tab-text {
  font-size: 14rpx;
  color: #666666;
}
.tab-active .tab-text {
  color: #4A90D9;
}
.scroll-container {
  height: calc(100vh - 50rpx - 100rpx);
}
.empty {
  text-align: center;
  padding: 40rpx;
  color: #999999;
}
</style>
