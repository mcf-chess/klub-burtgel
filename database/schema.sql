-- ============================================================================
--  Монгол Улсын Шатрын Клубуудын Бүртгэл — өгөгдлийн сангийн бүтэц
--  Neon (PostgreSQL). Neon Auth болон Data API асаалттай сан дээр нэг удаа ажиллуулна.
--  Data API-г асаахдаа анхдагч өргөн эрхийг (default grants) ӨГӨХГҮЙ.
--
--  Эрхийн зарчим
--    • Олон нийт (anonymous): хүснэгт рүү шууд хандах эрх огт байхгүй. Зөвхөн
--      submit_club_registration() функцээр бүртгэл НЭМНЭ, get_public_stats()
--      функцээр нэргүй нийлбэр тоо авна.
--    • Админ (admin_profiles-д бүртгэлтэй хэрэглэгч): харах, засах, устгах.
--    • Нэвтэрсэн боловч админ биш хэрэглэгч: юу ч харахгүй.
-- ============================================================================

begin;

create schema if not exists private;          -- API-аар гадагш харагдахгүй схем
revoke all on schema private from public;

-- ---------------------------------------------------------------------------
--  1. Хүснэгтүүд
-- ---------------------------------------------------------------------------

create sequence private.club_code_seq;

-- МШХ-2026-0001 хэлбэрийн дугаар. 9999-өөс давбал орон нь өөрөө нэмэгдэнэ.
create function private.next_club_code() returns text
language sql volatile set search_path = '' as $$
  select 'МШХ-' || to_char(now() at time zone 'Asia/Ulaanbaatar', 'YYYY') || '-' ||
         case when n < 10000 then lpad(n::text, 4, '0') else n::text end
  from (select nextval('private.club_code_seq') as n) s;
$$;

create table public.clubs (
  id              uuid primary key default gen_random_uuid(),
  club_code       text not null unique default private.next_club_code(),
  submission_id   uuid not null unique default gen_random_uuid(),  -- давхар илгээлтээс хамгаална
  aimag_city      text not null check (aimag_city in (
                    'Улаанбаатар','Архангай','Баян-Өлгий','Баянхонгор','Булган','Говь-Алтай',
                    'Говьсүмбэр','Дархан-Уул','Дорноговь','Дорнод','Дундговь','Завхан','Орхон',
                    'Өвөрхангай','Өмнөговь','Сүхбаатар','Сэлэнгэ','Төв','Увс','Ховд','Хөвсгөл','Хэнтий')),
  soum_district   text not null check (char_length(soum_district) between 1 and 80),
  club_name       text not null check (char_length(club_name) between 2 and 150),
  director_name   text not null check (char_length(director_name) between 2 and 120),
  phone           text not null check (phone ~ '^[1-9][0-9]{7}$'),
  phone_alt       text check (phone_alt ~ '^[1-9][0-9]{7}$'),
  address         text not null check (char_length(address) between 3 and 500),
  founded_year    smallint check (founded_year between 1900 and 2100),
  student_count   integer not null check (student_count between 1 and 20000),
  registered_by   text not null check (char_length(registered_by) between 2 and 120),
  registered_role text check (char_length(registered_role) <= 120),
  notes           text check (char_length(notes) <= 1000),
  created_at      timestamptz not null default now(),
  constraint clubs_ub_district check (
    aimag_city <> 'Улаанбаатар' or soum_district in (
      'Багануур','Багахангай','Баянгол','Баянзүрх','Налайх',
      'Сонгинохайрхан','Сүхбаатар','Хан-Уул','Чингэлтэй'))
);

create table public.club_teachers (
  id        bigint generated always as identity primary key,
  club_id   uuid not null references public.clubs(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 120),
  title     text not null check (char_length(title) between 1 and 80),      -- цол, эсвэл «Цолгүй»
  phone     text not null check (phone ~ '^[1-9][0-9]{7}$')
);

create table public.admin_profiles (
  user_id    uuid primary key references neon_auth."user"(id) on delete cascade,
  full_name  text not null,
  created_at timestamptz not null default now()
);

