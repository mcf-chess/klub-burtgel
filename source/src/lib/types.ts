export interface Teacher {
  full_name: string
  title: string
  phone: string
}

export interface Club {
  id: string
  club_code: string
  aimag_city: string
  soum_district: string
  club_name: string
  director_name: string
  phone: string
  phone_alt: string | null
  address: string
  founded_year: number | null
  student_count: number
  registered_by: string
  registered_role: string | null
  notes: string | null
  created_at: string
  teachers: Teacher[]
}

/** Өгөгдлийн сан руу илгээх, цэвэрлэгдсэн мэдээлэл. */
export interface ClubPayload {
  aimag_city: string
  soum_district: string
  club_name: string
  director_name: string
  phone: string
  phone_alt: string | null
  address: string
  founded_year: number | null
  registered_by: string
  registered_role: string | null
  notes: string | null
  student_count: number
  teachers: Teacher[]
}

export interface PublicStats {
  clubs: number
  students: number
  by_region: Record<string, number>
}

export interface Receipt {
  club_code: string
  created_at: string
}

export interface Admin {
  full_name: string
  email: string
}
