import type { Repository } from './repository'

declare global {
  interface Window { CLUB_CONFIG?: { authUrl?: string; dataUrl?: string } }
}

const authUrl = window.CLUB_CONFIG?.authUrl?.trim()
const dataUrl = window.CLUB_CONFIG?.dataUrl?.trim()
const onThisComputer = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)

/** config.js хоосон, өөрийн компьютер дээр нээсэн үед. */
export const IS_LOCAL = !(authUrl && dataUrl) && onThisComputer

/**
 * Интернэтэд байршуулсан мөртлөө config.js хоосон бол null: сайт бүртгэл хүлээж авсан дүр
 * үзүүлж мэдээлэл алдахгүй, тохиргоо дутууг шууд хэлнэ.
 */
export async function createRepository(): Promise<Repository | null> {
  if (authUrl && dataUrl) return (await import('./neonRepository')).createNeonRepository(authUrl, dataUrl)
  if (IS_LOCAL) return (await import('./localRepository')).createLocalRepository()
  return null
}
