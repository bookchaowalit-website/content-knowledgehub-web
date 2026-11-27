# 01 — Business process (As-Is / To-Be)

content-knowledgehub-web คือห้องอ่านความรู้ของ owner (knowledgehub.bookchaowalit.com): ชั้นสาธารณะ 4 ชั้น (diary, knowledge, docs, ideas) จากไฟล์ MDX ในรีโป พร้อม MCP endpoint อ่านอย่างเดียว และ `/private` สำหรับ owner ที่อ่านเอกสารส่วนตัวสดจาก platform-knowledge-api หลัง Cloudflare Access

Last reviewed: 2026-11-28 · commit `103c3a4`

## As-Is (จากโค้ดวันนี้)

```mermaid
flowchart LR
  AUTHOR["owner/AI แก้ content/*.mdx"] --> REVIEW["owner ตรวจและอนุมัติฉบับสุดท้าย (publication-policy; แก้ฉบับที่อนุมัติแล้วต้องตรวจซ้ำ)"]
  REVIEW --> PUSH["push / PR"]
  PUSH --> CI["CI: lint, typecheck, tests, build, security scan (ไม่ deploy)"]
  REVIEW -.->|"deploy: Vercel CLI หรือ Git link [ต้องยืนยัน]"| DEPLOY["Vercel production"]
  DEPLOY -->|"deployment_status success หรือสั่งเอง (ไม่รอ CI)"| SMOKE["deploy-smoke ตรวจ /api/health เทียบ commit"]
  READER["ผู้อ่านสาธารณะ"] --> HOME["/ index: filter shelf + ค้นหา title/body/tag"]
  DEPLOY --> HOME
  HOME --> ENTRY["/shelf/slug: หน้าอ่านจาก MDX ในรีโป (render ตามคำขอ เพราะอ่าน searchParams)"]
  MCP["JSON-RPC client (curl/สคริปต์)"] --> RPC["POST /api/mcp (MCP บางส่วน: initialize, tools/list, tools/call; result เป็นข้อมูลตรง ไม่ใช่ content array; ไม่มี streaming/session)"]
  RPC --> CONTENT["อ่านไฟล์ content ชุดเดียวกัน"]
  RPC -->|"input/method ผิด"| RPCERR["JSON-RPC error"]
  OWNER["owner"] --> CF["Cloudflare Access ที่ /private"]
  CF --> JWT{"verifyAccess: JWT RS256, iss, aud, exp, อีเมลอยู่ใน allowlist?"}
  JWT -->|"no, หรือ config ไม่ครบ, path ไม่ปลอดภัย, space ไม่รู้จัก"| NF["404 ไม่ติดต่อ API"]
  JWT -->|yes| TOKEN["mint token knowledge:read อายุ 60 วินาที (key ของแอป)"]
  TOKEN --> STORE["GET knowledge-api /api/v1/store/... (no-store)"]
  STORE --> VIEW["เรนเดอร์ folder / markdown / text / image; อื่นๆ เป็น download (/private/raw)"]
  ENTRY -->|error| SENTRY["Sentry (ถ้ามี DSN; beforeSend ลบ request/user/breadcrumbs/extra, เก็บเฉพาะ contexts ของแพลตฟอร์ม, ตัด ?query/#hash ในข้อความ/ชื่อไฟล์/transaction)"]
```

Sources: `lib/private.ts`, `app/private/owner.ts`, `app/private/[space]/[[...path]]/page.tsx`, `app/private/raw/[space]/[...path]/route.ts`, `lib/mcp.ts`, `app/api/mcp/route.ts`, `app/api/health/route.ts`, `lib/mdx.ts`, `components/hub-views.tsx`, `.github/workflows/deploy-smoke.yml`, `components/mcp-docs.tsx`, `content/docs/publication-policy.mdx`, `lib/sentry.ts`, `PRODUCT.md`, `README.md`

หมายเหตุ: `PRODUCT.md` (2026-11-03) ระบุว่า push เข้า main ไม่ deploy (Vercel Git link ชี้ชื่อรีโปเก่า) ขณะที่มี workflow deploy-smoke ที่ทำงานตาม deployment status: สถานะจริงของ Git deploy ตอนนี้ [ต้องยืนยัน]; ไม่มีการ sync เนื้อหาสาธารณะจาก knowledge store (curate มือในรีโป)

## To-Be (specs/002-private-shelf/spec.md)

SPEC-002 ("one docs URL") กำหนดให้ `/private` แสดง private space ของ knowledge store หลัง Cloudflare Access โดยตรวจ JWT ซ้ำในแอปและใช้ token read อายุ 60 วินาที; As-Is แสดงเฉพาะ space ที่ตั้งใน `KNOWLEDGE_HUB_PRIVATE_SPACES` (space อื่นได้ 404, AC-02) ไม่ใช่ทุก space โดยอัตโนมัติ ส่วนที่เหลือตรงกับแผนภาพ As-Is ส่วนที่ spec ระบุเป็นงานต่อ: การเลิกใช้ solo-web `/knowledge`

```mermaid
flowchart LR
  OWNER["owner"] --> CF["Cloudflare Access ที่ /private"]
  CF --> JWT{"ตรวจ Access JWT ซ้ำในแอป"}
  JWT -->|no| NF["404"]
  JWT -->|yes| TOKEN["token knowledge:read 60 วินาที"]
  TOKEN --> STORE["อ่านสดจาก knowledge-api store (เฉพาะ space ที่ตั้งค่าไว้)"]
  STORE --> VIEW["browse folder, render markdown/text/image, download"]
```

Sources: `specs/002-private-shelf/spec.md`

## Gap

| ID | As-Is → To-Be | Status | Owner | Evidence |
|---|---|---|---|---|
| G1 | /private อ่านจาก knowledge store หลัง Access + JWT ซ้ำ → ตาม SPEC-002 AC-01..AC-07 | done | claude | `specs/002-private-shelf/spec.md` (implemented; live 2026-11-03), `tests/private.test.mjs` |
| G2 | solo-web `/knowledge` ยังอยู่ → เลิกใช้ (spec ระบุเป็น follow-up นอกขอบเขต) | todo | owner | `specs/002-private-shelf/spec.md` §2 Out of scope |
| G3 | ไม่มีการวัดผลหรือ analytics event และไม่มี KPI baseline → วัดตามแผน KPI | decide | owner | `docs/measurement/KPI-PLAN.md`; `PRODUCT.md` |
| G4 | PRODUCT.md ว่า push main ไม่ deploy → ผูก Vercel Git ให้ push main deploy ตามที่ deploy-smoke สมมติ | decide | owner | `PRODUCT.md` §Current state (D9); `.github/workflows/deploy-smoke.yml` |

## Open questions

- Production รัน commit ล่าสุดของ main หรือไม่ (ตรวจที่ `/api/health`)
