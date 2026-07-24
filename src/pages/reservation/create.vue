<template>
  <view class="create-container">
    <view class="form-card">
      <uni-list>
        <uni-list-item
          title="选择车辆"
          :rightText="selectedVehicle ? `${selectedVehicle.plateNumber} (${selectedVehicle.brand})` : '请选择'"
          showArrow
          clickable
          @click="showVehiclePicker = true"
        />
        <uni-list-item title="开始时间">
          <template #footer>
            <uni-datetime-picker
              v-model="startTime"
              type="datetime"
              :start="minDateStr"
              :end="maxDateStr"
            />
          </template>
        </uni-list-item>
        <uni-list-item title="结束时间">
          <template #footer>
            <uni-datetime-picker
              v-model="endTime"
              type="datetime"
              :start="minDateStr"
              :end="maxDateStr"
            />
          </template>
        </uni-list-item>
      </uni-list>
      <view class="purpose-section">
        <text class="purpose-label">用车事由</text>
        <uni-easyinput
          v-model="purpose"
          type="textarea"
          placeholder="请输入用车事由"
          autoHeight
        />
      </view>
    </view>

    <button class="submit-btn" @click="handleSubmit" :loading="loading">提交预约</button>

    <!-- 车辆选择弹窗 -->
    <uni-popup ref="vehiclePopup" type="bottom" :is-mask-click="true" @change="onPopupChange">
      <view class="popup-content">
        <view class="popup-header">
          <text class="popup-title">选择车辆</text>
          <uni-icons type="closeempty" size="20" @click="showVehiclePicker = false" />
        </view>
        <scroll-view scroll-y class="popup-body">
          <uni-list>
            <uni-list-item
              v-for="vehicle in vehicles"
              :key="vehicle.id"
              :title="vehicle.plateNumber"
              :note="`${vehicle.brand} ${vehicle.model}`"
              clickable
              @click="selectVehicle(vehicle)"
            >
              <template #footer>
                <uni-tag text="空闲中" type="success" size="small" />
              </template>
            </uni-list-item>
          </uni-list>
          <view v-if="vehicles.length === 0" class="empty">
            <text>暂无可用车辆</text>
          </view>
        </scroll-view>
      </view>
    </uni-popup>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { getVehicleList } from '../../api/vehicle'
import { createReservation } from '../../api/reservation'
import type { Vehicle } from '../../types/vehicle'

const vehicles = ref<Vehicle[]>([])
const showVehiclePicker = ref(false)
const loading = ref(false)
const vehiclePopup = ref<any>(null)

const selectedVehicle = ref<Vehicle | null>(null)
const startTime = ref('')
const endTime = ref('')
const purpose = ref('')

const minDate = new Date()
const maxDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
const minDateStr = computed(() => formatDate(minDate))
const maxDateStr = computed(() => formatDate(maxDate))

watch(showVehiclePicker, (val) => {
  if (val) {
    vehiclePopup.value?.open()
  } else {
    vehiclePopup.value?.close()
  }
})

function onPopupChange(e: any) {
  if (!e.show) {
    showVehiclePicker.value = false
  }
}

function formatDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function loadVehicles() {
  getVehicleList({ page: 1, size: 100, status: 1 }).then((res) => {
    vehicles.value = res.data.records
  }).catch((error) => {
    console.error('Failed to load vehicles:', error)
  })
}

function selectVehicle(vehicle: Vehicle) {
  selectedVehicle.value = vehicle
  showVehiclePicker.value = false
}

async function handleSubmit() {
  if (!selectedVehicle.value) {
    uni.showToast({ title: '请选择车辆', icon: 'none' })
    return
  }
  if (!startTime.value) {
    uni.showToast({ title: '请选择开始时间', icon: 'none' })
    return
  }
  if (!endTime.value) {
    uni.showToast({ title: '请选择结束时间', icon: 'none' })
    return
  }
  if (!purpose.value) {
    uni.showToast({ title: '请输入用车事由', icon: 'none' })
    return
  }
  // 空格分隔的时间字符串在 iOS JSCore 中无法解析，统一转为 ISO 格式再比较
  const startDate = new Date(startTime.value.replace(' ', 'T'))
  const endDate = new Date(endTime.value.replace(' ', 'T'))
  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime()) || endDate <= startDate) {
    uni.showToast({ title: '结束时间必须大于开始时间', icon: 'none' })
    return
  }
  loading.value = true
  try {
    await createReservation({
      vehicleId: selectedVehicle.value.id || '',
      startTime: startTime.value.replace(' ', 'T'),
      endTime: endTime.value.replace(' ', 'T'),
      purpose: purpose.value,
    })
    uni.showToast({ title: '预约成功', icon: 'success' })
    setTimeout(() => {
      uni.navigateBack()
    }, 1000)
  } catch (error) {
    console.error('Failed to create reservation:', error)
  } finally {
    loading.value = false
  }
}

// Load vehicles on mount
loadVehicles()
</script>

<style scoped>
.create-container {
  min-height: 100vh;
  background: #f5f5f5;
  padding: 12rpx 16rpx;
}
.form-card {
  background: #ffffff;
  border-radius: 12rpx;
  overflow: hidden;
}
.purpose-section {
  padding: 16rpx;
}
.purpose-label {
  font-size: 14rpx;
  color: #333333;
  margin-bottom: 8rpx;
  display: block;
}
.submit-btn {
  margin-top: 24rpx;
  height: 44rpx;
  border-radius: 22rpx;
  font-size: 16rpx;
  background: #4A90D9;
  color: #ffffff;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
}
.popup-content {
  width: 100%;
  background: #ffffff;
  border-radius: 12rpx 12rpx 0 0;
  max-height: 70vh;
  display: flex;
  flex-direction: column;
}
.popup-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16rpx;
  border-bottom: 1rpx solid #f5f5f5;
}
.popup-title {
  font-size: 16rpx;
  font-weight: bold;
  color: #333333;
}
.popup-body {
  flex: 1;
  overflow: hidden;
}
.empty {
  text-align: center;
  padding: 40rpx;
  color: #999999;
}
</style>
