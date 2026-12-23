import axios from 'axios'
import { env } from '@/config/env'

export const httpClient = axios.create({
  baseURL: `${env.apiUrl}/api/v1`,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})
