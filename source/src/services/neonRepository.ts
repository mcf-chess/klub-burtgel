import { AppError } from '../lib/errors'
import type { Admin, Club, PublicStats, Receipt } from '../lib/types'
import type { Repository } from './repository'

const PAGE = 1000 // нэг хүсэлтээр авах мөрийн тоо
const CLUB_COLUMNS = 'id,club_code,aimag_city,soum_district,club_name,director_name,phone,phone_alt,address,'
  + 'founded_year,student_count,registered_by,registered_role,notes,created_at,club_teachers(id,full_name,title,phone)'

interface Session { user: { id: string; email: string }; jwt: string }

/** JWT-ийн дуусах хугацаанаас 30 секундийн өмнө хүчингүйд тооцно. */
function isFresh(jwt: string | undefined): jwt is string {
  if (!jwt) return false
  try {
    const { exp } = JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return exp * 1000 - 30_000 > Date.now()
  } catch {
    return false
  }
}

async function readError(res: Response): Promise<{ code?: string; message: string }> {
  const body = await res.json().catch(() => ({})) as { code?: string; message?: string }
  return { code: body.code ?? (res.status === 429 ? 'over_request_rate_limit' : undefined), message: body.message ?? `HTTP ${res.status}` }
}

export function createNeonRepository(authUrl: string, dataUrl: string): Repository {
  let session: Session | null = null
  let anonymousJwt: string | undefined
  let signedOut: (() => void) | undefined

  async function auth(path: string, body?: unknown): Promise<Response> {
    const res = await fetch(authUrl + path, {
      method: body === undefined ? 'GET' : 'POST',
      credentials: 'include',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (!res.ok) throw await readError(res)
    return res
  }

  async function loadSession(): Promise<Session | null> {
    const res = await auth('/get-session')
    const data = await res.json() as { user?: Session['user'] } | null
    const jwt = res.headers.get('set-auth-jwt')
    session = data?.user && jwt ? { user: data.user, jwt } : null
    return session
  }

  async function adminJwt(): Promise<string> {
    if (isFresh(session?.jwt)) return session!.jwt
    if (await loadSession()) return session!.jwt
    signedOut?.()
    throw new AppError('Нэвтрэлтийн хугацаа дууссан байна. Дахин нэвтэрнэ үү.')
  }

  async function publicJwt(): Promise<string> {
    if (!isFresh(anonymousJwt)) {
      const res = await fetch(`${authUrl}/token/anonymous`)
      if (!res.ok) throw await readError(res)
      anonymousJwt = (await res.json() as { token: string }).token
    }
    return anonymousJwt!
  }

  async function data<T>(jwt: string, method: string, path: string, body?: unknown, prefer?: string): Promise<T> {
    const res = await fetch(`${dataUrl}/${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${jwt}`,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(prefer ? { Prefer: prefer } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (!res.ok) throw await readError(res)
    const text = await res.text()
    return (text ? JSON.parse(text) : undefined) as T
  }

  async function profile(): Promise<Admin | null> {
    if (!session) return null
    const rows = await data<{ full_name: string }[]>(session.jwt, 'GET', `admin_profiles?select=full_name&user_id=eq.${session.user.id}`)
    return rows.length ? { full_name: rows[0].full_name, email: session.user.email } : null
  }

  async function signOut() {
    session = null
    await auth('/sign-out', {}).catch(console.error)
  }

  return {
    async getStats() {
      return data<PublicStats>(await publicJwt(), 'POST', 'rpc/get_public_stats', {})
    },

    async submitClub(submissionId, payload) {
      return data<Receipt>(await publicJwt(), 'POST', 'rpc/submit_club_registration', { p_submission_id: submissionId, p: payload })
    },

    async signIn(email, password) {
      await auth('/sign-in/email', { email, password })
      if (!await loadSession()) {
        throw new AppError('Энэ хөтөч нэвтрэлтийг хадгалахыг хааж байна. Chrome эсвэл Edge хөтчөөр (нууц горимгүй) нэвтэрнэ үү.')
      }
      const admin = await profile()
      if (!admin) {
        await signOut()
        throw new AppError('Энэ хэрэглэгчид админ эрх олгоогүй байна.')
      }
      return admin
    },

    signOut,

    async requestPasswordCode(email) {
      await auth('/email-otp/request-password-reset', { email })
    },

    async setPassword(email, code, password) {
      await auth('/email-otp/reset-password', { email, otp: code, password })
    },

    async currentAdmin() {
      return await loadSession() ? profile() : null
    },

    onSignedOut(callback) {
      signedOut = callback
      return () => { signedOut = undefined }
    },

    async listClubs() {
      const jwt = await adminJwt()
      const all: Club[] = []
      for (let offset = 0; ; offset += PAGE) {
        const rows = await data<(Omit<Club, 'teachers'> & { club_teachers: (Club['teachers'][number] & { id: number })[] })[]>(
          jwt, 'GET', `clubs?select=${CLUB_COLUMNS}&order=created_at.desc,id&limit=${PAGE}&offset=${offset}`)
        all.push(...rows.map(({ club_teachers, ...club }) => ({
          ...club,
          teachers: club_teachers.sort((a, b) => a.id - b.id).map(({ full_name, title, phone }) => ({ full_name, title, phone })),
        })))
        if (rows.length < PAGE) return all
      }
    },

    async updateClub(id, payload) {
      await data(await adminJwt(), 'POST', 'rpc/admin_update_club', { p_club_id: id, p: payload })
    },

    async deleteClub(id) {
      const rows = await data<unknown[]>(await adminJwt(), 'DELETE', `clubs?id=eq.${id}&select=id`, undefined, 'return=representation')
      if (!rows.length) throw new AppError('Клуб олдсонгүй эсвэл устгах эрх байхгүй байна.')
    },
  }
}
