import type { Admin, Club, ClubPayload, PublicStats, Receipt } from '../lib/types'

/** Дэлгэцийн код зөвхөн энэ гэрээг мэднэ. Хэрэгжүүлэлт нь Neon эсвэл туршилтын горим. */
export interface Repository {
  getStats(): Promise<PublicStats>
  submitClub(submissionId: string, payload: ClubPayload): Promise<Receipt>

  signIn(email: string, password: string): Promise<Admin>
  signOut(): Promise<void>
  /** Нууц үг тохируулах, сэргээх кодыг и-мэйлээр илгээнэ. */
  requestPasswordCode(email: string): Promise<void>
  setPassword(email: string, code: string, password: string): Promise<void>
  /** Хадгалагдсан нэвтрэлт байвал админыг, үгүй бол null буцаана. */
  currentAdmin(): Promise<Admin | null>
  onSignedOut(callback: () => void): () => void

  listClubs(): Promise<Club[]>
  updateClub(id: string, payload: ClubPayload): Promise<void>
  deleteClub(id: string): Promise<void>
}
