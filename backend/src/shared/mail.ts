import { logger } from '../bootstrap/logger.js'

export interface MailMessage {
  from: string
  to: string
  subject: string
  text: string
}

export interface MailClient {
  send(message: MailMessage): Promise<void>
}

let client: MailClient | null = null

export const setMailClient = (nextClient: MailClient | null): void => {
  client = nextClient
}

export const getMailClient = (): MailClient | null => client

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error))

export const sendMail = async (message: MailMessage): Promise<boolean> => {
  if (!client) return false
  try {
    await client.send(message)
    return true
  } catch (error: unknown) {
    logger.warn(`Mail delivery failed: ${messageOf(error)}`)
    return false
  }
}
