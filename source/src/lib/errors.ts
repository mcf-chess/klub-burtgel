/** Хэрэглэгчид шууд харуулж болох монгол мессежтэй алдаа. */
export class AppError extends Error {}

export function toMessage(err: unknown): string {
  if (err instanceof AppError) return err.message
  const { code, message = '' } = (err ?? {}) as { code?: string; message?: string }
  if (code === 'P0001') return message // schema.sql доторх raise exception
  if (code === 'INVALID_EMAIL_OR_PASSWORD') return 'И-мэйл эсвэл нууц үг буруу байна.'
  if (code === 'INVALID_EMAIL') return 'И-мэйл хаягаа шалгана уу.'
  if (code === 'INVALID_OTP' || code === 'OTP_EXPIRED' || code === 'USER_NOT_FOUND') return 'Код буруу эсвэл хугацаа нь дууссан байна.'
  if (code === 'TOO_MANY_ATTEMPTS') return 'Кодыг хэт олон удаа буруу орууллаа. Шинэ код авна уу.'
  if (code === 'PASSWORD_TOO_SHORT') return 'Нууц үг хамгийн багадаа 8 тэмдэгт байна.'
  if (code === 'over_request_rate_limit') return 'Хэт олон удаа оролдлоо. Хэдэн минутын дараа дахин оролдоно уу.'
  if (code === '42501' || code === 'PGRST301' || code === 'PGRST303') return 'Энэ үйлдлийг хийх эрх байхгүй байна. Дахин нэвтэрнэ үү.'
  if (code === '23514' || code === '23502' || code === '22P02') return 'Зарим талбарын утга буруу байна. Маягтаа шалгана уу.'
  if (/fetch|network|load failed/i.test(message)) return 'Сервертэй холбогдож чадсангүй. Интернэтээ шалгаад дахин оролдоно уу.'
  console.error(err)
  return 'Алдаа гарлаа. Түр хүлээгээд дахин оролдоно уу.'
}
