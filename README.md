# Монгол Улсын Шатрын Клубуудын Бүртгэл

## VS Code дээр шууд үзэх

1. Zip-ийг задлаад VS Code дээр **File → Open Folder** дарж энэ хавтсыг нээнэ.
2. **Live Server** (Ritwick Dey) өргөтгөлийг суулгана. VS Code өөрөө санал болгоно.
3. `index.html` дээр баруун товч дарж **Open with Live Server** сонгоно, эсвэл доод баруун буланд **Go Live** дарна.

Сайт жинхэнэ өгөгдлийн сантай холбогдсон: Live Server дээр илгээсэн бүртгэл ч санд хадгалагдана.
Зөвхөн туршиж үзэх бол `config.js` доторх хоёр хаягийг түр хоосон болгоно.

`index.html`-ийг давхар дарж нээвэл ажиллахгүй. Заавал Live Server-ээр нээнэ.

## Файлууд

```
index.html, assets/   бэлэн сайт (source-оос автоматаар үүснэ, гараар бүү зас)
config.js             өгөгдлийн сангийн холболт
database/schema.sql   өгөгдлийн сангийн бүтэц, эрхийн дүрэм
database/remove.sql   бүртгэлийн хүснэгтүүдийг бүрэн хасах (өгөгдөл устна)
source/               засварлах эх код (React, TypeScript, Tailwind CSS)
```

## Загвар, бичвэрийг засах

[Node.js 22+](https://nodejs.org) суулгаад VS Code-ийн терминалд:

```bash
cd source
npm install
npm run dev      # засвар хадгалах бүрд хөтөч дээр шууд харагдана
npm run build    # index.html, assets/-ийг шинэчилнэ: байршуулахын өмнө заавал
```

| Юуг засах | Файл |
|---|---|
| Нүүрний гарчиг, танилцуулга | `source/src/features/home/Hero.tsx` |
| Маягтын талбарууд | `source/src/features/registration/fields.tsx` |
| Алхмын нэр, гарчиг | `source/src/features/registration/Registration.tsx` |
| Багшийн цолны жагсаалт | `source/src/config/titles.ts` |
| Аймаг, сум, дүүрэг | `source/src/config/regions.ts` |
| Өнгө, фонт, товч | `source/src/index.css` |
| Лого | `source/src/assets/logo.svg` |

## Өгөгдлийн сан (Neon)

Сан нь [console.neon.tech](https://console.neon.tech) дээрх `mcf` төсөлд байна.

**Админ нэмэх**

1. Neon Console → **Auth → Users** хэсэгт хэрэглэгч үүсгэнэ (и-мэйл, нэр).
2. **SQL Editor** дээр эрх олгоно:

```sql
insert into public.admin_profiles (user_id, full_name)
select id, 'Админы нэр' from neon_auth."user" where email = 'admin@example.mn';
```

3. Тэр хүн сайтын **Админ нэвтрэх → Нууц үг тохируулах, сэргээх** хэсэгт и-мэйлээ бичиж, ирсэн кодоор нууц үгээ өөрөө үүсгэнэ.

**Эрх хасах:** `delete from public.admin_profiles where user_id = (select id from neon_auth."user" where email = '...');`

Админаар Chrome эсвэл Edge хөтчөөр, нууц горимгүй нэвтэрнэ. Safari нэвтрэлтийг хаадаг.
Клуб бүртгүүлэхэд ямар ч хөтөч болно.

## Байршуулах

GitHub репозиторийн **Settings → Pages** дээр *Deploy from a branch*, `main`, `/ (root)` сонгоно.
Код өөрчилсөн бол `npm run build` хийгээд түлхэнэ.

## Аюулгүй байдал

- Олон нийтэд хүснэгт рүү шууд хандах эрх байхгүй. Бүртгэл `submit_club_registration()` функцээр л орно.
- Нүүрний тоо `get_public_stats()`-аас ирнэ. Зөвхөн нийлбэр тоо буцаана, нэр, утас буцаахгүй.
- Гаднын хүн өөрөө хэрэглэгч үүсгэх боломжгүй (sign-up хаалттай).
- Харах, засах, устгах, татах эрх зөвхөн `admin_profiles`-д байгаа хэрэглэгчид бий (RLS).
- Автомат програм санг дүүргэхээс сэргийлж нийт цагт 300 хүртэл бүртгэл авна (`schema.sql`-ийн `>= 300`).
- `npm audit` нь `xlsx` сангийн **файл унших** хэсгийн эмзэг байдлыг мэдээлнэ. Энэ апп Excel файл зөвхөн **үүсгэдэг**.
