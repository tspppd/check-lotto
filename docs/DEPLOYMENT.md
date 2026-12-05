# Branch และ Environment

```
feature/* ──PR──▶ dev ──PR──▶ staging ──PR──▶ release
                   │            │               │
              Vercel Preview  Vercel Preview  Vercel Production
              Neon: dev       Neon: staging   Neon: production (main)
```

| Branch | ใช้ทำอะไร | Vercel | Neon branch | Migration |
|---|---|---|---|---|
| `dev` | พัฒนาประจำวัน | Preview | `dev` | `npm run db:migrate` บนเครื่อง |
| `staging` | ทดสอบก่อนขึ้นจริง | Preview (โดเมน staging) | `staging` | GitHub Actions (`migrate deploy`) |
| `release` | ระบบจริง | **Production** | `main` | GitHub Actions (`migrate deploy`) |

ขึ้น production = เปิด PR จาก `staging` → `release` แล้ว merge ห้าม push ตรงเข้า `release`

## 1. Neon — แยกฐานข้อมูลแต่ละ environment

Neon Console → โปรเจ็คนี้ → **Branches**

1. `main` = production (branch เริ่มต้นที่มีอยู่แล้ว)
2. **Create branch** `staging` จาก `main`
3. **Create branch** `dev` จาก `main` แล้วเอา connection string ไปใส่ `.env` บนเครื่อง

แต่ละ branch มี connection string 2 แบบ ให้ดูที่ **Connect**:
- `DATABASE_URL` = **Pooled** (ชื่อ host มี `-pooler`) ใช้ในแอป
- `DIRECT_URL` = ปิด Pooled ใช้ตอน migrate

หลังสร้าง branch ใหม่ ให้รัน `npm run db:backfill -- 2015 2026` กับ DB นั้นครั้งเดียว (หรือสร้าง branch จาก DB ที่ backfill แล้ว ข้อมูลจะติดมาด้วย)

## 2. Vercel — โปรเจ็คเดียว แยก env ตาม branch

1. Import repo จาก GitHub (Framework: Next.js ระบบตรวจให้เอง)
2. **Settings → Environments → Production → Branch Tracking** ตั้งเป็น `release`
3. **Settings → Environments → Create Environment** ชื่อ `staging` ผูกกับ branch `staging` (custom environment ต้องใช้แพ็กเกจ Pro; ถ้าใช้ Hobby ให้ใช้ Preview + "Branch-specific" env ของ branch `staging` แทน)
4. **Settings → Environment Variables**

| ตัวแปร | Production | staging | Preview (dev / อื่น ๆ) |
|---|---|---|---|
| `DATABASE_URL` | Neon `main` pooled | Neon `staging` pooled | Neon `dev` pooled |
| `CRON_SECRET` | สุ่มใหม่ (`openssl rand -hex 32`) | — | — |

ไม่ต้องใส่ `DIRECT_URL` ใน Vercel เพราะแอปไม่ได้ใช้ตอนรัน ใช้แค่ตอน migrate ซึ่งทำใน GitHub Actions

ใส่ผ่าน CLI ได้ (ใส่แบบ `--sensitive` เพื่อไม่ให้ใครเปิดดูค่าได้อีก):

```bash
# printf %s ตัดบรรทัดใหม่ทิ้ง (ถ้ามี newline ต่อท้าย Vercel จะ build ไม่ผ่าน: INVALID_CRON_SECRET)
printf %s "$(openssl rand -hex 32)" | vercel env add CRON_SECRET production --sensitive
vercel env add DATABASE_URL production --sensitive        # วาง Neon main (pooled)
vercel env add DATABASE_URL preview staging --sensitive   # วาง Neon staging (pooled) — ต้องเชื่อม Git ก่อน
vercel env add DATABASE_URL preview --sensitive           # วาง Neon dev (pooled)
```

### CRON_SECRET ทำงานอย่างไร

- ถ้าโปรเจ็คมีตัวแปร `CRON_SECRET` Vercel จะแนบ header `Authorization: Bearer <CRON_SECRET>` ให้เองทุกครั้งที่เรียก cron
- `/api/cron/sync` ตรวจ header นี้ ถ้าไม่ตรงตอบ 401 กันคนนอกยิง endpoint
- ค่าเป็นอะไรก็ได้ที่สุ่มและยาวพอ (แนะนำ 32 ไบต์ hex) ไม่ต้องจำ ไม่ต้องใส่ใน `.env` บนเครื่อง ยกเว้นจะทดสอบ cron เอง
- Vercel Cron (`vercel.json`) ทำงานเฉพาะ production deployment จึงใส่แค่ Production
- ทดสอบหลัง deploy: Vercel → Project → **Settings → Cron Jobs → Run** แล้วดู log ว่าได้ `{"date": "...", "saved": true}`

## 3. GitHub — Environments สำหรับ migration

Repo → **Settings → Environments**

- `staging`: secret `DIRECT_URL` = Neon `staging` direct
- `production`: secret `DIRECT_URL` = Neon `main` direct และเปิด **Required reviewers** เพื่อให้คนกดอนุมัติก่อน migrate production

**Settings → Branches**: ตั้ง branch protection ให้ `staging` และ `release` (ต้องผ่าน PR + CI check `test`)

## ข้อควรระวังเรื่อง migration

Vercel deploy และ GitHub Actions migrate ทำงานพร้อมกัน จึงควรเขียน migration แบบที่โค้ดเก่ายังใช้ได้ (เพิ่มคอลัมน์ให้มีค่า default หรือ nullable, ยังไม่ลบคอลัมน์ที่โค้ดเก่าใช้) ถ้าต้องลบ ให้แยกเป็นสองรอบ release
