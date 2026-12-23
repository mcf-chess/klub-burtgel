import type { Club } from '../lib/types'
import { uid } from '../lib/uid'
import type { Repository } from './repository'

const KEY = 'club-registry-local-v1'

/** Туршилтын горим: бүртгэл 0-ээс эхэлж, зөвхөн энэ хөтөч дотор хадгалагдана. */
export function createLocalRepository(): Repository {
  let clubs: Club[] = []
  try { clubs = JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { /* хадгалалт хаалттай хөтөч */ }
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(clubs)) } catch { /* хадгалалт хаалттай хөтөч */ }
  }

  return {
    async getStats() {
      const by_region: Record<string, number> = {}
      for (const c of clubs) by_region[c.aimag_city] = (by_region[c.aimag_city] ?? 0) + 1
      return { clubs: clubs.length, students: clubs.reduce((n, c) => n + c.student_count, 0), by_region }
    },
    async submitClub(_id, payload) {
      const last = Math.max(0, ...clubs.map((c) => Number(c.club_code.split('-')[2])))
      const now = new Date()
      const club: Club = {
        ...payload, id: uid(), created_at: now.toISOString(),
        club_code: `МШХ-${now.getFullYear()}-${String(last + 1).padStart(4, '0')}`,
      }
      clubs = [club, ...clubs]
      save()
      return club
    },
    async signIn(email) { return { full_name: 'Туршилтын админ', email } },
    async signOut() {},
    async requestPasswordCode() {},
    async setPassword() {},
    async currentAdmin() { return null },
    onSignedOut: () => () => {},
    async listClubs() { return clubs },
    async updateClub(id, payload) {
      clubs = clubs.map((c) => (c.id === id ? { ...c, ...payload } : c))
      save()
    },
    async deleteClub(id) {
      clubs = clubs.filter((c) => c.id !== id)
      save()
    },
  }
}
