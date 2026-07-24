<template>
  <view class="detail-container">
    <uni-load-more v-if="loading" status="loading" />

    <template v-else>
      <uni-card title="预约信息" :is-shadow="true">
        <uni-list>
          <uni-list-item title="车辆" :rightText="`${reservation.vehicleBrand} ${reservation.vehicleModel}`" />
          <uni-list-item title="车牌号" :rightText="reservation.vehiclePlateNumber" />
          <uni-list-item title="状态">
            <template v-slot:footer>
              <uni-tag
                :text="getStatusText(reservation.status || 0)"
                :type="getUniTagType(reservation.status || 0)"
                size="small"
              />
            </template>
          </uni-list-item>
          <uni-list-item title="开始时间" :rightText="formatTime(reservation.startTime)" />
          <uni-list-item title="结束时间" :rightText="formatTime(reservation.endTime)" />
          <uni-list-item title="用车事由" :rightText="reservation.purpose" />
          <uni-list-item v-if="reservation.auditUserName" title="审核人" :rightText="reservation.auditUserName" />
          <uni-list-item v-if="reservation.auditRemark" title="审核备注" :rightText="reservation.auditRemark" />
        </uni-list>
      </uni-card>

      <!-- 取车信息（后端暂无取车登记接口，有数据时才展示） -->
      <uni-card v-if="reservation.pickupTime" title="取车信息" :is-shadow="true">
        <uni-list>
          <uni-list-item title="取车时间" :rightText="formatTime(reservation.pickupTime || '')" />
          <uni-list-item title="出车里程" :rightText="`${reservation.pickupMileage} km`" />
          <uni-list-item title="出车油量" :rightText="`${reservation.pickupFuel}%`" />
        </uni-list>
      </uni-card>

      <!-- 还车信息 -->
      <uni-card v-if="reservation.status === 4" title="还车信息" :is-shadow="true">
        <uni-list>
          <uni-list-item title="还车时间" :rightText="formatTime(reservation.returnTime || '')" />
          <uni-list-item title="还车里程" :rightText="`${reservation.returnMileage} km`" />
          <uni-list-item title="还车油量" :rightText="`${reservation.returnFuel}%`" />
          <uni-list-item v-if="reservation.returnRemark" title="还车备注" :rightText="reservation.returnRemark" />
          <uni-list-item v-if="reservation.parkingFee" title="停车费" :rightText="`¥${reservation.parkingFee}`" />
          <uni-list-item v-if="reservation.fuelFee" title="加油费" :rightText="`¥${reservation.fuelFee}`" />
          <uni-list-item v-if="reservation.otherFee" title="其他费用" :rightText="`¥${reservation.otherFee}`" />
        </uni-list>
      </uni-card>

      <!-- 操作按钮 -->
      <view class="action-buttons">
        <button v-if="reservation.status === 0" class="btn-cancel" @click="handleCancel">取消预约</button>
        <button v-if="reservation.status === 1" class="btn-return" @click="showReturnForm = true">提交还车</button>
      </view>
    </template>

    <!-- 还车表单弹窗 -->
    <uni-popup ref="returnPopup" type="bottom" :is-mask-click="true" @change="onPopupChange">
      <view class="popup-content">
        <view class="popup-header">
          <text class="popup-title">提交还车信息</text>
          <uni-icons type="closeempty" size="20" @click="showReturnForm = false" />
        </view>
        <view class="popup-body">
          <uni-forms :modelValue="returnData">
            <uni-forms-item label="还车里程" name="returnMileage">
              <uni-easyinput v-model="returnData.returnMileage" type="number" placeholder="请输入" />
            </uni-forms-item>
            <uni-forms-item label="还车油量" name="returnFuel">
              <uni-easyinput v-model="returnData.returnFuel" type="number" placeholder="请输入" />
            </uni-forms-item>
            <uni-forms-item label="停车费" name="parkingFee">
              <uni-easyinput v-model="returnData.parkingFee" type="number" placeholder="请输入" />
            </uni-forms-item>
            <uni-forms-item label="加油费" name="fuelFee">
              <uni-easyinput v-model="returnData.fuelFee" type="number" placeholder="请输入" />
            </uni-forms-item>
            <uni-forms-item label="其他费用" name="otherFee">
              <uni-easyinput v-model="returnData.otherFee" type="number" placeholder="请输入" />
            </uni-forms-item>
            <uni-forms-item label="还车备注" name="returnRemark">
              <uni-easyinput v-model="returnData.returnRemark" type="textarea" placeholder="请输入" />
            </uni-forms-item>
          </uni-forms>
        </view>
        <button class="confirm-btn" @click="handleReturn">确认还车</button>
      </view>
    </uni-popup>
  </view>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { getReservationById, cancelReservation, returnVehicle } from '../../api/reservation'
