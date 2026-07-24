import http from '../utils/request'
import type { Reservation, ReservationQuery, ReturnRequest, VehicleScheduleItem } from '../types/reservation'
import type { PageResult } from '../types/vehicle'
import type { ApiResponse } from '../types/user'

export function getReservationList(params: ReservationQuery) {
  const query: Record<string, string | number> = {
    page: params.page,
    size: params.size,
  }
  if (params.vehicleId) query.vehicleId = params.vehicleId
  if (params.userId) query.userId = params.userId
  if (params.status !== null && params.status !== undefined) query.status = params.status

  return http.get<ApiResponse<PageResult<Reservation>>>('/reservations', { params: query })
}

export function getReservationById(id: string) {
  return http.get<ApiResponse<Reservation>>(`/reservations/${id}`)
}

export function createReservation(data: Reservation) {
  return http.post<ApiResponse<Reservation>>('/reservations', data)
}

export function cancelReservation(id: string) {
  return http.put<ApiResponse<void>>(`/reservations/${id}/cancel`)
}

export function returnVehicle(id: string, data: ReturnRequest) {
  return http.put<ApiResponse<Reservation>>(`/reservations/${id}/return`, data)
}

export function getSchedule(params: { vehicleId?: string | null; from?: string; to?: string }) {
  const query: Record<string, string> = {}
  if (params.vehicleId) query.vehicleId = params.vehicleId
  if (params.from) query.from = params.from
  if (params.to) query.to = params.to
  return http.get<ApiResponse<VehicleScheduleItem[]>>('/reservations/schedule', { params: query })
}