-- Нэг холболтоос хэт олон бүртгэл ирэхээс хамгаалах түр тэмдэглэл (1 хоног хадгална)
create table private.submission_log (
  ip_hash    text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
--  2. Индексүүд
-- ---------------------------------------------------------------------------

create index clubs_region_idx         on public.clubs (aimag_city, soum_district);
create index clubs_created_at_idx     on public.clubs (created_at desc);
create index club_teachers_club_idx   on public.club_teachers (club_id);
create index submission_log_idx       on private.submission_log (ip_hash, created_at);

-- ---------------------------------------------------------------------------
--  3. Туслах функцүүд
-- ---------------------------------------------------------------------------

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_profiles where user_id::text = (select auth.user_id()));
$$;

-- Илүү зайг цэвэрлэж, хоосон бол NULL болгоно
create function private.clean(value text) returns text
language sql immutable set search_path = '' as $$
  select nullif(btrim(regexp_replace(value, '\s+', ' ', 'g')), '');
$$;

create function private.check_payload(p jsonb) returns void
language plpgsql stable set search_path = '' as $$
begin
  if jsonb_typeof(p) is distinct from 'object'
     or jsonb_typeof(p->'teachers') is distinct from 'array' then
    raise exception 'Бүртгэлийн мэдээллийн бүтэц буруу байна.';
  end if;
  if jsonb_array_length(p->'teachers') not between 1 and 100 then
    raise exception 'Нэг клубт 1-ээс 100 хүртэл багш бүртгэнэ.';
  end if;
  if (p->>'founded_year')::int > extract(year from now() at time zone 'Asia/Ulaanbaatar') then
    raise exception 'Үйл ажиллагаа эхэлсэн он ирээдүйд байна.';
  end if;
end $$;

create function private.insert_teachers(p_club_id uuid, p jsonb) returns void
language sql volatile set search_path = '' as $$
  insert into public.club_teachers (club_id, full_name, title, phone)
  select p_club_id, private.clean(t.value->>'full_name'), private.clean(t.value->>'title'), t.value->>'phone'
  from jsonb_array_elements(p->'teachers') with ordinality t(value, n)
  order by t.n;
$$;

-- ---------------------------------------------------------------------------
--  4. Олон нийтэд нээлттэй хоёр функц
-- ---------------------------------------------------------------------------

-- Клуб, багш нарыг НЭГ гүйлгээгээр хадгална: алдаа гарвал юу ч хадгалагдахгүй.
create function public.submit_club_registration(p_submission_id uuid, p jsonb)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_club    public.clubs;
  v_headers json := nullif(current_setting('request.headers', true), '')::json;
  v_ip      text := coalesce(v_headers->>'cf-connecting-ip', v_headers->>'x-forwarded-for');
  v_hash    text := md5(v_ip);
begin
  if p_submission_id is null then
    raise exception 'Бүртгэлийн мэдээллийн бүтэц буруу байна.';
  end if;

  -- Холболт тасарч дахин илгээсэн бол шинээр үүсгэхгүй, өмнөх дугаарыг буцаана
  select * into v_club from public.clubs where submission_id = p_submission_id;
  if found then
    return jsonb_build_object('club_code', v_club.club_code, 'created_at', v_club.created_at);
  end if;

  -- Нийт урсгалын хязгаар: автомат програм санг дүүргэхээс хамгаална
  if (select count(*) from public.clubs where created_at > now() - interval '1 hour') >= 300 then
    raise exception 'Одоогоор хэт олон бүртгэл ирж байна. Нэг цагийн дараа дахин илгээнэ үү.';
  end if;

  if v_hash is not null then
    delete from private.submission_log where created_at < now() - interval '1 day';
    if (select count(*) from private.submission_log
         where ip_hash = v_hash and created_at > now() - interval '1 hour') >= 20 then
      raise exception 'Энэ холболтоос хэт олон бүртгэл ирлээ. Нэг цагийн дараа дахин илгээнэ үү.';
    end if;
    insert into private.submission_log (ip_hash) values (v_hash);
  end if;

  perform private.check_payload(p);

  insert into public.clubs (submission_id, aimag_city, soum_district, club_name, director_name,
                            phone, phone_alt, address, founded_year, student_count, registered_by, registered_role, notes)
  values (p_submission_id, p->>'aimag_city', private.clean(p->>'soum_district'),
          private.clean(p->>'club_name'), private.clean(p->>'director_name'),
          p->>'phone', nullif(p->>'phone_alt', ''), private.clean(p->>'address'),
          (p->>'founded_year')::smallint, (p->>'student_count')::int, private.clean(p->>'registered_by'),
          private.clean(p->>'registered_role'), nullif(btrim(p->>'notes'), ''))
  returning * into v_club;

  perform private.insert_teachers(v_club.id, p);

  return jsonb_build_object('club_code', v_club.club_code, 'created_at', v_club.created_at);