import type { Reservation, ReturnRequest } from '../../types/reservation'

const reservation = ref<Reservation>({} as Reservation)
const loading = ref(false)
const showReturnForm = ref(false)
const returnPopup = ref<any>(null)

const returnData = ref<ReturnRequest>({
  returnMileage: 0,
  returnFuel: 100,
  parkingFee: 0,
  fuelFee: 0,
  otherFee: 0,
  returnRemark: '',
})

watch(showReturnForm, (val) => {
  if (val) {
    returnPopup.value?.open()
  } else {
    returnPopup.value?.close()
  }
})

function onPopupChange(e: any) {
  if (!e.show) {
    showReturnForm.value = false
  }
}

onLoad((options: any) => {
  const id = options.id as string
  if (id) {
    loadReservation(id)
  }
})

function loadReservation(id: string) {
  loading.value = true
  getReservationById(id).then((res) => {
    reservation.value = res.data
  }).catch((error) => {
    console.error('Failed to load reservation:', error)
  }).finally(() => {
    loading.value = false
  })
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
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

function handleCancel() {
  uni.showModal({
    title: '确认取消',
    content: '确定要取消该预约吗？',
    success: (res) => {
      if (res.confirm) {
        if (!reservation.value.id) return
        cancelReservation(reservation.value.id).then(() => {
          uni.showToast({ title: '取消成功', icon: 'success' })
          setTimeout(() => {
            uni.navigateBack()
          }, 1000)
        }).catch((error) => {
          console.error('Failed to cancel reservation:', error)
        })
      }
    },
  })
}

function handleReturn() {
  // uni-easyinput v-model 产出字符串，提交前统一转换为数字
  const payload: ReturnRequest = {
    returnMileage: Number(returnData.value.returnMileage),
    returnFuel: Number(returnData.value.returnFuel),
    parkingFee: Number(returnData.value.parkingFee) || 0,
    fuelFee: Number(returnData.value.fuelFee) || 0,
    otherFee: Number(returnData.value.otherFee) || 0,
    returnRemark: returnData.value.returnRemark || '',
  }
  if (!payload.returnMileage || payload.returnMileage <= 0) {
    uni.showToast({ title: '请填写有效的还车里程', icon: 'none' })
    return
  }
  if (isNaN(payload.returnFuel) || payload.returnFuel < 0 || payload.returnFuel > 100) {
    uni.showToast({ title: '还车油量需在 0~100 之间', icon: 'none' })
    return
  }
  if (!reservation.value.id) return
  returnVehicle(reservation.value.id, payload).then(() => {
    uni.showToast({ title: '还车成功', icon: 'success' })
    showReturnForm.value = false
    if (reservation.value.id) {
      loadReservation(reservation.value.id)
    }
  }).catch((error) => {
    console.error('Failed to return vehicle:', error)
  })
}
</script>

<style scoped>
.detail-container {
  min-height: 100vh;
  background: #f5f5f5;
  padding: 12rpx 16rpx;
}
.action-buttons {
  display: flex;
  padding: 20rpx 0;
}
.action-buttons > button {
  margin-right: 12rpx;
}
.action-buttons > button:last-child {
  margin-right: 0;
}
.btn-cancel {
  flex: 1;
  height: 44rpx;
  border-radius: 22rpx;
  font-size: 16rpx;
  background: #ffffff;
  color: #ff4d4f;
  border: 1rpx solid #ff4d4f;
  display: flex;
  align-items: center;
  justify-content: center;
}
.btn-return {
  flex: 1;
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
  padding: 0 16rpx;
}
.confirm-btn {
  margin: 16rpx;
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
</style>
