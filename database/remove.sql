-- ============================================================================
--  Клубийн бүртгэлийг төслөөс бүрэн хасах (schema.sql-ийн эсрэг үйлдэл)
--  АНХААР: бүх клуб, багшийн мэдээлэл бүрмөсөн устна.
--  Эхлээд админ самбараас «Клубуудын тайлан», «Багш нарын жагсаалт»-ыг татаж ав.
--  Зөвхөн schema.sql-ийн үүсгэсэн зүйлийг хасна. Нэрээр нь нэг бүрчлэн заасан тул
--  төслийн бусад хүснэгтэд хүрэхгүй, хэн нэгэн холбоос үлдсэн бол зогсоно (RESTRICT).
-- ============================================================================
begin;
drop function public.submit_club_registration(uuid, jsonb);
drop function public.get_public_stats();
drop function public.admin_update_club(uuid, jsonb);
drop table public.club_teachers, public.clubs, public.admin_profiles;
drop table private.submission_log;
drop function private.insert_teachers(uuid, jsonb), private.check_payload(jsonb),
              private.clean(text), private.is_admin(), private.next_club_code();
drop sequence private.club_code_seq;
drop schema private;
commit;
