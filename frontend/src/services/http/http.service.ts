import axios, { type AxiosRequestConfig } from 'axios'
import { httpClient } from './http.config'
import type { ApiEnvelope, ApiErrorBody, PaginatedResult, PaginationMeta } from './http.types'

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details: unknown

  constructor(status: number, code: string, message: string, details: unknown = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

const requestEnvelope = async <T>(config: AxiosRequestConfig): Promise<ApiEnvelope<T>> => {
  try {
    const response = await httpClient.request<ApiEnvelope<T>>(config)
    return response.data
  } catch (error: unknown) {
    if (axios.isAxiosError(error)) {
      const body = error.response?.data as ApiErrorBody | undefined
      const status = error.response?.status ?? 0
      if (body?.error) {
        throw new ApiError(status, body.error.code, body.error.message, body.error.details)
      }
      throw new ApiError(status, 'NETWORK_ERROR', error.message)
    }
    throw error
  }
}

const request = async <T>(config: AxiosRequestConfig): Promise<T> => {
  const envelope = await requestEnvelope<T>(config)
  return envelope.data
}

const requestPaginated = async <T, M>(config: AxiosRequestConfig): Promise<PaginatedResult<T, M>> => {
  const envelope = await requestEnvelope<T>(config)
  return { data: envelope.data, meta: envelope.meta as M }
}

export const http = {
  get: <T>(url: string, config?: AxiosRequestConfig) => request<T>({ ...config, method: 'GET', url }),
  getWithMeta: <T, M = PaginationMeta>(url: string, config?: AxiosRequestConfig) =>
    requestPaginated<T, M>({ ...config, method: 'GET', url }),
  post: <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
    request<T>({ ...config, method: 'POST', url, data }),
  patch: <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
    request<T>({ ...config, method: 'PATCH', url, data }),
  delete: <T>(url: string, config?: AxiosRequestConfig) => request<T>({ ...config, method: 'DELETE', url }),
}
