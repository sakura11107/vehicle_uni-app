export interface Vehicle {
  id?: string
  plateNumber: string
  brand: string
  model: string
  color: string
  purchaseDate: string
  rentStartDate: string
  rentEndDate: string
  status: number
  remark: string
  createdTime?: string
  updatedTime?: string
}

// 车辆状态：1=空闲中 2=已预约 3=维保中
export const VehicleStatus = {
  IDLE: 1,
  RESERVED: 2,
  MAINTENANCE: 3,
} as const

export const VehicleStatusText: Record<number, string> = {
  1: '空闲中',
  2: '已预约',
  3: '维保中',
}

// 判断车辆是否「使用中」：根据预约时段 + 状态=已通过(1) 本地计算
export function isVehicleInUse(vehicle: Vehicle, now: Date = new Date()): boolean {
  // 由调用方结合预约列表判断，此函数仅做状态码映射
  return vehicle.status === VehicleStatus.RESERVED
}

export interface VehicleQuery {
  page: number
  size: number
  plateNumber?: string
  brand?: string
  model?: string
  color?: string
  status?: number | null
}

export interface PageResult<T> {
  records: T[]
  total: number
  page: number
  size: number
  totalPages: number
}