end $$;

-- Зөвхөн нийлбэр тоо. Нэр, утас зэрэг хувийн мэдээлэл буцаахгүй.
create function public.get_public_stats() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'clubs',     coalesce(sum(n), 0),
    'students',  coalesce(sum(students), 0),
    'by_region', coalesce(jsonb_object_agg(aimag_city, n), '{}'))
  from (select aimag_city, count(*) n, sum(student_count) students
          from public.clubs group by aimag_city) r;
$$;

-- ---------------------------------------------------------------------------
--  5. Админы засвар (дуудагчийн өөрийн эрхээр, RLS дор ажиллана)
-- ---------------------------------------------------------------------------

create function public.admin_update_club(p_club_id uuid, p jsonb) returns void
language plpgsql volatile security invoker set search_path = '' as $$
begin
  perform private.check_payload(p);

  update public.clubs set
    aimag_city = p->>'aimag_city',            soum_district = private.clean(p->>'soum_district'),
    club_name = private.clean(p->>'club_name'), director_name = private.clean(p->>'director_name'),
    phone = p->>'phone',                      phone_alt = nullif(p->>'phone_alt', ''),
    address = private.clean(p->>'address'),   founded_year = (p->>'founded_year')::smallint,
    student_count = (p->>'student_count')::int,
    registered_by = private.clean(p->>'registered_by'),
    registered_role = private.clean(p->>'registered_role'),
    notes = nullif(btrim(p->>'notes'), '')
  where id = p_club_id;
  if not found then
    raise exception 'Клуб олдсонгүй эсвэл засах эрх байхгүй байна.';
  end if;

  delete from public.club_teachers where club_id = p_club_id;
  perform private.insert_teachers(p_club_id, p);
end $$;

-- ---------------------------------------------------------------------------
--  6. Row Level Security
-- ---------------------------------------------------------------------------

alter table public.clubs           enable row level security;
alter table public.club_teachers   enable row level security;
alter table public.admin_profiles  enable row level security;
alter table private.submission_log enable row level security;

create policy "Админ клубыг удирдана" on public.clubs
  for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Админ багш нарыг удирдана" on public.club_teachers
  for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Өөрийн админ эрхийг шалгана" on public.admin_profiles
  for select to authenticated using (user_id::text = (select auth.user_id()));

-- ---------------------------------------------------------------------------
--  7. Эрх олголт (өгөгдмөл эрхийг эхлээд хурааж, хэрэгтэйг нь л олгоно)
-- ---------------------------------------------------------------------------

revoke all on public.clubs, public.club_teachers, public.admin_profiles
  from public, anonymous, authenticated;
revoke all on all functions in schema private from public, anonymous, authenticated;
revoke all on function public.submit_club_registration(uuid, jsonb), public.get_public_stats(),
  public.admin_update_club(uuid, jsonb) from public, anonymous, authenticated;

grant execute on function public.submit_club_registration(uuid, jsonb), public.get_public_stats()
  to anonymous, authenticated;

grant usage on schema private to authenticated;
grant execute on function private.is_admin(), private.clean(text), private.check_payload(jsonb),
  private.insert_teachers(uuid, jsonb) to authenticated;
grant execute on function public.admin_update_club(uuid, jsonb) to authenticated;
grant select, delete on public.clubs to authenticated;
-- club_code, created_at-ийг админ ч гараар өөрчлөхгүй
grant update (aimag_city, soum_district, club_name, director_name, phone, phone_alt, address,
              founded_year, student_count, registered_by, registered_role, notes) on public.clubs to authenticated;
grant select, insert, update, delete on public.club_teachers to authenticated;
grant select on public.admin_profiles to authenticated;

commit;

-- ============================================================================
--  АДМИН НЭМЭХ
--  1) Neon Console → Auth → Users дээр хэрэглэгч үүсгэнэ (и-мэйл, нэр).
--  2) Доорх командын и-мэйл, нэрийг сольж ажиллуулна.
--  3) Тэр хүн сайтын «Админ нэвтрэх» → «Нууц үг тохируулах» хэсгээс нууц үгээ өөрөө үүсгэнэ.
-- ----------------------------------------------------------------------------
--  insert into public.admin_profiles (user_id, full_name)
--  select id, 'Админы нэр' from neon_auth."user" where email = 'admin@example.mn';
-- ============================================================================
