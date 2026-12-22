import nodemailer from 'nodemailer'
import { env } from './env.js'
import { logger } from './logger.js'
import { setMailClient } from '../shared/mail.js'

export const configureMailer = (): void => {
  if (!env.mailEnabled) {
    setMailClient(null)
    logger.info('Mailer disabled; booking confirmation and rescue dispatch emails are skipped')
    return
  }

  const transport = nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: false,
    connectionTimeout: 2000,
    greetingTimeout: 2000,
    socketTimeout: 3000,
  })

  setMailClient({
    send: async (message) => {
      await transport.sendMail(message)
    },
  })
  logger.info(`Mailer ready via SMTP ${env.smtpHost}:${env.smtpPort}`)
}
