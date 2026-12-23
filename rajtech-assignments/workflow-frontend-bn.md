# ColdChain Pro — ফ্রন্টএন্ড ওয়ার্কফ্লো (বাংলা)

> এই ডকুমেন্টে ব্যাখ্যা করা হয়েছে ColdChain Pro-এর **operations console** ব্রাউজারে কীভাবে কাজ করে — ব্যবহারকারীর ক্লিক থেকে শুরু করে Next.js route, React component, hook, service, HTTP boundary এবং backend API পর্যন্ত পুরো পথ। ব্যাকএন্ডের transaction, database lock, Redis cache, mail ও state transition-এর বিস্তারিত জানতে দেখুন [ব্যাকএন্ড ওয়ার্কফ্লো](./workflow-backend-bn.md)।
>
> **ভাষার নিয়ম:** সব ব্যাখ্যা বাংলায় লেখা হয়েছে। ফ্রেমওয়ার্কের নাম, ফাইলের পথ, endpoint, HTTP header, enum মান, কমান্ড ও কোড-নাম আসল ইংরেজি রূপেই রাখা হয়েছে এবং প্রথম ব্যবহারে বাংলা অর্থ দেওয়া হয়েছে।
>
> **ডায়াগ্রামের নিয়ম:** প্রতিটি ডায়াগ্রাম Mermaid কোড ব্লকে দেওয়া। প্রতিটির নিচে “ধাপে ধাপে” অংশে বাংলা ব্যাখ্যা আছে, যাতে ডায়াগ্রাম রেন্ডার না হলেও ফ্লো বোঝা যায়।
>
> **একটি গুরুত্বপূর্ণ পার্থক্য:** `pallet` হলো কার্গো রাখার একক বা ট্রাকের একটি স্লট; আর `palette` হলো রঙের তালিকা (colour palette) অথবা `Ctrl+K` দিয়ে খোলা search window (command palette)। দুটি শব্দ আলাদা এবং এই ডকুমেন্টে দুটিই ব্যাখ্যা করা হয়েছে।

এই দুই ডকুমেন্টে একই উদাহরণ বারবার ব্যবহৃত হয়েছে: seed ডেটার সরলীকৃত রূপ — `TRUCK-001`-এর ক্যাপাসিটি ১০, তাপমাত্রা জোন `-25..-15°C`, রুট Dhaka → Chattogram, এবং এতে `SHIP-SEED-1001`-এর ৮টি প্যালেট বরাদ্দ। পরে `COOLING_FAILURE` ঘটলে ট্রাকটি `OUT_OF_SERVICE` হয় এবং `TRUCK-003` (ক্যাপাসিটি ১২, `-25..-15°C`, Dhaka → Chattogram, `AVAILABLE`) দিয়ে ৮টি প্যালেটের রেসকিউ প্রস্তাব তৈরি হয়।

---

## ১. এক নজরে ফ্রন্টএন্ডের ভূমিকা

ColdChain Pro-এর ফ্রন্টএন্ড হলো একটি **Next.js operations console**। এর কাজ হলো:

- ব্যবহারকারীকে dashboard, truck, booking, emergency, rescue plan ও audit log-এর screen দেখানো।
- ফর্ম ও ইনপুট নেওয়া, ব্যবহারকারীর কাজের সময় loading/pending অবস্থা দেখানো এবং সফল বা ব্যর্থ ফলাফল পরিষ্কারভাবে দেখানো।
- সব ডেটা আসল backend API থেকে আনা এবং সব পরিবর্তন আসল API-তে পাঠানো। কোনো fake success বা মিথ্যা সফল অবস্থা নেই।
- server-এর দেওয়া capacity, eligibility, score, completeness বা allocation নিজে থেকে বানিয়ে না নেওয়া — সেগুলো UI-তে শুধু দেখানো হয়।

ফ্রন্টএন্ড **security boundary নয়**। এই প্রজেক্টে authentication বা login নেই; ব্যবহারকারীর দেওয়া dispatcher-এর নাম শুধু audit attribution-এর জন্য ব্যবহৃত হয়। capacity, temperature, idempotency ও rescue-এর সব নিয়ম backend ও PostgreSQL-এ প্রয়োগ হয়। UI যদি ভুল বা বদলে দেওয়া মান পাঠায়, backend সেগুলো বিশ্বাস করে না।

```mermaid
flowchart LR
  U["ব্যবহারকারী / Dispatcher"] --> B["ব্রাউজার"]
  B --> N["Next.js অ্যাপ — App Router + React"]

  subgraph FE["frontend/src"]
    R["app/ — route entry"] --> P["components/pages — screen"]
    P --> H["hooks/useX — state ও query"]
    H --> S["services/domain — API wrapper"]
    S --> X["services/http — Axios"]
    ST["store/ — Zustand UI state"] --> P
  end

  N --> R
  X -->|"HTTP JSON — /api/v1"| API["Express API — backend"]
  API --> DB[("PostgreSQL — authoritative state")]
  API --> RC[("Redis Stack — read-only GET cache")]
  API --> MH[("MailHog — best-effort email")]
  API -.->|"JSON response"| X
```

**ধাপে ধাপে:**

1. ব্যবহারকারী ব্রাউজারে একটি URL খোলেন বা কোনো বাটনে ক্লিক করেন।
2. Next.js App Router `frontend/src/app/`-এর সঠিক route entry বেছে নেয় এবং সেটি `components/pages/`-এর page component রেন্ডার করে।
3. page component দরকারি data-এর জন্য `hooks/useX/`-এর hook ব্যবহার করে; hook `services/<domain>/`-এর typed service ডাকে।
4. কেবল `services/http` Axios দিয়ে `http://localhost:4000/api/v1`-তে অনুরোধ পাঠায়। component বা page কখনো সরাসরি Axios/fetch ব্যবহার করে না।
5. Express backend অনুরোধটি নিয়ে PostgreSQL, Redis read cache ও MailHog-এর সঙ্গে কাজ করে এবং JSON উত্তর ফেরত দেয়।
6. Frontend সেই response দেখায় অথবা error হলে পরিষ্কার বার্তা দেখায়। সফল mutation-এর পর সংশ্লিষ্ট TanStack Query ডেটা আবার আনা হয়, যাতে screen-এ তাজা server state দেখা যায়।

---

## ২. টেক স্ট্যাক ও প্রতিটি অংশের ভূমিকা

| প্রযুক্তি / টার্ম                                            | বাংলা ব্যাখ্যা                                                                                                                            | এই প্রজেক্টে কোথায় কাজ করে                                                             |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| **Next.js (App Router)**                                 | React-ভিত্তিক full-stack framework; ফোল্ডার-ভিত্তিক রাউটিং, layout ও server/client component-এর নিয়ম দেয়। এখানে এটি শুধু frontend app চালায়। | `frontend/src/app/`-এর route entry, `layout.tsx`, page rendering ও Docker build      |
| **React 19**                                             | UI-কে ছোট ছোট component হিসেবে গঠনের লাইব্রেরি; state বা prop বদলালে component পুনরায় রেন্ডার হয়।                                          | `atoms` থেকে `pages` পর্যন্ত সব screen                                                 |
| **TypeScript (strict)**                                  | JavaScript-এর সঙ্গে static type যোগ করে; strict mode ভুল type ধরে এবং `any` নিষিদ্ধ।                                                       | সব `.ts`/`.tsx` ফাইল, API type ও form schema                                         |
| **Server Component**                                     | Next.js-এ ডিফল্টভাবে server-এ রেন্ডার হওয়া component; ব্রাউজারের hook বা local state ব্যবহার করে না।                                        | static/marketing অংশ ও route shell-এর ডিফল্ট রূপ                                       |
| **Client Component (`"use client"`)**                    | ব্রাউজারে ইন্টারঅ্যাকটিভ হতে যে component-এ hook, TanStack Query, form বা browser API লাগে।                                                | `providers.tsx`, data-driven operations page ও interactive form                      |
| **Tailwind CSS v4**                                      | utility class দিয়ে দ্রুত styling করার CSS framework; এখানে design token থেকে তৈরি ক্লাস ব্যবহার করা হয়।                                     | `src/styles/globals.css`-এর `@theme` ও সব component                                  |
| **Design tokens**                                        | রঙ, spacing, font, radius, shadow ইত্যাদির কেন্দ্রীভূত নামযুক্ত মান; এক জায়গায় বদলালে পুরো UI বদলায়।                                           | `src/styles/tokens/` ও Tailwind utilities                                            |
| **Base UI (`@base-ui/react`) + `cmdk` + `lucide-react`** | Accessible interactive primitive, command-menu/search primitive ও icon set।                                                             | atom/molecule component, global search palette, icon বাটন                            |
| **Recharts**                                             | React-এর জন্য chart library; dashboard-এ temperature distribution donut দেখাতে ব্যবহৃত হয়।                                                 | `Dashboard` chart component                                                          |
| **TanStack Query**                                       | Server data-এর cache, query, mutation, refetch ও invalidation সামলানোর library।                                                         | `hooks/useX/`-এর `useQuery`/`useMutation`                                            |
| **Zustand**                                              | ছোট shared global UI state রাখার lightweight store; server list/detail এখানে রাখা হয় না।                                                | `store/alerts` (alert badge count), `store/commandPalette` (search palette খোলা/বন্ধ) |
| **react-hook-form + Zod**                                | ফর্মের ইনপুট ও error state সামলানো এবং submit-এর আগে schema দিয়ে যাচাই করার জোড়া।                                                         | truck, booking, emergency ও decision ফর্ম                                             |
| **Axios**                                                | HTTP client; শুধু `services/http`-তে ব্যবহৃত হয়, যাতে নেটওয়ার্ক সীমা এক জায়গায় থাকে।                                                         | `services/http/http.config.ts`, `http.service.ts`                                    |
| **Vitest + Testing Library + user-event**                | unit/component/page test চালানো এবং ব্যবহারকারীর ক্লিক-টাইপের মতো আচরণ অনুকরণ করার টুল।                                                     | page, hook, service, component ও store test                                          |
| **pnpm**                                                 | দ্রুত ও deterministic dependency manager; script চালানোর কমান্ড দেয়।                                                                       | `pnpm dev`, `pnpm build`, `pnpm test`, `pnpm check`                                  |
| **ESLint + Prettier**                                    | কোডের ভুল/ঝুঁকি ধরা ও কোড ফরম্যাট একরকম রাখার টুল।                                                                                           | `pnpm lint`, `pnpm format:check`                                                     |
| **Docker Compose**                                       | এক কমান্ডে frontend, backend, PostgreSQL, Redis, MailHog ও pgAdmin চালানোর orchestration।                                                | রুট `docker-compose.yml`, `frontend/Dockerfile`                                       |

---

## ৩. ফোল্ডার, স্তর ও নির্ভরতার দিক

ফ্রন্টএন্ডের সবচেয়ে গুরুত্বপূর্ণ স্থাপত্বিক নিয়ম হলো **একমুখী নির্ভরতা**। নিচের স্তর উপরের স্তরের কথা জানে না। অর্থাৎ `atoms` কখনো `molecules` বা `pages` import করে না।

```text
frontend/src/
├── app/                  Next.js route entry — পাতলা entry, page component import করে
├── components/
│   ├── atoms/            একক visual উপাদান — Button, Input, Badge, Icon, Table, Skeleton ইত্যাদি
│   ├── molecules/        কয়েকটি atom মিলে গঠিত অংশ — Field, FormField, GlobalSearch, Empty
│   ├── organisms/        বড় page section — DataTable ইত্যাদি
│   ├── templates/        layout shell — MainLayout, Dialog, Modal, ErrorView, ConfirmDialog
│   └── pages/            screen-specific folder — operations ও marketing page
├── hooks/                ব্যবহারযোগ্য stateful logic ও screen data/state hook (useX/)
├── services/             ডোমেইন API wrapper; শুধু services/http নেটওয়ার্কে যায়
├── store/                ছোট shared global UI state-এর Zustand store
├── styles/               design token ও globals.css
├── config/               env.ts — NEXT_PUBLIC_* env Zod দিয়ে একবার parse
├── utils/                pure helper — ClassNames, Format, Status, Location, Idempotency
└── test/                 Vitest setup ও render helper
```

### কোন স্তর কী করে, কী করে না

| স্তর             | দায়িত্ব                                                        | যা কখনো করে না                            |
| --------------- | ------------------------------------------------------------- | ----------------------------------------- |
| `styles/tokens` | রঙ, spacing, type, radius, shadow, motion ও breakpoint-এর মান | কোনো component বা API জানে না             |
| `atoms`         | একটি visual একক, যেমন বাটন বা ব্যাজ                            | app state, API বা উপরের স্তর import করে না |
| `molecules`     | কয়েকটি atom-এর ব্যবহারযোগ্য সমন্বয়                               | সরাসরি network বা page import করে না      |
| `organisms`     | বড় section, যেমন sortable/paginated table                     | page/template import বা HTTP করে না       |
| `templates`     | page-এর বাইরের shell ও Dialog/Modal-এর মতো কাঠামো             | data fetch করে না                         |
| `pages`         | screen state, hook, page-specific `X.Services.ts`, `Parts/`   | অন্য কোনো page import করে না               |
| `hooks`         | data/state/mutation ও query invalidation; JSX ফেরত দেয় না     | সরাসরি `services/http` ডাকে না            |
| `services`      | API path, type ও envelope পার্স করা                            | React, JSX, hook বা store import করে না   |
| `store`         | shared UI state                                               | server list/detail বা API call রাখে না    |
| `http`          | একমাত্র Axios boundary, base URL, timeout, error normalization | component বা UI জানে না                   |

```mermaid
flowchart TB
  subgraph UI["উপস্থাপনার স্তর — import শুধু নিচের দিকে"]
    P["pages — screen"] --> T["templates — shell"]
    T --> O["organisms — section"]
    O --> M["molecules — সমন্বয়"]
    M --> A["atoms — একক উপাদান"]
  end

  subgraph SUPPORT["সহায়ক অংশ"]
    HK["hooks/useX — query ও state"] --> SV["services/domain — API wrapper"]
    SV --> HT["services/http — Axios"]
    ZS["Zustand store — shared UI"] --> P
    UTL["utils — pure helper"] --> P
    TOK["styles/tokens — ডিজাইন মান"] --> A
  end

  P --> HK
  HT -->|"/api/v1 অনুরোধ"| API["Express API"]
```

**ধাপে ধাপে:**

1. উপরের দিকের page নিচের দিকের template, organism, molecule ও atom-এর ওপর নির্ভর করে; উল্টো দিকে কেউ উপরের স্তর import করে না।
2. `pages` data আনার জন্য `hooks` ডাকে; hook domain service ডাকে; domain service শুধু `services/http`-এর মাধ্যমে backend-এ যায়।
3. `store` শুধু sidebar ও navbar-এর মতো জায়গায় শেয়ার করা ছোট UI মান রাখে; server-এর truck/booking তালিকা এখানে রাখা হয় না।
4. `utils` শুধু pure ফাংশন; এটি কোনো UI component বা service-কে import করে না।

প্রতিটি ফোল্ডারে `index.ts` **barrel** থাকে, যাতে বাইরের স্তর একটি পরিচিত entry point দিয়ে import করতে পারে। Params-এর মতো বাইরের ফোল্ডার থেকে import সাধারণত `@/` alias দিয়ে করা হয়, আর একই ফোল্ডারের ভেতরে relative import থাকে। নতুন component/ফাইলের নামের ধরন হলো `X.Component.tsx`, `X.Layout.tsx`, `X.Types.ts`, `X.Services.ts`, `X.Tests.ts` ইত্যাদি; CSS Module বা আলাদা `.module.css` ফাইল তৈরি করা হয় না।

---

## ৪. অ্যাপ চালু হওয়া ও প্রথম পেজ রেন্ডার

Docker-এ frontend container নিজে থেকে backend খোঁজে না। `docker-compose.yml`-এ frontend-এর `depends_on` আছে backend-এর `service_healthy` অবস্থার জন্য; অর্থাৎ backend-এর `/health/ready` সফল না হলে frontend চালু হয় না। Frontend Docker build/dev-এ `NEXT_PUBLIC_API_URL` build arg হিসেবে যায়, ডিফল্ট `http://localhost:4000`; container-এর বাইরের ব্রাউজার সেই ঠিকানা ব্যবহার করে।

### ৪.১ রুট থেকে পেজ পর্যন্ত পথ

1. `src/app/layout.tsx` মূল HTML কাঠামো, metadata, Poppins font (`next/font/google`), global style ও `Providers` রাখে।
2. `src/app/providers.tsx` একটি client component। এটি `QueryClientProvider` বসায়; default-এ `retry: false` ও `refetchOnWindowFocus: false` থাকে। সঙ্গে `useAlertCountSync()`, `TooltipProvider`, `Toaster` এবং একবার-mounted `GlobalSearch` থাকে।
3. প্রতিটি URL-এর জন্য `src/app/<segment>/page.tsx` পাতলা route entry। এটি কোনো logic রাখে না; শুধু `components/pages/operations/...` বা `components/pages/marketing/...`-এর `X.Layout` রেন্ডার করে।
4. যে route `useSearchParams` পড়ে (যেমন trucks, bookings, detail page), সেই route entry `<Suspense>` দিয়ে মোড়ানো থাকে, যাতে build/prerender সময় suspense boundary থাকে।
5. page component-এর ভেতরে hook data আনে; hook থেকে পাওয়া `isPending`, `isError`, `data`, `error`, `refetch` অনুযায়ী skeleton, error state বা filled UI দেখানো হয়।
6. অজানা URL হলে `src/app/not-found.tsx`-এর `ErrorView variant="not-found"` এবং render-এর সময় অপ্রত্যাশিত error হলে `src/app/error.tsx`-এর error boundary retry সহ error screen দেখায়।

```mermaid
flowchart TD
  D["docker compose up --build"] --> W["frontend কন্টেইনার — Next.js"]
  W --> L["app/layout.tsx — HTML, metadata, font, global CSS"]
  L --> PR["app/providers.tsx — QueryClientProvider, Toaster, GlobalSearch"]
  PR --> RT["app/<segment>/page.tsx — route entry"]
  RT --> PG["components/pages/.../X.Layout.tsx"]
  PG --> HQ["useX — useQuery / useMutation"]
  HQ --> SV["services/domain → services/http"]
  SV --> API["Express API — /api/v1"]
  API --> HQ
  HQ --> UI["skeleton / error / empty / filled UI"]
```

**ধাপে ধাপে:**

1. `docker compose up --build` চালালে backend স্বাস্থ্যকর হওয়ার পরে frontend container চালু হয়।
2. Next.js root layout ও providers দিয়ে অ্যাপের বাইরের কাঠামো তৈরি করে।
3. ব্রাউজারের URL অনুযায়ী `app/`-এর route entry সংশ্লিষ্ট page Layout রেন্ডার করে।
4. Layout-এর hook TanStack Query দিয়ে service-এর মাধ্যমে API থেকে ডেটা চায়। ডেটা আসার আগে skeleton বা spinner, ব্যর্থ হলে error ও retry, খালি হলে empty state, সফল হলে filled UI দেখানো হয়।
5. ব্যবহারকারী কোনো action করলে সেটি API-তে mutation পাঠায়; সফল হলে সংশ্লিষ্ট query আবার লোড হয়, যাতে screen-এ নতুন state দেখা যায়।

### ৪.২ Server Component বনাম Client Component

Next.js-এ ডিফল্ট Component server-এ রেন্ডার হয়; শুধু যেখানে hook, local state, event handler, TanStack Query বা browser API দরকার সেখানে ফাইলের একেবারে উপরে `"use client"` দেওয়া হয়। এই অ্যাপের `providers.tsx`, interactive operations page, form ও modal component client component; marketing static অংশ ও route shell যতটা সম্ভব হালকা রাখা হয়। এর ফলে UI-এর ইন্টারঅ্যাকটিভ অংশ আলাদা থাকে এবং static অংশ দ্রুত রেন্ডার হয়।

---

## ৫. রাউটিং ও স্ক্রিন ম্যাপ

রাউটিং Next.js **App Router**-এর ফাইল-ভিত্তিক। আলাদা react-router বা হাতে লেখা route table নেই। route segment গুলো lowercase kebab-case, যেমন `rescue-plans`, `audit-logs`; dynamic segment বর্গাকার ব্র্যাকেটে, যেমন `[truckId]`, `[bookingId]`, `[emergencyId]`, `[rescuePlanId]`।

| URL                              | Page component                                | প্রধান hook / loader                                          | ব্যবহৃত service ও API                                                                                                                                                                                   |
| -------------------------------- | --------------------------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                              | `pages/marketing/Landing`                     | none                                                         | static marketing; কোনো API নয়                                                                                                                                                                                                                                          |
| `/privacy`, `/terms`, `/contact` | `pages/marketing/Privacy`, `Terms`, `Contact` | none                                                         | static/local; কোনো API নয়                                                                                                                                                                                                                                              |
| `/dashboard`                     | `Dashboard.Layout`                            | `useQuery` + `loadDashboardData`; global `useAlertCountSync` | `getOverview`, `listTrucks`, `listBookings`, `listEmergencies` → `GET /api/v1/dashboard/overview`, `/api/v1/trucks`, `/api/v1/bookings`, `/api/v1/disruptions`                                                                                                   |
| `/trucks`                        | `Trucks.Layout`                               | `useTrucks`                                                  | `listTrucks`, `createTruck`, `updateTruck`, `deleteTruck` → `GET/POST /api/v1/trucks`, `PATCH/DELETE /api/v1/trucks/:truckId` (PATCH-এ `expectedVersion`)                                                                                                         |
| `/trucks/[truckId]`              | `TruckDetail.Layout`                          | `useTruckDetail`, `useTruckSlots`, `useTruckTelemetry`      | `getTruck`, `getTruckSlots`, `submitTelemetry` → `GET /api/v1/trucks/:truckId`, `GET /api/v1/trucks/:truckId/slots`, `POST /api/v1/trucks/:truckId/telemetry` (Idempotency-Key)                                                                                    |
| `/bookings`                      | `Bookings.Layout`                             | `useBookings`                                                | `listBookings`, `createBooking`, `updateBooking`, `cancelBooking` → `GET/POST /api/v1/bookings`, `PATCH /api/v1/bookings/:bookingId`, `POST /api/v1/bookings/:bookingId/cancel` (spoilageDeadline alias)                                                              |
| `/bookings/[bookingId]`          | `BookingDetail.Layout`                        | `useBookingDetail`                                           | `getBooking` → `GET /api/v1/bookings/:bookingId`                                                                                                                                                                                                                        |
| `/emergencies`                   | `Emergencies.Layout`                          | `useEmergencies`                                             | `listEmergencies`, `createEmergency`, `updateEmergency`, `deleteEmergency` → `GET/POST /api/v1/disruptions`, `PATCH/DELETE /api/v1/disruptions/:disruptionId`                                                                                                       |
| `/emergencies/[emergencyId]`     | `EmergencyDetail.Layout`                      | `useEmergencyDetail`, `useDeleteRescuePlan`                  | `getEmergency`, `generatePlan`, `listPlans`, `deletePlan` → `GET /api/v1/disruptions/:disruptionId`, `POST /api/v1/disruptions/:disruptionId/rescue-plans/generate`, `GET /api/v1/disruptions/:disruptionId/rescue-plans`, `DELETE /api/v1/rescue-plans/:rescuePlanId` |
| `/rescue-plans`                  | `RescuePlans.Layout`                          | inline `useQuery` + `useDeleteRescuePlan`; `loadRescuePlans` | `listEmergencies` + প্রতিটি disruption-এর `getEmergency`, `deletePlan` → `GET /api/v1/disruptions`, `GET /api/v1/disruptions/:disruptionId`, `DELETE /api/v1/rescue-plans/:rescuePlanId`                                                                         |
| `/rescue-plans/[rescuePlanId]`   | `RescuePlanDetail.Layout`                     | `useRescuePlanDetail`                                        | `getPlan`, `approvePlan`, `executePlan`, `rejectPlan` → `GET /api/v1/rescue-plans/:rescuePlanId`, `POST /api/v1/rescue-plans/:rescuePlanId/approve`, `/execute`, `/reject` (expectedRevision)                                                                       |
| `/simulations`                   | `Simulations.Layout`                          | `useSimulations`                                             | `runFlashSurge`, `runRetryStorm` → `POST /api/v1/simulations/flash-surge`, `POST /api/v1/simulations/retry-storm`                                                                                                                                                      |
| `/audit-logs`                    | `AuditLog.Layout`                             | inline `useQuery`                                            | `listAuditLogs` → `GET /api/v1/audit-logs`                                                                                                                                                                                                                              |
| global shell                     | `GlobalSearch` (providers-এ একবার)            | `useGlobalSearch`, `useCommandPalette`                       | `searchGlobal` → `GET /api/v1/search?q=<term>`                                                                                                                                                                                                                          |

**লক্ষণীয় বিষয়:**

- `src/app/`-এর route entry খুব পাতলা; screen-এর আসল component `components/pages/operations/<Name>`-এ থাকে। একটি page আরেকটি page import করে না।
- list page-এর প্রথম column থেকে সংশ্লিষ্ট detail page-এ লিংক আছে; যেমন `/trucks/[truckId]`, `/bookings/[bookingId]`, `/emergencies/[emergencyId]`, `/rescue-plans/[rescuePlanId]`।
- login, signup বা authentication screen নেই; কারণ authentication এই প্রজেক্টের scope-এর বাইরে।
- URL query parameter দিয়ে shareable filter ও highlight কাজ করে; যেমন `/trucks?search=Dhaka&highlight=<id>`, `/bookings?shipmentReference=SHIP-SEED-1001&highlight=<id>` এবং detail route-এ `?highlight=<id>`। `useHighlightParam` parameter পড়ে header/row হাইলাইট করে, আর `DataTable` মিলে যাওয়া row-তে scroll করে।

### ৫.১ Global Search ও Command Palette

`MainLayout`-এর header-এর search trigger অথবা `Ctrl+K` / `Cmd+K` চাপলে global search palette খোলে। `store/commandPalette` শুধু palette খোলা/বন্ধ থাকার Boolean state রাখে; `useGlobalSearch` ইনপুট ও অনুরোধ সামলায়।

1. ইনপুটে কিছু টাইপ করলে `useDebouncedValue` ২৫০ মিলিসেকেন্ড অপেক্ষা করে, যাতে প্রতিটি অক্ষরে API call না হয়।
2. active query থাকলে `searchGlobal(q)` → `GET /api/v1/search?q=<term>` চলে।
3. API ফলাফল `TRUCK`, `BOOKING`, `EMERGENCY`, `RESCUE_PLAN`, `LOCATION` গ্রুপে দেখায়; প্রতিটি গ্রুপে সার্ভার সর্বোচ্চ ৫টি ফলাফল দেয়।
4. ফলাফল নির্বাচন করলে `router.push` দিয়ে deep link-এ যায়:
   - Truck → `/trucks?search=<term>&highlight=<id>`
   - Booking → `/bookings?shipmentReference=<ref>&highlight=<id>`
   - Emergency → `/emergencies/<id>?highlight=<id>`
   - Rescue plan → `/rescue-plans/<id>?highlight=<id>`
   - Location → `/trucks?search=<term>`
5. খালি query থাকলে quick navigation link দেখানো হয়; loading, empty ও error (retry সহ) অবস্থাও palette-এর ভেতরেই দেখানো হয়।

---

## ৬. ডেটা, স্টেট ও নেটওয়ার্ক প্রবাহ

### ৬.১ Read path — screen থেকে API ও আবার screen-এ

```mermaid
sequenceDiagram
  autonumber
  actor U as ব্যবহারকারী
  participant R as Next.js route entry
  participant P as Page Layout
  participant H as useQuery Hook
  participant S as Domain Service
  participant HX as services/http
  participant API as Express API

  U->>R: URL খোলা বা নেভিগেশন
  R->>P: page component render
  P->>H: useX() hook কল
  H->>S: list/get ফাংশন কল
  S->>HX: http.get বা http.getWithMeta
  HX->>API: GET /api/v1/...
  API-->>HX: success envelope অথবা error envelope
  HX-->>S: typed data অথবা ApiError throw
  S-->>H: Promise resolve বা reject
  H-->>P: data, isPending, isError, refetch
  P-->>U: skeleton, empty, error বা filled UI
```

**ধাপে ধাপে:**

1. ব্রাউজারে URL খুললে বা মেনু থেকে নেভিগেশন করলে Next.js route entry নিয়ন্ত্রণ নেয়।
2. Route entry সংশ্লিষ্ট page Layout রেন্ডার করে। Layout-এর hook TanStack Query-র `useQuery` চালায়।
3. `useQuery` domain service ডাকে; যেমন `listTrucks(query)` বা `getEmergency(id)`।
4. Domain service `services/http`-এর `http.get` বা `http.getWithMeta` ডাকে। `getWithMeta` এমন list-এর জন্য যেখানে পাশাপাশি `meta` (page, limit, total) দরকার।
5. Axios `${NEXT_PUBLIC_API_URL}/api/v1`-তে অনুরোধ পাঠায়। Backend সফল হলে `{ data, meta? }` এবং ব্যর্থ হলে `{ error: { code, message, details } }` পাঠায়।
6. `http.service.ts` সফল envelope খুলে শুধু `data` (বা paginated ক্ষেত্রে `data + meta`) ফেরত দেয়; error হলে `status`, `code`, `message`, `details` সহ `ApiError` throw করে।
7. Hook `data`, `isPending`, `isError`, `error`, `refetch` page-কে দেয়। Page আগে skeleton দেখায়; error হলে বার্তা ও retry বাটন; খালি list হলে উপযুক্ত empty state; সফল হলে আসল ডেটা দেখায়।

### ৬.২ State কোথায় থাকে

| State-এর ধরন                    | কোথায় থাকে                                   | উদাহরণ / ব্যাখ্যা                                                                           |
| ------------------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Server list ও detail            | **TanStack Query**                           | truck, booking, emergency, rescue plan, audit log, dashboard overview                     |
| Server mutation ও pending/error | hook-এর `useMutation`                        | create/update/delete truck, booking, emergency, plan decision                             |
| Shared global UI state          | `src/store/`-এর **Zustand store**            | `alerts` — sidebar/navbar-এর alert badge গণনা; `commandPalette` — search palette খোলা/বন্ধ |
| Form draft ও field error        | `react-hook-form` + Zod resolver             | truck, booking, emergency, decision form                                                  |
| Screen-local state              | page hook বা component-এর local state        | list filter, pagination, sorting, modal/drawer open, confirm dialog, dispatcher label     |
| Shareable URL state             | Next.js `useSearchParams` + `router.replace` | `search`, `shipmentReference`, `highlight`                                                |
| Dispatcher/actor label          | local demo state/input                       | শুধু audit attribution; কোনো security boundary নয়                                           |

এই প্রজেক্টে Redux, slice বা saga নেই। Server list/detail কখনো Zustand-এ কপি করা হয় না; দুই screen-এর একই server data দরকার হলে একই query key ও service ব্যবহার করা হয়।

**Query key ও invalidation:** প্রতিটি domain query তার domain নাম ও দরকারি filter/id দিয়ে key তৈরি করে, যেমন `['bookings', query]`, `['emergency', emergencyId]`, `['rescue-plan', rescuePlanId]`, `['trucks', query]`। Mutation সফল হলে hook `queryClient.invalidateQueries` দিয়ে সংশ্লিষ্ট key prefix invalidate করে; পরের render-এ TanStack Query তাজা ডেটা আনে। কিছু hook conflict/error হলেও query invalidate করে, যাতে server-এর বর্তমান অবস্থা screen-এ দেখা যায়।

### ৬.৩ Network boundary, API envelope ও error

- `services/http/http.config.ts`-এ একটিই Axios instance: `baseURL = `${env.apiUrl}/api/v1``, `timeout = 15000 ms`, `Content-Type: application/json`।
- `services/http/http.service.ts` পাঁচটি helper দেয়: `get`, `getWithMeta`, `post`, `patch`, `delete`। Component, page বা domain service কখনো সরাসরি Axios/fetch ডাকে না।
- **সফল envelope:** `{ "data": ... }` বা paginated ক্ষেত্রে `{ "data": [...], "meta": { ... } }`। `http.service.ts` এগুলো খুলে typed মান দেয়।
- **ব্যর্থ envelope:** `{ "error": { "code": "...", "message": "...", "details": ... } }`। Frontend সেখান থেকে `ApiError` বানায়; `ApiError`-তে `status`, `code`, `message`, `details` থাকে। নেটওয়ার্ক ভাঙলে code `NETWORK_ERROR` হয়।
- **কোনো raw Axios error বা backend stack trace UI-তে দেখানো হয় না।** UI শুধু `ApiError.message`-এর পরিষ্কার বার্তা এবং দরকার অনুযায়ী code/conflict অনুযায়ী reload দেখায়।
- **Idempotency:** `createBooking(payload, idempotencyKey)` (`POST /api/v1/bookings`), `createEmergency(payload, idempotencyKey)` (`POST /api/v1/disruptions`) ও `submitTelemetry(payload, idempotencyKey)` (`POST /api/v1/trucks/:truckId/telemetry`) অনুরোধে `Idempotency-Key` header পাঠায়। ফর্মে এই key দেখা যায় এবং editable; “New key” দিয়ে নতুন key বানানো যায়, যাতে ব্যবহারকারী পরীক্ষামূলকভাবে একই key ও একই payload আবার পাঠিয়ে replay বা ভিন্ন payload দিয়ে conflict দেখতে পারেন।
- **Env:** `src/config/env.ts` `NEXT_PUBLIC_API_URL` ও `NEXT_PUBLIC_APP_ENV`-কে Zod দিয়ে একবার যাচাই করে। `NEXT_PUBLIC_*` মান ব্রাউজারে যায়, তাই এর মধ্যে কখনো secret রাখা যায় না।

### ৬.৪ Write path — ফর্ম থেকে API ও query refresh

```mermaid
sequenceDiagram
  autonumber
  actor U as ব্যবহারকারী
  participant F as Form — RHF + Zod
  participant H as useMutation Hook
  participant S as Domain Service
  participant HX as services/http
  participant API as Express API
  participant QC as TanStack Query Cache

  U->>F: ফর্ম পূরণ ও Submit
  F->>F: Zod schema validation
  alt validation ব্যর্থ
    F-->>U: field-level error, অনুরোধ যায় না
  else validation সফল
    F->>H: submit(payload, idempotencyKey)
    H->>HX: POST / PATCH / DELETE
    HX->>API: HTTP অনুরোধ
    alt সফল — 2xx
      API-->>HX: success envelope
      HX-->>H: typed result
      H->>QC: সংশ্লিষ্ট query key invalidate
      H->>U: success toast / modal বন্ধ
      QC->>API: দরকারি GET আবার পাঠায়
      API-->>QC: তাজা data
    else conflict বা error
      API-->>HX: error envelope
      HX-->>H: ApiError throw
      H->>QC: প্রয়োজনে stale query invalidate/refetch
      H->>U: plain-language error, ফর্মের ইনপুট অক্ষত
    end
  end
```

**ধাপে ধাপে:**

1. ব্যবহারকারী form পূরণ করে submit করেন। `react-hook-form` field মান ধরে, Zod resolver schema যাচাই করে; ভুল হলে field-level বার্তা দেখায় এবং API-তে অনুরোধ যায় না।
2. সঠিক হলে hook-এর `useMutation` domain service ডাকে। `isPending` থাকাকালীন submit/approve/reject বাটন নিষ্ক্রিয় থাকে, যাতে দুইবার click করে দুইবার অনুরোধ না যায়।
3. Domain service `services/http` দিয়ে API-তে যায়; booking/emergency creation-এ `Idempotency-Key` header থাকে।
4. সফল হলে hook modal বন্ধ করে, success toast দেখায় এবং সংশ্লিষ্ট query key (এবং প্রভাবিত অন্য domain-এর key) invalidate করে। TanStack Query আবার GET চালিয়ে screen-এ তাজা server data আনে।
5. ব্যর্থ হলে hook `ApiError.message` দেখায়; form-এর লেখা মুছে ফেলে না। Conflict হলে (যেমন `409 RESCUE_PLAN_ALREADY_PROCESSED`, `409 IDEMPOTENCY_KEY_REUSED`, `409 RESCUE_CAPACITY_CHANGED`) সংশ্লিষ্ট query invalidate করে যাতে পুরোনো plan/state বদলে server-এর সর্বশেষ অবস্থা দেখা যায়। কোনো অবস্থাতেই ব্যর্থ অনুরোধকে “সফল” দেখানো হয় না।

### ৬.৫ কোন mutation কোন query refresh করে

নিচের তালিকা hook-এর বাস্তব invalidation দেখায়; key prefix দিয়ে TanStack Query সেই domain-এর সব list/detail আবার আনায়:

| Action                       | যে query key গুলো invalidate হয়                                                                                                                                                  |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Truck create/update          | `['trucks']`, `['dashboard']`, `['audit-logs']`                                                                                                                               |
| Truck delete                 | `['trucks']`, `['bookings']`, `['emergencies']`, `['emergency']`, `['rescue-plans']`, `['dashboard']`, `['alerts']`, `['audit-logs']`                                           |
| Truck telemetry submit       | `['truck', id]`, `['trucks']`, `['emergencies']`, `['emergency']`, `['rescue-plans']`, `['dashboard']`, `['audit-logs']`, `['alerts']`                                          |
| Booking create/update/cancel | `['bookings']`, `['trucks']`, `['dashboard']`, `['rescue-plans']`, `['emergencies']`, `['emergency']`, `['audit-logs']`, `['alerts']`                                           |
| Disruption/Emergency create/update | `['emergencies']`, `['emergency', id]`, `['rescue-plans']`, `['dashboard']`, `['trucks']`, `['alerts']`, `['audit-logs']`                                                |
| Disruption/Emergency delete  | `['emergencies']`, `['emergency']`, `['rescue-plans']`, `['dashboard']`, `['alerts']`, `['audit-logs']`                                                                         |
| Rescue plan generate         | `['emergency', id]`, `['emergencies']`, `['rescue-plans']`, `['dashboard']`, `['audit-logs']`                                                                                   |
| Rescue plan approve/execute/reject | `['rescue-plan', id]`, `['emergencies']`, `['rescue-plans']`, `['trucks']`, `['bookings']`, `['dashboard']`, `['audit-logs']`, `['alerts']`, `['emergency', parentEmergencyId]` |
| Rescue plan delete           | `['rescue-plans']`, `['emergencies']`, `['emergency']`, `['dashboard']`, `['alerts']`, `['audit-logs']`, `['trucks']`, `['bookings']`                                           |
| Simulation run               | `['trucks']`, `['bookings']`, `['audit-logs']`, `['dashboard']`                                                                                                                 |

### ৬.৬ প্রতিটি ডেটা ভিউয়ের ছয়টি অবস্থা

| অবস্থা                 | ব্যবহারকারী কী দেখেন                                    | Frontend কীভাবে সামলায়                                                                     |
| --------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| **Loading / pending** | skeleton, spinner বা “loading” বার্তা                   | `isPending`/`isFetching` অনুযায়ী skeleton বা spinner; mutation চলাকালে বাটন disabled        |
| **Empty**             | “এখনো কোনো ডেটা নেই” এবং পরের পদক্ষেপ                   | empty-state component, যেমন “Add truck” বা “Generate plan” নির্দেশ                          |
| **Error**             | পরিষ্কার বার্তা + retry                                  | `isError`, `error.message`, `refetch` বাটন; raw error নয়                                   |
| **Filled**            | আসল ডেটা, table/card/form                              | server response সরাসরি ম্যাপ করে দেখানো                                                     |
| **Pending action**    | কাজ চলছে বোঝায়, দুইবার action বন্ধ                       | mutation-এর `isPending` দিয়ে সব সংশ্লিষ্ট control disable                                    |
| **Conflict**          | capacity/idempotency/plan নিয়ে পরিষ্কার ব্যাখ্যা + রিফ্রেশ | `ApiError` message দেখানো, query invalidate করে তাজা অবস্থা আনা; success toast দেখানো হয় না |

এই ছয়টি অবস্থা প্রতিটি data-driven screen-এ আছে; বিশেষ করে booking/emergency/rescue screen-এ conflict ও pending খুব গুরুত্বপূর্ণ, কারণ সেখানে concurrent request বা একাধিক dispatcher-এর কাজ হতে পারে।

---

## ৭. ডিজাইন সিস্টেম, রঙের প্যালেট ও UI পরিভাষা

### ৭.১ `pallet` বনাম `palette` — আগে এই পার্থক্য বুঝে নিন

| শব্দ                           | বাংলা অর্থ                                                                                   | এই প্রজেক্টে কোথায়                                                                                                                 |
| ----------------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **Pallet**                    | কার্গো রাখার একটি একক বা ট্রাকের একটি স্লট; ক্যাপাসিটি এই সংখ্যায় হিসাব হয়।                      | `palletCount`, `totalCapacity`, `allocatedPallets`, `availablePallets`, `proposedPallets`, booking allocation, rescue allocation |
| **Palette (colour palette)**  | ডিজাইন সিস্টেমে নির্বাচিত রঙের তালিকা — brand, navy, status, temperature ইত্যাদি।              | `src/styles/tokens/colors.ts`, `globals.css`, design token ডকুমেন্ট                                                                |
| **Palette (command palette)** | `Ctrl+K` / `Cmd+K` চেপে খোলা দ্রুত search ও navigation window।                                | `GlobalSearch`, `src/store/commandPalette`, `useCommandPalette`                                                                  |
| **Pallete**                   | প্রচলিত ভুল বানান; প্রসঙ্গ অনুযায়ী সঠিক রূপ **pallet** (কার্গোর একক) অথবা **palette** (রঙ/search)। | শব্দ ব্যবহারের আগে প্রসঙ্গ যাচাই                                                                                                     |

তিনটি বিষয় আলাদা: **pallet = কার্গোর একক বা স্লট**, **colour palette = রঙের সংগ্রহ**, **command palette = search/navigation UI**। ডকুমেন্ট বা কোডে এগুলো একসঙ্গে ব্যবহার করলে অর্থ গুলিয়ে যেতে পারে, তাই নাম সবসময় প্রসঙ্গসহ লেখা হয়।

### ৭.২ Design token: এক জায়গা থেকে পুরো UI-এর মান

Design token হলো নামযুক্ত ডিজাইন সিদ্ধান্ত। যেমন রঙের নাম `brand-600`, spacing `4px` একক, radius, shadow, font size। এই প্রজেক্টে এগুলো `frontend/src/styles/tokens/`-এ থাকে এবং `src/styles/globals.css`-এর Tailwind v4 `@theme` block-এ ম্যাপ হয়। Component সরাসরি hardcoded hex রঙ না লিখে token-ভিত্তিক utility class ব্যবহার করে:

```tsx
import { cn } from '@/utils/ClassNames.Utils'

export function Card({ className }: { className?: string }) {
  return <div className={cn('rounded-2xl border border-border bg-surface p-5 shadow-card', className)} />
}
```

এখানে `rounded-2xl`, `border-border`, `bg-surface`, `p-5`, `shadow-card` হলো token-ভিত্তিক utility। শর্তসাপেক্ষ class মেলাতে `cn()` ব্যবহার করা হয়; এটি `clsx` ও `tailwind-merge` মিলিয়ে বিপরীত utility গুলোকে ঠিকভাবে সমাধান করে। `X.Component` কখনো `globals.css` import করে না; শুধু `src/index.css` সেটি import করে।

Token পরিবারের সংক্ষিপ্ত পরিচয়:

| Token পরিবার                | কী নিয়ন্ত্রণ করে                                                      | ব্যবহারের উদাহরণ                                                   |
| --------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------- |
| **Colour / colour palette** | brand, navy, text, surface, canvas, border, status ও temperature রঙ | `bg-brand-600`, `text-text-secondary`, `bg-canvas`, `text-danger` |
| **Typography**              | font family, size, weight, line height                              | Poppins; `text-sm`, `text-2xl`, `font-semibold`                   |
| **Spacing**                 | 4px-ভিত্তিক দূরত্বের scale                                             | `p-4`, `gap-5`, `space-y-6`                                       |
| **Radius**                  | কোণ কতটা গোল                                                        | `rounded-lg`, `rounded-2xl`, `rounded-full`                       |
| **Shadow**                  | card, nav active, tile, popover ইত্যাদির elevation                   | `shadow-card`, `shadow-nav-active`, `shadow-popover`              |
| **Motion**                  | duration, easing, reduced-motion নিয়ম                               | transition/animation placement                                    |
| **Breakpoint / z-index**    | responsive breakpoint ও স্তরের ক্রম                                   | mobile/tablet/desktop layout, modal/overlay                       |

### ৭.৩ রঙের প্যালেট ও অবস্থা রঙের নিয়ম

রঙের palette-এ প্রধান ভূমিকা:

- **Brand blue** (`color.brand.*`): primary বাটন, link, active navigation ও chart highlight।
- **Navy** (`color.navy.*`): operations sidebar ও গাঢ় surface/landing footer।
- **Surface/canvas/border/text**: সাদা card, হালকা background, সীমারেখা ও পাঠযোগ্য লেখা।
- **Status রঙ**: success/healthy সবুজ, warning/pending অ্যাম্বার, danger/critical লাল, info নীল, unavailable ধূসর।
- **Temperature রঙ**: dashboard chart-এ frozen নীল, chilled সবুজ, ambient অ্যাম্বার।

গুরুত্বপূর্ণ নিয়ম: **shudhu রঙ দেখে অবস্থা বোঝানো হয় না**। প্রতিটি status-এ label এবং/অথবা icon থাকে, যাতে রঙ দেখতে না পারা বা রঙ চিনতে অসুবিধা থাকা ব্যবহারকারীও অবস্থা বুঝতে পারেন। যেমন:

| অবস্থা                   | রঙের পরিবার                   | সঙ্গে থাকা সংকেত                                                 |
| ----------------------- | ----------------------------- | --------------------------------------------------------------- |
| স্বাভাবিক / নিরাপদ       | সবুজ (`#16A34A`)               | “Stable” / check বা snowflake-এর মতো icon                       |
| সীমার কাছে / অপেক্ষমাণ   | অ্যাম্বার (`#D97706`)           | “Warning”/“Pending” + clock/thermometer icon                    |
| সীমার বাইরে / সংকট      | লাল (`#DC2626`)               | “Breach”/“Critical” + সতর্কতা icon                               |
| Sensor অনুপলব্ধ           | ধূসর (`#64748B`)               | “No signal” + sensor-off icon                                   |
| Truck status            | প্রসঙ্গ অনুযায়ী পরিবর্তিত         | `AVAILABLE`, `IN_TRANSIT`, `OUT_OF_SERVICE`, `MAINTENANCE` লেখা |
| Booking status          | প্রসঙ্গ অনুযায়ী পরিবর্তিত         | `CONFIRMED`, `CANCELLED`, `DISRUPTED`, `COMPLETED` লেখা         |
| Emergency/Rescue status | severity ও status আলাদা badge | enum নাম + label + icon                                         |

### ৭.৪ Typography, layout ও component ভাষা

- **Poppins** (`next/font/google`) হলো shipped global font; `globals.css`-এ এটি `font-sans`, `font-body` ও `font-heading`-এ ম্যাপ হয়।
- Operations shell-এ বাঁদিকে collapsible sidebar, উপরে search/notification bar, মূল অংশে `p-4 sm:p-6` padding ও `space-y-6` vertical rhythm আছে। KPI grid মোবাইলে এক কলাম, tablet-এ দুই, বড় screen-এ চার কলাম।
- Card, button, input, table, badge, tooltip, modal ও dialog-এর নিজস্ব token-ভিত্তিক recipe আছে। Primary action brand blue fill; secondary সাদা surface + brand border; destructive action লাল outline/text; disabled ও loading অবস্থা স্পষ্ট।
- **Atoms → molecules → organisms → templates → pages** স্তর অনুযায়ী component গড়ে ওঠে। যেমন `Button` atom, `Field` molecule, `DataTable` organism, `MainLayout`/`ConfirmDialog` template, `Bookings.Layout` ও `Dashboard` page। নতুন component বানানোর আগে বিদ্যমান component পুনর্ব্যবহার করা হয়।

### ৭.৫ Accessibility ও ইন্টারঅ্যাকশন

- **WCAG 2.1 AA** contrast, semantic HTML (`button`, `table`, heading), label-যুক্ত input, icon-only বাটনে accessible name, visible keyboard focus ও `aria-*` যেখানে দরকার।
- Dialog/modal keyboard দিয়ে চালানো যায়, focus ফাঁদ/বন্ধ হওয়ার নিয়ম মানা হয়; স্পর্শ বা মাউস ছাড়াও কাজ সম্পন্ন করা যায়।
- `prefers-reduced-motion` ও motion config অনুযায়ী animation কমানো বা বন্ধ করা হয়; chart-এর একটি measurable legend/total থাকে, শুধু রঙের ওপর নির্ভর করে না; map-এর পাশাপাশি তালিকা/লেখা বিকল্প থাকে।
- **Loading, empty, error, filled, pending ও conflict** — প্রতিটি data view এই অবস্থাগুলো সামলায়। Pending mutation-এ সব সংশ্লিষ্ট বাটন disabled থাকে; error হলে form-এর লেখা অক্ষত থাকে; conflict হলে server-এর তাজা অবস্থা দেখানো হয়।
- **Shared UI pattern:** `Skeleton`/spinner (লোডিং), `StateBlock` (empty/error), `Toast` (সফল/সতর্কতা), `Modal`/`Dialog`/`Drawer`/`Sheet` (form ও বিস্তারিত), `ConfirmDialog` (ধ্বংসাত্মক কাজের নিশ্চিতকরণ), `Tooltip` (ছোট ব্যাখ্যা), `Command` ও `GlobalSearch` (command palette), `DataTable` (sorting, column visibility, row selection, pagination ও highlighted row scroll)।

---

## ৮. এন্ড-টু-এন্ড স্ক্রিন ফ্লো (ব্যবহারকারী → UI → API)

### ৮.১ Dashboard overview

- **Route ও data:** `/dashboard` → `Dashboard.Layout` → `loadDashboardData` একসঙ্গে `getOverview()` এবং `listTrucks`, `listBookings`, `listEmergencies` (limit 100) ডাকে। `getOverview` → `GET /api/v1/dashboard/overview`।
- **Screen-এ কী:** overview KPI কার্ড (মোট truck, available truck, active booking/emergency, pending rescue plan, মোট/allocated/available প্যালেট), booking ও shipment summary, temperature distribution donut (Recharts), fleet map।
- **Global alert badge:** `useAlertCountSync` (providers-এ একবার) `getOverview()`-এর `activeEmergencies` নিয়ে `useAlertStore`-এ লেখে। ফলে sidebar/navbar-এর alert badge সব screen-এ একই থাকে। emergency/rescue-সংক্রান্ত mutation-এর পর `['alerts']` invalidate হলে badge আবার গণনা হয়।
- **অবস্থা:** প্রথম লোডে skeleton; API ব্যর্থ হলে বার্তা + Retry; কোনো ডেটা না থাকলে “No fleet data yet” ধরনের empty বার্তা; ডেটা এলে filled dashboard। time range বদলালে (`24h`, `7d`, `30d`) frontend উপস্থিত booking/emergency list ফিল্টার করে chart/map আপডেট করে; ডেটার authority বা মালিকানা backend-এই থাকে।

### ৮.২ Trucks — তালিকা, তৈরি/সম্পাদনা, ডিটেইল, slots, telemetry ও ডিলিট

- **তালিকা:** `/trucks`-এ `useTrucks` `['trucks', query]` key-এ `listTrucks` (`GET /api/v1/trucks`, সঙ্গে status, search, page ও limit) চালায়। status filter ও search URL query param-এর সঙ্গে sync থাকে; search debounce করা হয়। DTO-তে `version`, `temperatureBounds`, resolved `originHub`/`destinationHub` ও derived capacity থাকে।
- **তৈরি/সম্পাদনা:** `TruckForm` react-hook-form + Zod দিয়ে `truckNumber`, `totalCapacity`, `status`, route (`origin`, `destination`), optional coordinates (`latitude`, `longitude`) ও `temperatureZones` নেয়। তৈরি `POST /api/v1/trucks`; সম্পাদনা `PATCH /api/v1/trucks/:truckId` এ loaded truck-এর `expectedVersion` পাঠায়, যাতে stale edit `409 TRUCK_VERSION_CONFLICT` দেখায়। `null` coordinate route clear করে। সফল হলে `['trucks']` ও `['dashboard']` invalidate হয় এবং success toast আসে।
- **Detail:** `/trucks/:truckId` → `useTruckDetail` → `getTruck` → `GET /api/v1/trucks/:truckId`। এখানে version/status summary, capacity breakdown, তাপমাত্রা জোন, hubs/route/location map ও `availablePallets` দেখানো হয়। `allocatedPallets` ও `availablePallets` backend হিসাব করে দেয়; UI নিজে capacity কমায় না। Capacity breakdown-এ active booking allocation ও active rescue hold (`RESERVED`/`DISPATCHED`) আলাদাভাবে বোঝানো হয়।
- **Derived slots:** `useTruckSlots` `GET /api/v1/trucks/:truckId/slots` থেকে `TruckSlots`-এর `AVAILABLE`/`OCCUPIED`/`RESERVED` projection আনে; প্রতিটি slot-এ shipment reference ও allocation type (`BOOKING`/`RESCUE`) দেখা যায়। Slots persisted নয়—read-only projection।
- **Telemetry:** `useTruckTelemetry` `submitTelemetry` → `POST /api/v1/trucks/:truckId/telemetry` (editable `Idempotency-Key`, `observedTemp`, optional `source`)। `TruckTelemetryForm` (“Record telemetry” কার্ড) valid/invalid ফল অনুযায়ী breach/non-breach panel দেখায়; breach হলে severity, truck status, affected pallets ও সৃষ্টি/reuse হওয়া disruption-এর লিংক দেখানো হয়; দুটো ফলেই truck, trucks, emergencies/emergency, rescue-plans, dashboard, audit ও alerts queries invalidate হয়।
- **ডিলিট:** shared `ConfirmDialog` খুলে নিশ্চিত করার পর `deleteTruck` → `DELETE /api/v1/trucks/:truckId`। সফল হলে related booking, emergency/disruption, rescue plan, dashboard, alerts ও audit-log query invalidate হয়; ব্যর্থ হলে dialog-এর ভেতরে plain-language error দেখানো হয়। Truck delete করলে backend নির্দিষ্ট cascade নিয়মে সংশ্লিষ্ট ডেটা মুছতে পারে, জানার জন্য backend ডকুমেন্টে “Cascade delete” দেখুন।

### ৮.৩ Bookings — idempotent তৈরি, edit, cancel ও detail

**নতুন বুকিংয়ের ধাপ:**

1. `/bookings`-এ “Create booking” খুললে modal form আসে। Form-এ shipment reference, pallet count, required min/max temperature, origin, destination, urgency ও optional delivery deadline নেওয়া হয়; সঙ্গে `Idempotency-Key` field থাকে এবং “New key” বাটন আছে।
2. Submit-এ Zod যাচাই হয়। সঠিক হলে `createBooking(payload, idempotencyKey)` → `POST /api/v1/bookings` চলে; header-এ `Idempotency-Key: <key>` থাকে। ফর্ম deadline-কে `deliveryBy` অথবা `spoilageDeadline` alias হিসেবে পাঠাতে পারে (দুটো একসঙ্গে নয়); response-এ দুটো সমান মান হিসেবে আসে।

   ```http
   POST /api/v1/bookings
   Content-Type: application/json
   Idempotency-Key: booking-demo-1001

   {"shipment":{"reference":"SHIP-SEED-1001","palletCount":8,"requiredMinTemp":-22,"requiredMaxTemp":-18,"origin":"Dhaka","destination":"Chattogram","urgency":"HIGH","deliveryBy":"2026-12-26T12:00:00.000Z"}}
   ```

3. Backend হয় সম্পূর্ণ বুকিং (`CONFIRMED`, এক বা একাধিক truck allocation) ফেরত দেয়, নয়তো কোনো পরিবর্তন না করে error দেয়। Partial booking কখনো সফল হিসেবে আসে না।
4. সফল হলে UI allocation summary (কোন truck-এ কত pallet) দিয়ে success toast দেখায়, modal বন্ধ করে এবং booking-related query invalidate করে। একই key ও একই payload আবার পাঠালে backend আগের ফলাফল ফেরত দেয় — নতুন booking হয় না, email-ও আবার যায় না; UI সেই ফলাফলই দেখায়। একই key-তে ভিন্ন payload দিলে `409 IDEMPOTENCY_KEY_REUSED` message পরিষ্কারভাবে দেখানো হয়।
5. Capacity কম থাকলে `409 INSUFFICIENT_CAPACITY`, compatibility না থাকলে `422 NO_TEMPERATURE_COMPATIBLE_TRUCK`, একই shipment-এর active booking থাকলে `409 SHIPMENT_ALREADY_BOOKED`—এসব ক্ষেত্রে form খোলা থাকে, ইনপুট অক্ষত থাকে এবং error দেখানো হয়; কোনো fake success toast আসে না।

**Edit, cancel, detail:**

- **Edit:** সক্রিয় booking-এর shipment field বদলাতে `PATCH /api/v1/bookings/:bookingId` (body-তে `{ shipment: ... }`, কোনো `Idempotency-Key` লাগে না)। শুধু `CONFIRMED` বা `DISRUPTED` booking editable; না হলে `409 BOOKING_NOT_EDITABLE`। Backend পুরোনো allocation মুছে নতুন করে deterministic reallocation করে; capacity না হলে পুরো transaction rollback হয়, UI তাজা booking দেখায়।
- **Cancel:** shared `ConfirmDialog`-এ “Cancel booking?” নিশ্চিত করার পর `cancelBooking` → `POST /api/v1/bookings/:bookingId/cancel`। সফল হলে booking ও shipment `CANCELLED` হয় এবং active allocation release হয়; allocations-এর capacity ফেরত আসে। Linked rescue allocation `RESERVED`/`DISPATCHED` থাকলে backend `409 BOOKING_NOT_EDITABLE` দেয়। Booking-এর জন্য delete action নেই।
- **Detail:** `/bookings/:bookingId` → `useBookingDetail` → `getBooking` → `GET /api/v1/bookings/:bookingId`; shipment তথ্য, route ও প্রতিটি truck-এ pallet বিতরণ দেখানো হয়। Truck-এর নাম থেকে `/trucks/:truckId`-এ যাওয়া যায়।

### ৮.৪ Emergencies — রিপোর্ট, affected cargo ও plan তৈরি

**তৈরি করার ধাপ:**

1. `/emergencies`-এ form খুললে truck dropdown (truck list থেকে), `type` (`COOLING_FAILURE`, `TEMPERATURE_BREACH`, `BREAKDOWN` বা `DELAY`), `severity` (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`), description ও optional `observedTemp` নেওয়া হয়। এখানেও editable `Idempotency-Key` field ও “New key” থাকে। API-তে এই resource-এর নাম `/api/v1/disruptions`।
2. Submit → `createEmergency(payload, idempotencyKey)` → `POST /api/v1/disruptions`, header `Idempotency-Key`, body উদাহরণ:

   ```json
   {
     "truckId": "<TRUCK-001-এর UUID>",
     "type": "COOLING_FAILURE",
     "severity": "CRITICAL",
     "description": "Cooling unit stopped responding.",
     "observedTemp": -5
   }
   ```

3. Backend নতুন emergency সৃষ্টি করলে response-এ truck, type, severity, `status: "DETECTED"` এবং `affectedShipments` snapshot আসে। একই key + একই payload replay হলে নতুন emergency, truck status change বা audit তৈরি হয় না; ভিন্ন payload হলে `409 IDEMPOTENCY_KEY_REUSED`। UI সফল হলে warning/success toast ও affected shipment summary দেখায় এবং related queries invalidate করে।
4. List-এ `GET /api/v1/disruptions` status, severity, type filter ও pagination সহ আসে। Row-এর edit action দিয়ে শুধু `severity`, `description`, `observedTemp` বদলানো যায় (`PATCH /api/v1/disruptions/:disruptionId`); truck, type বা status fixed থাকে। Delete action shared confirmation dialog দিয়ে `DELETE /api/v1/disruptions/:disruptionId` ডাকে; active rescue plan/allocation থাকলে backend `409 RESCUE_PLAN_ALREADY_PROCESSED` দেয়।
5. **Detail:** `/emergencies/:emergencyId` → `useEmergencyDetail` → `getEmergency` → `GET /api/v1/disruptions/:disruptionId`। Screen-এ severity/status badge, affected pallet ও shipment সংখ্যা, observed temperature, report description, **affected cargo snapshot** ও rescue plan-এর তালিকা দেখা যায়। Snapshotটি emergency তৈরির সময় ধরা হয়; পরে booking cancel বা allocation transfer হলেও snapshot নিজে বদলায় না, ফলে ইতিহাস একই থাকে।

**Rescue plan তৈরি:**

- Detail page-এর `EmergencyRescuePanel` “Generate rescue plan” বাটনে `generatePlan(disruptionId, 'BALANCED')` → `POST /api/v1/disruptions/:disruptionId/rescue-plans/generate` ডাকে (body `{ "strategy": "BALANCED" }`)। Response-এ `rescuePlanId`, `disruptionId`, `revision: 1`, `status: "PENDING_APPROVAL"`, `complete`, candidates, rejected candidates, limitations ও local triage `assistant` থাকে।
- Request চলাকালে বাটন disabled ও spinner দেখায়। Emergency status `DETECTED`, `PLANNING`, `PENDING_APPROVAL` বা `REJECTED` না হলে বাটন disabled; backend-ও `409 RESCUE_PLAN_ALREADY_PROCESSED` দেয়।
- সফল হলে response-এ `rescuePlanId`, `status: "PENDING_APPROVAL"`, `complete`, candidates, rejected candidates, limitations ও local triage `assistant` থাকে। UI “Rescue plan generated” ব্যানার ও “Open rescue plan” লিংক দেখায় এবং `['emergency', id]`, `['emergencies']`, `['rescue-plans']`, `['dashboard']` invalidate করে।
- ব্যর্থ হলে `ApiError.message` লাল alert-এ দেখানো হয়; query invalidate করে তাজা emergency/plan অবস্থা আনা হয়। Plan generation শুধু প্রস্তাব তৈরি করে; capacity reserve বা dispatch করে না।

### ৮.৫ Rescue plan detail — পর্যালোচনা, approve, execute ও reject

**Page load:** `/rescue-plans/:rescuePlanId` → `useRescuePlanDetail` → `getPlan` → `GET /api/v1/rescue-plans/:rescuePlanId`। Screen-এ থাকে:

- plan header: status ও completeness badge, coverage progress, revision/decision summary;
- local triage assistant panel: `local-heuristic · local-triage-v1`-এর summary, recommendation badge, risk flags, candidate notes এবং স্পষ্ট guardrail বার্তা যে assistant শুধু পরামর্শ দেয়;
- eligible candidate তালিকা: rank, score, score breakdown bar (distance, ETA, capacity fit, route compatibility), proposed pallets ও reasons;
- cargo coverage: প্রতি shipment-এ covered/partial/uncovered অবস্থা;
- rejected candidate তালিকা ও reasons;
- planner limitations; এবং
- decision panel (dispatcher label, approve/execute/reject)।

**Incomplete plan:** `plan.complete === false` হলে amber warning দেখায় কত pallet কভার হচ্ছে না; “Approve Plan” বাটন disabled থাকে এবং কারণ লেখা থাকে; backend-এ approve/execute গেলে `422 TRUCK_NOT_ELIGIBLE` দেয়। Reject করা যায় কারণসহ; অথবা fleet ঠিক করে আবার plan generate করা যায়।

**Approve (দুই ধাপের প্রথম ধাপ):**

1. Dispatcher label (default `Operations Team`) খালি রাখা যাবে না। “Approve Plan” ক্লিক করলে inline confirmation খোলে যেখানে কত pallet কোন কতগুলো truck-এ যাবে তা দেখানো হয়; “Confirm approve” ক্লিক করলে তবেই অনুরোধ যায়।
2. `approve()` → `approvePlan(rescuePlanId, { expectedRevision: plan.revision, dispatcher })` → `POST /api/v1/rescue-plans/:rescuePlanId/approve`।
3. সফল হলে toast “Rescue plan approved.” আসে এবং plan `APPROVED`, revision 2, source allocation transfer/release ও destination allocations `RESERVED` হয়; **এই ধাপে কোনো email যায় না**। `['rescue-plan', id]`-সহ emergencies, rescue-plans, trucks, bookings, dashboard, audit-logs, alerts ও parent emergency query invalidate হয়।
4. Refetch-এর পর plan panel-এ “Rescue approved” summary ও “Execute rescue” বাটন দেখায়।

**Execute (দুই ধাপের দ্বিতীয় ধাপ):**

1. শুধু `APPROVED` plan-এ “Execute rescue” বাটন দেখা যায়। ক্লিক করলে inline confirmation (“Execute rescue?”; allocation + dispatch email warning) খোলে; “Confirm execute” ক্লিক করলে অনুরোধ যায়।
2. `execute()` → `executePlan(rescuePlanId, { expectedRevision: plan.revision, dispatcher })` → `POST /api/v1/rescue-plans/:rescuePlanId/execute`।
3. সফল হলে toast “Rescue plan executed and dispatched.” আসে; plan `DISPATCHED`, revision 3, allocations `RESERVED → DISPATCHED`, emergency/disruption `DISPATCHED`; backend commit-এর পরে একবার best-effort MailHog dispatch email পাঠায়। Query invalidation approve-এর মতোই।
4. `409 RESCUE_PLAN_ALREADY_PROCESSED` (stale revision/duplicate/competing decision), `409 RESCUE_CAPACITY_CHANGED` বা `422 TRUCK_NOT_ELIGIBLE` এলে message plain-language alert-এ দেখানো হয় এবং plan/emergency query invalidate করে server-এর সর্বশেষ অবস্থা দেখানো হয়; success toast দেখা যায় না।

**Reject:**

- “Reject Plan” ক্লিক করলে reason field (সর্বোচ্চ ৫০০ অক্ষর) সহ inline confirmation আসে। খালি reason দিলে client-side error দেয়।
- `rejectPlan(rescuePlanId, { expectedRevision: plan.revision, dispatcher, reason })` → `POST /api/v1/rescue-plans/:rescuePlanId/reject`। সফল হলে toast “Rescue plan rejected.” এবং query invalidate হয়; plan আর approve/execute করা যায় না। Conflict হলে একইভাবে error + refetch।

**UI কখনো approve eligibility নিজে ঠিক করে না:** `complete`, capacity ও eligibility backend result থেকে আসে; `expectedRevision` server-এর দেওয়া `revision`; conflict হিসেবে আসা message UI-তে দেখানো হয়। Transaction, lock ও double-dispatch প্রতিরোধ জানার জন্য [backend ডকুমেন্টের rescue approve/execute](./workflow-backend-bn.md) দেখুন।

### ৮.৫.১ Rescue Operations ও “Approve Plan” — সম্পূর্ণ ব্যবহার ফ্লো (বাংলা)

**Rescue Operations (`/rescue-plans`) কোথায় কী করে:**

- `/rescue-plans` পেজ শুধু সব emergency-এর তৈরি rescue plan-এর তালিকা দেখায় — Plan, Truck, Emergency, Status, Revision, Coverage, Created ও Actions। এখানে সরাসরি Approve বাটন নেই।
- clipboard/“View plan” আইকনে ক্লিক করলে `/rescue-plans/:rescuePlanId` (Rescue Plan Review) খোলে; **Approve Plan**, **Execute rescue** ও **Reject Plan** সব এখানেই থাকে। “View emergency” আইকন দিয়ে parent emergency detail-এ যাওয়া যায়।

**Approve Plan disabled থাকে কেন:**

- `plan.complete === false` (যেমন `0 / 20 covered`, `0 eligible trucks`) হলে plan incomplete, তাই **Approve Plan** disabled থাকে এবং warning দেখায়: “Approval is blocked until every affected pallet is covered.” Backend-এ approve করলেও `422 TRUCK_NOT_ELIGIBLE` দেয়; এটি bypass করা যায় না।
- Planner-এ affected truck নিজে কখনো candidate হয় না; বাকি প্রতিটি truck-কে hard filter পাস করতে হয়:
  1. status `AVAILABLE`
  2. temperature zone পুরো affected cargo range ঢাকবে (যেমন `0 to 10°C`-এর জন্য `0..10`)
  3. route affected truck-এর `origin → destination`-এর সঙ্গে মিলবে (route missing হলে neutral policy কাজ করে)
  4. remaining/free pallet capacity > 0; এবং সব eligible truck-এর মোট free capacity ≥ total affected pallets
- Plan page-এর **Rejected candidates** section-এ প্রতিটি বাদ পড়া truck-এর reason লেখা থাকে; **Review emergency →** দিয়ে emergency-এ ফিরে fleet ঠিক করে আবার plan generate করা যায়।

**আপনার TRUCK-007 পরিস্থিতি (booking → emergency → incomplete plan):**

- `SHIP-SEED-1006`: `TRUCK-007`-এ বুক করা, route Panchagarh → Cox's Bazar, `0 to 10°C`, 20 pallet।
- `TRUCK-007`-এর জন্য `Delay` emergency তৈরি হলে affected cargo 20 pallet হয়। `DELAY` policy truck status বদলায় না; `BREAKDOWN` বা `COOLING_FAILURE` হলে truck `OUT_OF_SERVICE` এবং `TEMPERATURE_BREACH` হলে `MAINTENANCE` হয়।
- Generate rescue plan করলে plan `6448926f` (Revision 1, `PENDING_APPROVAL`, `Incomplete`, `0 / 20`) আসে, 6টি truck planner filter-এ বাদ পড়ে, 0 eligible; তাই **Approve Plan** disabled।
- ঠিক করার উপায়: **Trucks → Add Truck** করে আরেকটি spare truck বানান (যেমন `TRUCK-008`) — `AVAILABLE`, route Panchagarh → Cox's Bazar, temperature zone `0 to 10°C` বা তার চেয়ে বড় (min ≤ 0, max ≥ 10), `totalCapacity` ≥ 20 এবং active allocation এমন রাখুন যেন free capacity 20-এর কম না হয়। (চাইলে একাধিক eligible truck-এর free capacity মিলেও 20 cover করা যায়।) এরপর `TRUCK-007` emergency-এ ফিরে **Generate Rescue Plan** আবার চাপলে নতুন complete plan আসবে (`20 / 20`), যেটার **Approve Plan** সক্রিয় হবে। আগের incomplete plan Reject (কারণসহ) করে দিন বা রেখে দিন — নতুন plan-ই ব্যবহার করুন।

**সম্পূর্ণ ধাপে ধাপে ফ্লো (Truck তৈরি থেকে rescue dispatch):**

1. **Trucks:** cargo truck (যেমন `TRUCK-007`) ও অন্তত একটি compatible spare truck (available + route + temperature zone + যথেষ্ট free capacity) প্রস্তুত করুন। একটাই truck থাকলে সেটি নিজের rescue candidate হতে পারে না।
2. **Bookings:** cargo truck-এ shipment বুক করুন (`POST /api/v1/bookings`, `Idempotency-Key`); `CONFIRMED` allocation থেকে capacity ধরা পড়ে। এই allocation-ই পরে emergency-এর affected cargo হয়।
3. **Emergencies:** `TRUCK-007`-এর জন্য emergency রিপোর্ট করুন (`POST /api/v1/disruptions`, `Idempotency-Key`); affected shipment/pallet snapshot তৈরি হয় ও type অনুযায়ী truck status policy চলে।
4. **Emergency detail:** **Generate Rescue Plan** (`POST /api/v1/disruptions/:disruptionId/rescue-plans/generate`) → planner অন্য truck filter ও score করে plan বানায় (`PENDING_APPROVAL`, `revision: 1`)।
5. **Rescue Operations / Emergency detail:** plan incomplete হলে Reject করুন বা fleet ঠিক করে নতুন plan generate করুন; complete হলে **Open latest plan →** / clipboard **View plan** দিয়ে `/rescue-plans/:rescuePlanId`-এ যান।
6. **Rescue Plan Review → Decision:** Dispatcher label দিন → **Approve Plan** → inline confirmation → **Confirm approve**। Plan `APPROVED` (revision +1), source allocation transfer/release ও destination allocation `RESERVED` হয়; **এই ধাপে কোনো email যায় না**।
7. **Rescue Plan Review → Execute:** “Rescue approved” summary-তে **Execute rescue** → **Confirm execute**। Plan `DISPATCHED` (revision +1), rescue allocation `DISPATCHED`, emergency `DISPATCHED`, এবং একবার MailHog dispatch email যায় (`http://localhost:8025`)।
8. **Rescue Operations ও Audit log:** status `Pending approval → Approved → Dispatched` (বা `Rejected`) দেখা যায়; audit log-এ `RESCUE_PLAN_GENERATED`, `RESCUE_PLAN_APPROVED`, `RESCUE_PLAN_DISPATCHED` (বা reject/conflict) event থাকে; dashboard/truck/booking capacity refresh হয়।
9. **Conflict হলে:** stale `expectedRevision`, duplicate বা competing decision-এ `409 RESCUE_PLAN_ALREADY_PROCESSED`; capacity/temperature বদলালে `409 RESCUE_CAPACITY_CHANGED` বা `422 TRUCK_NOT_ELIGIBLE` plain-language alert আসে এবং plan/emergency query refetch হয়ে সর্বশেষ অবস্থা দেখায়; success toast দেখানো হয় না।

### ৮.৫.২ Load Tests (Simulations)

- **Route:** `/simulations` → `Simulations.Layout`, sidebar-এর `Load Tests` আইটেম থেকে reachable।
- **UI:** দুটি card — **Flash Surge** (`attempts` 2–20, `palletCount` 1–20, optional `capacity` 1–100 এবং demand-এর কম) ও **Retry Storm** (`attempts` 2–20, `palletCount` 1–20)। প্রতিটি কার্ডের নিজের pending/result/error state থাকে; form validation Zod দিয়ে হয়।
- **Execution:** `useSimulations` → `runFlashSurge` → `POST /api/v1/simulations/flash-surge` অথবা `runRetryStorm` → `POST /api/v1/simulations/retry-storm`। Backend isolated synthetic truck-এ real concurrent booking/idempotency service চালিয়ে PostgreSQL-derived `oversold`/`idempotencyHeld` সহ ফল দেয় এবং cleanup করে; UI শুধু ফল দেখায়, নিজে হিসাব করে না।
- সফল run-এ `['trucks']`, `['bookings']`, `['audit-logs']`, `['dashboard']` query invalidate হয় (synthetic truck cleanup ও audit entry-র কারণে)।

### ৮.৬ Audit log

- `/audit-logs` → inline `useQuery` → `listAuditLogs(query)` → `GET /api/v1/audit-logs`। Query params: `entityType`, `entityId`, `action`, `from`, `to`, `page`, `limit`।
- Screen-এ filter bar ও paginated table; প্রতিটি row actor, action, entityType/entityId, metadata ও সময় দেখায়। Audit log **read-only ও append-only**; edit বা delete action নেই।
- Loading skeleton, error + retry, empty state ও filled table সবই আছে। Pagination meta (`page`, `limit`, `total`) দিয়ে পরের/আগের page আনা হয়।

### ৮.৭ Shared edit, delete ও deep-link আচরণ

- **Shared ConfirmDialog:** Truck, emergency, rescue plan delete এবং booking cancel—সব ক্ষেত্রে একই নকশা: pending spinner সহ confirm, inline error alert, success-এ toast ও সংশ্লিষ্ট key invalidation। ব্যর্থ হলে dialog বন্ধ করে success দেখানো হয় না।
- **Edit forms:** Truck create/edit একই form-এর দুই mode; booking edit shipment field পুনরায় বরাদ্দ করে; emergency edit শুধু report field বদলায়। Edit-এর পর সংশ্লিষ্ট list/detail query invalidate হয়।
- **Deep link ও highlight:** Global search অথবা সরাসরি URL-এর `search`, `shipmentReference`, `highlight` param page খুললে hook সেগুলো পড়ে filter বসায় এবং `DataTable` মিলে যাওয়া row-তে scroll করে highlight করে; detail header-ও `highlight` param মিললে highlight state দেখায়। URL param পরিবর্তন `router.replace(..., { scroll: false })` দিয়ে করা হয়, যাতে পৃষ্ঠা পুরো reload না হয়।

### ৮.৮ একটি ছবিতে পুরো operations journey

```mermaid
flowchart TD
  A["/trucks — ট্রাক তৈরি বা সম্পাদনা (expectedVersion)"] -->|"POST/PATCH /api/v1/trucks"| B["ফ্লিট প্রস্তুত — AVAILABLE ট্রাক"]
  B --> C["/bookings — নতুন বুকিং ফর্ম"]
  C -->|"POST /api/v1/bookings + Idempotency-Key"| D{"বুকিং সম্পন্ন?"}
  D -->|"হ্যাঁ"| E["CONFIRMED + allocations + success toast + query refresh"]
  D -->|"না — 409/422"| F["একই ফর্ম; পরিষ্কার conflict/error message"]
  E --> G["/emergencies — Idempotency-Key সহ disruption report"]
  G -->|"POST /api/v1/disruptions"| H["Disruption DETECTED + affected cargo + truck status policy"]
  H --> I["/emergencies/:emergencyId — Generate plan"]
  I -->|"POST /api/v1/disruptions/:disruptionId/rescue-plans/generate"| J{"plan.complete?"}
  J -->|"না"| K["Amber warning; Approve disabled; Reject বা নতুন plan"]
  J -->|"হ্যাঁ"| L["/rescue-plans/:rescuePlanId — candidate ও triage পর্যালোচনা"]
  L --> M{"Dispatcher decision"}
  M -->|"Approve + confirm + expectedRevision"| N["POST /api/v1/rescue-plans/:rescuePlanId/approve → APPROVED / RESERVED (no email)"]
  N -->|"Execute + confirm + expectedRevision"| P2["POST /api/v1/rescue-plans/:rescuePlanId/execute → DISPATCHED + one dispatch email"]
  M -->|"Reject + reason"| O["POST /api/v1/rescue-plans/:rescuePlanId/reject → REJECTED"]
  P2 --> P["Query invalidate + success toast + Audit/Dashboard আপডেট"]
  O --> P
  N -.->|"409 conflict"| Q["Plain-language alert + stale plan refresh"]
  O -.->|"409 conflict"| Q
  P2 -.->|"409 conflict"| Q
```

**ধাপে ধাপে (একই seed উদাহরণ অনুসারে):**

1. `/trucks`-এ `TRUCK-001` (ক্যাপাসিটি ১০, `-25..-15°C`, Dhaka → Chattogram) ও `TRUCK-003` (ক্যাপাসিটি ১২, `-25..-15°C`, একই রুট, `AVAILABLE`) প্রস্তুত থাকে। Seed-এ `TRUCK-001` ইতিমধ্যে `SHIP-SEED-1001`-এর ৮টি প্যালেট active allocation নিয়ে ২টি স্লট খালি রেখেছে এবং `OUT_OF_SERVICE` অবস্থায় আছে; `GET /api/v1/trucks/:truckId/slots` সেই derived slot map দেখায়।
2. `/bookings`-এ নতুন shipment বুকিং করলে UI `Idempotency-Key` সহ `POST /api/v1/bookings` পাঠায় (optional `deliveryBy`/`spoilageDeadline`)। সফল response-এ `CONFIRMED` ও truck-wise allocation দেখানো হয়; ব্যর্থ/conflict হলে একই form-এ পরিষ্কার বার্তা থাকে।
3. `/emergencies`-এ `TRUCK-001`-এর জন্য `COOLING_FAILURE` রিপোর্ট করলে disruption `DETECTED` হয়, affected cargo snapshot-এ `SHIP-SEED-1001`-এর ৮টি প্যালেট আসে এবং truck status policy অনুযায়ী ট্রাক `OUT_OF_SERVICE` হয়। Seed-এ এই disruption ও তার একটি rescue plan আগেই উপস্থিত থাকে; UI সেটি detail page-এ দেখায়।
4. Emergency detail-এ “Generate rescue plan” চাপলে backend planner চলে। `TRUCK-003` temperature ও route-এ মিলে যায় এবং `AVAILABLE`; `TRUCK-002`/`TRUCK-005` status বা তাপমাত্রায় বাদ পড়ে, `TRUCK-004` তাপমাত্রা ও রুটে বাদ পড়ে। Plan-এ ৮টি প্যালেটের জন্য `TRUCK-003` প্রস্তাব আসে, `complete: true` হয় এবং triage assistant একটি advisory summary দেয়; plan response-এ `disruptionId` ও `revision: 1` থাকে।
5. Rescue plan detail-এ candidate score breakdown, reasons, rejected reasons, limitations ও assistant পর্যালোচনা করে dispatcher label দিয়ে Approve (confirmation) করা হয়; UI `expectedRevision: plan.revision` পাঠায়। সফল হলে plan `APPROVED`, revision 2, source allocation transfer/release ও rescue allocation `RESERVED` হয়; এই ধাপে email যায় না। এরপর “Execute rescue” → confirm করলে UI `expectedRevision` পাঠায়; plan `DISPATCHED`, revision 3, allocations `DISPATCHED`, disruption `DISPATCHED`, audit ও এক MailHog dispatch email ঘটে; UI toast দেখায় ও সব সংশ্লিষ্ট query refresh করে। অন্য কেউ একই সময়ে decision নিলে একজনের সফল হয় এবং অন্যজনের UI `409 RESCUE_PLAN_ALREADY_PROCESSED` বার্তা সহ তাজা plan দেখায়।
6. `/simulations`-এর Load Tests screen-এ Flash Surge/Retry Storm চালালে `POST /api/v1/simulations/*` যায়; ফলাফলে `oversold: false` / `idempotencyHeld: true` ও counts DB-derived হিসেবে দেখায়।
7. Truck detail-এ `POST /api/v1/trucks/:truckId/telemetry` চালালে breach/non-breach ফল, truck status ও সৃষ্টি/reuse হওয়া disruption দেখা যায়।
8. Audit log screen-এ প্রতিটি ধাপের `BOOKING_CREATED`, `EMERGENCY_CREATED`, `TRUCK_TELEMETRY_RECORDED`, `RESCUE_PLAN_GENERATED`, `RESCUE_PLAN_APPROVED`, `RESCUE_PLAN_DISPATCHED`, `SIMULATION_*_COMPLETED` ইত্যাদি event দেখা যায়; dashboard আবার নতুন capacity ও disruption অবস্থা দেখায়।

---

## ৯. কোয়ালিটি, টেস্ট, কনফিগ ও ডেভেলপমেন্ট কমান্ড

### ৯.১ Environment ও কনফিগারেশন

| Variable              | বাংলা ব্যাখ্যা                                                         | ডিফল্ট / ব্যবহার                                                       |
| --------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL` | Backend API-এর base address; `services/http` এর সঙ্গে `/api/v1` জুড়ে দেয়। | ডিফল্ট `http://localhost:4000`; Docker Compose-এ build arg হিসেবে যায় |
| `NEXT_PUBLIC_APP_ENV` | ব্রাউজারে দেখা অ্যাপের environment label।                              | `development`, `test` বা `production`                                |

দুটোই `src/config/env.ts`-এ Zod দিয়ে একবার যাচাই হয়। `.env` কখনো commit করা হয় না; শুধু নিরাপদ placeholder সহ `.env.example` থাকে। `NEXT_PUBLIC_*` ব্যতীত অন্য env ব্রাউজারে যায় না, এবং এখানে কোনো secret রাখা নিষিদ্ধ।

### ৯.২ টেস্টিং স্তর

| স্তর                      | কী যাচাই হয়                                                                                                                     | উদাহরণ                                                                                                                     |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| **Page test**            | mock করা domain service নিয়ে বাস্তব user interaction: loading/empty/error, form, confirm dialog, highlight, idempotencyKey field | `Trucks.Tests.tsx`, `Bookings.Tests.tsx`, `EmergencyDetail.Tests.tsx`, `RescuePlanDetail.Tests.tsx`, `Dashboard.Tests.tsx` |
| **Hook test**            | query loading, mutation, invalidation, modal/decision state                                                                     | `useTrucks.Tests.ts`, `useBookings.Tests.ts`, `useRescuePlanDetail.Tests.ts`, `useGlobalSearch.Tests.ts`                   |
| **Service test**         | HTTP path, payload, envelope parsing, typed error                                                                               | `services/http`, `bookings`, `emergencies`, `rescue`, `audit`, `dashboard`, `search`, `simulations`, `trucks` test        |
| **Component/store test** | shared UI আচরণ ও Zustand state                                                                                                  | `DataTable`, `GlobalSearch`, `ConfirmDialog`, `ErrorView`, `alerts` store, `commandPalette` store                          |
| **Marketing test**       | Landing/Privacy/Terms/Contact content ও video/demo helper                                                                       | `Landing.Tests.tsx`, `LandingDemo.Utils.Tests.ts`                                                                          |

Page test-এ domain service mock করা হয়, কিন্তু final app-এ সব mutation আসল backend-এ যায় — এটি দুটি আলাদা বিষয়। Mock কেবল UI-এর error/loading/conflict আচরণ পরীক্ষা করার জন্য service seam-এর পেছনে থাকে; component-এর ভেতরে fake data রাখা হয় না।

### ৯.৩ কমান্ড ও প্রতিটি চেকের কাজ

| কমান্ড (`frontend/` থেকে) | কাজ                                                              |
| ------------------------ | ---------------------------------------------------------------- |
| `pnpm dev`               | Next.js development server, `http://localhost:3000`              |
| `pnpm build`             | production build; Docker runtime-এর standalone build-ও এখান থেকে |
| `pnpm start`             | production build চালানো                                          |
| `pnpm typecheck`         | `tsc --noEmit` — type error ধরা                                  |
| `pnpm lint`              | ESLint                                                           |
| `pnpm format:check`      | Prettier ফরম্যাট যাচাই                                            |
| `pnpm test`              | Vitest test run                                                  |
| `pnpm check`             | `typecheck + lint + format:check + test`; **build নয়**           |

শেষ করার আগে সাধারণত `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm build` চালানো হয় এবং `frontend/skill-docs/13-review-checklist.md`-এর structure ও token নিয়ম মিলিয়ে দেখা হয়। TypeScript strict, `any` নিষিদ্ধ, pending অবস্থায় নিয়ন্ত্রণ disabled, mutation-এ query invalidation, accessible markup ও token-ভিত্তিক styling—এগুলো সব frontend কাজের অপরিহার্য অংশ।

---

## ১০. ফ্রন্টএন্ড টার্ম গ্লসারি (বাংলা ব্যাখ্যা)

নিচের তালিকাগুলো এই ডকুমেন্ট ও প্রকল্পে ব্যবহৃত প্রায় প্রতিটি প্রযুক্তি, ডিজাইন, ডোমেইন ও অ্যাসাইনমেন্ট-সংশ্লিষ্ট শব্দ ব্যাখ্যা করে। একই শব্দ backend ডকুমেন্টেও একই অর্থে ব্যবহৃত হয়েছে।

### ১০.১ প্ল্যাটফর্ম, রাউটিং ও UI স্তর

| টার্ম                                  | বাংলা ব্যাখ্যা                                                                                            | এই প্রজেক্টে কোথায়                                                                                           |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| **TypeScript ecosystem**              | Frontend ও backend দুটিই TypeScript-এ লেখা; একই ভাষা ও type system দুই দিকে।                              | পুরো repo; assignment-এর language mandate                                                                   |
| **TypeScript**                        | JavaScript-এ static type যোগ করা ভাষা; ভুল data shape compile-time-এ ধরা পড়ে।                            | সব `.ts`/`.tsx`                                                                                            |
| **Strict mode**                       | TypeScript-এর কঠোর type-checking; implicit `any`, null-সমস্যা ইত্যাদি ধরে।                                | `tsconfig.json`; সব app code ও test                                                                        |
| **`any` নিষিদ্ধ**                      | যেকোনো type গ্রহণ করা `any` ব্যবহার না করে `unknown` দিয়ে সীমান্তে যাচাই করে narrow করা।                   | service, props, test সব জায়গায়                                                                             |
| **JSX / TSX**                         | JavaScript/TypeScript-এর ভেতরে HTML-এর মতো markup লেখার syntax; `.tsx` ফাইলে React component থাকে।      | সব `X.Component.tsx`, `X.Layout.tsx`                                                                       |
| **React**                             | UI component ও state-driven render-এর library।                                                          | components, hooks, pages                                                                                   |
| **Component**                         | পুনঃব্যবহারযোগ্য UI একক; props নিয়ে output দেখায়।                                                          | atoms → pages                                                                                              |
| **Props**                             | প্যারেন্ট component থেকে child component-এ পাঠানো input।                                                  | সব component                                                                                               |
| **Hook**                              | `use...` নামের ফাংশন যা component-এ state, effect বা data logic ব্যবহার করে; এখানে hook কখনো JSX দেয় না। | `src/hooks/useX/`                                                                                          |
| **State**                             | সময়ের সঙ্গে বদলানো মান যা UI পুনরায় রেন্ডার করায়।                                                          | query state, hook-local state, Zustand store                                                               |
| **Next.js**                           | React-ভিত্তিক framework; routing, server rendering ও build tooling দেয়।                                  | `frontend/` পুরোটাই                                                                                         |
| **App Router**                        | Next.js-এর `src/app/` ফোল্ডারভিত্তিক router; `page.tsx`, `layout.tsx`, dynamic segment স্বীকৃত।             | `src/app/**/page.tsx`                                                                                      |
| **Route entry (`page.tsx`)**          | একটি URL-এর পাতলা entry ফাইল; আসল screen component import করে।                                          | `src/app/trucks/page.tsx` ইত্যাদি                                                                           |
| **Root layout (`layout.tsx`)**        | পুরো app-এর common HTML shell, font, metadata ও providers ধরে রাখে।                                      | `src/app/layout.tsx`                                                                                       |
| **Providers**                         | Client-side context/Provider (TanStack Query, toast/tooltip, global search) বসানোর wrapper।             | `src/app/providers.tsx`                                                                                    |
| **Dynamic route segment**             | URL-এর বদলানো অংশ; যেমন `[truckId]` আসল truck id ধরে।                                                   | `/trucks/[truckId]`, `/bookings/[bookingId]`, `/emergencies/[emergencyId]`, `/rescue-plans/[rescuePlanId]` |
| **Route segment**                     | URL পথের এক অংশ; lowercase kebab-case রাখা হয়।                                                          | `rescue-plans`, `audit-logs`                                                                               |
| **`<Suspense>`**                      | data/route part রেন্ডার হওয়ার আগে fallback দেখানোর boundary; `useSearchParams`-যুক্ত route-এ দরকার।        | trucks/bookings/emergency/plan route entry                                                                 |
| **Error boundary (`error.tsx`)**      | Render error ধরে fallback ও retry দেখায়।                                                                | `src/app/error.tsx`, `ErrorView`                                                                           |
| **Not found (`not-found.tsx`)**       | অজানা route-এর 404 screen।                                                                              | `src/app/not-found.tsx`                                                                                    |
| **Metadata**                          | পৃষ্ঠার title/description ইত্যাদি তথ্য।                                                                     | `layout.tsx` ও route metadata                                                                              |
| **Server Component**                  | Next.js-এর server-এ রেন্ডার হওয়া ডিফল্ট component; browser hook চালায় না।                                 | static/marketing shell                                                                                     |
| **Client Component / `"use client"`** | Browser interactivity, hook, event বা browser API দরকার এমন ফাইলের directive।                           | providers, data screen, forms                                                                              |
| **`next/font/google`**                | Google font optimize করে self-host করার Next helper।                                                    | Poppins (`--font-poppins`)                                                                                 |
| **`next/navigation` API**             | App Router-এর `useRouter`, `usePathname`, `useSearchParams` ইত্যাদি।                                     | search filter, highlight, search navigation                                                                |
| **Barrel (`index.ts`)**               | একটি ফোল্ডারের public export-গুলো এক ফাইলে প্রকাশ করা।                                                     | components, hooks, services, utils                                                                         |
| **Path alias `@/`**                   | `src/`-এর দিকে নির্দেশ করা import shorthand।                                                             | component/service import                                                                                   |
| **Naming convention**                 | `X.Component.tsx`, `X.Layout.tsx`, `X.Types.ts`, `X.Services.ts`, `X.Tests.ts` ইত্যাদি নামের একক রীতি।   | সব feature folder                                                                                          |
| **Atoms**                             | সবচেয়ে ছোট UI একক — Button, Badge, Input, Icon, Skeleton।                                               | `components/atoms/`                                                                                        |
| **Molecules**                         | কয়েকটি atom-এর সমন্বয় — Field, FormField, GlobalSearch, Empty।                                           | `components/molecules/`                                                                                    |
| **Organisms**                         | বড় UI section — DataTable ইত্যাদি।                                                                       | `components/organisms/`                                                                                    |
| **Templates**                         | পেজের বাইরের layout ও overlay shell — MainLayout, Modal, ErrorView, ConfirmDialog।                      | `components/templates/`                                                                                    |
| **Pages**                             | একটি নির্দিষ্ট screen-এর page component ও তার query/mutation wiring।                                      | `components/pages/operations/`                                                                             |
| **One-way layering**                  | নিচের স্তর উপরের স্তরকে কখনো import করে না; page অন্য page import করে না।                                  | architecture rule                                                                                          |
| **Tailwind CSS v4**                   | Utility-first CSS framework; `@theme` token-কে utility class-এ রূপ দেয়।                                  | `globals.css` ও সব component                                                                               |
| **Utility class**                     | ছোট এক-কাজের CSS class; যেমন `p-4`, `bg-surface`, `text-danger`, `rounded-2xl`।                         | JSX className                                                                                              |
| **`@theme`**                          | Tailwind v4-এর CSS directive; design token-গুলোকে theme variable বানায়।                                  | `src/styles/globals.css`                                                                                   |
| **Design token**                      | রঙ, spacing, font, radius, shadow ইত্যাদির নামযুক্ত মান।                                                   | `src/styles/tokens/`                                                                                       |
| **CSS Module**                        | component-ভিত্তিক আলাদা `.module.css` ফাইল; এই প্রজেক্টে **ব্যবহৃত হয় না**।                                  | Tailwind utility-ই styling-এর উপায়                                                                         |
| **`cn()`**                            | `clsx` + `tailwind-merge` দিয়ে conditional class ও conflict সমাধান।                                     | `utils/ClassNames.Utils.ts`                                                                                |
| **Poppins**                           | অ্যাপের global font family; headings ও body-তে ব্যবহৃত।                                                    | `layout.tsx` font, token typography                                                                        |
| **Breakpoint**                        | responsive design-এর নির্দিষ্ট screen width সীমা।                                                         | mobile/tablet/desktop utility                                                                              |
| **Base UI (`@base-ui/react`)**        | Accessible interactive primitive-এর ভিত্তি (dialog, popover, select ইত্যাদি)।                             | atoms/molecules/templates                                                                                  |
| **`cmdk`**                            | Command/search menu-এর UI primitive।                                                                    | `GlobalSearch` / command palette                                                                           |
| **`lucide-react`**                    | Icon set; shared `Icon` atom-এর ভিত্তি।                                                                  | বাটন, বাটন-আইকন, badges                                                                                    |
| **Recharts**                          | React chart library; dashboard temperature donut-এর জন্য।                                                | `DashboardCharts`                                                                                          |

### ১০.২ ডেটা, স্টেট, ফর্ম, নেটওয়ার্ক ও API

| টার্ম                               | বাংলা ব্যাখ্যা                                                                                                                       | এই প্রজেক্টে কোথায়                                                                       |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| **Server state**                   | Backend থেকে আসা তালিকা/বিস্তারিত ডেটা; এর authoritative source backend।                                                            | trucks, bookings, emergencies, plans, audit logs                                       |
| **Client/UI state**                | শুধু ব্রাউজারে থাকা অবস্থা; যেমন modal খোলা, ফিল্টার, dispatcher নাম।                                                                   | hooks, local state, Zustand                                                            |
| **TanStack Query**                 | Server state-এর query cache, mutation, refetch ও invalidation library।                                                             | `useQuery`, `useMutation`                                                              |
| **`QueryClientProvider`**          | TanStack Query-এর cache client পুরো app-এ দেওয়ার provider।                                                                          | `providers.tsx`                                                                        |
| **`useQuery`**                     | GET-ধরনের সার্ভার ডেটা আনার hook; data, pending, error ও refetch দেয়।                                                               | list/detail screen hooks                                                               |
| **`useMutation`**                  | ডেটা পরিবর্তনের অনুরোধ (POST/PATCH/DELETE) সামলানোর hook।                                                                            | create/update/delete/approve/reject                                                    |
| **Query key**                      | Query cache-এর অনন্য পরিচয়; domain ও filter/id মিলিয়ে গঠিত।                                                                         | `['bookings', query]`, `['emergency', id]`                                             |
| **Query cache**                    | আগের API response ব্রাউজারে সাময়িকভাবে রাখা কপি।                                                                                    | TanStack Query memory cache                                                            |
| **Cache invalidation**             | পুরোনো query-কে “stale” বলে চিহ্নিত করা, যাতে আবার API থেকে আনা হয়।                                                                  | `invalidateQueries`                                                                    |
| **Refetch**                        | সক্রিয় query-র জন্য আবার API call চালানো।                                                                                            | success/error-এর পর, Retry বাটন                                                        |
| **Stale data**                     | server-এ বদলে যাওয়া পুরোনো ডেটা; conflict হলে invalidate করে সরানো হয়।                                                              | mutation error handling                                                                |
| **`retry: false`**                 | Query ব্যর্থ হলে TanStack Query নিজে থেকে বার বার চেষ্টা না করা; UI-তে Retry দেওয়া হয়।                                                | QueryClient defaults                                                                   |
| **`refetchOnWindowFocus: false`**  | ব্রাউজার tab-এ ফিরলে নিজে থেকে ধরে ধরে reload না করা।                                                                               | QueryClient defaults                                                                   |
| **`isPending`**                    | প্রথমবার data আসার অপেক্ষা চলছে কি না।                                                                                               | skeleton/loading                                                                       |
| **`isError` / `isFetching`**       | অনুরোধ ব্যর্থ হয়েছে কি না / পটভূমিতে refetch চলছে কি না।                                                                               | error state, retry spinner                                                             |
| **Loading / pending state**        | উত্তর এখনো আসেনি বা কাজ চলছে; UI এ সময় কাজ disable রাখে।                                                                            | সব data view ও mutation                                                                |
| **Empty state**                    | অনুরোধ সফল কিন্তু কোনো item নেই; পরের কাজের নির্দেশ থাকে।                                                                              | list/detail empty view                                                                 |
| **Error state**                    | API/network ব্যর্থ; পরিষ্কার বার্তা ও retry/back পথ।                                                                                   | `StateBlock`, `ErrorView`                                                              |
| **Filled state**                   | ডেটা এসেছে এবং screen পূর্ণ তথ্য দেখাচ্ছে।                                                                                             | আসল data view                                                                          |
| **Conflict state**                 | একই resource নিয়ে অন্য কাজ বা capacity বদলেছে; server conflict message দেখানো হয়।                                                   | 409/422 error handling                                                                 |
| **Zustand**                        | ছোট global UI state-এর lightweight store library।                                                                                  | alerts, commandPalette                                                                 |
| **Store**                          | একটিমাত্র shared UI মান ও action ধরে রাখা জায়গা।                                                                                    | `src/store/alerts`, `commandPalette`                                                   |
| **Local state**                    | এক component/hook-এর নিজের state; অন্য screen-এর সঙ্গে শেয়ার হয় না।                                                                  | filter, modal, form mode                                                               |
| **URL state**                      | URL query string-এ রাখা shareable filter/highlight।                                                                                | `search`, `shipmentReference`, `highlight`                                             |
| **`react-hook-form`**              | ফর্ম ইনপুট, submit ও error state সামলানোর library।                                                                                   | truck, booking, emergency forms                                                        |
| **Zod**                            | TypeScript-এর সঙ্গে মেলে এমন schema validation library; runtime ইনপুট যাচাই করে।                                                     | form schema, `config/env.ts`                                                           |
| **Resolver**                       | form library-এর সঙ্গে validation schema যুক্ত করার bridge; এখানে `@hookform/resolvers/zod`।                                           | form validation                                                                        |
| **Field error**                    | নির্দিষ্ট ইনপুটের নিচে দেখানো validation বার্তা।                                                                                       | form submission ব্যর্থ হলে                                                               |
| **Axios**                          | Promise-ভিত্তিক HTTP client।                                                                                                        | শুধু `services/http`                                                                     |
| **`httpClient`**                   | Base URL, timeout ও JSON header বসানো একক Axios instance।                                                                          | `http.config.ts`                                                                       |
| **Base URL / `baseURL`**           | সব API path-এর আগে বসানো মূল ঠিকানা।                                                                                                | `${NEXT_PUBLIC_API_URL}/api/v1`                                                        |
| **Timeout**                        | নির্দিষ্ট সময়ের বেশি অনুরোধ চললে সেটি বাতিল করা।                                                                                      | 15000 ms                                                                               |
| **Service boundary**               | API call-গুলোকে component থেকে আলাদা করে service-এর পেছনে রাখা স্তর।                                                                 | `services/<domain>/`                                                                   |
| **Domain service**                 | নির্দিষ্ট domain-এর typed API ফাংশন; যেমন `listTrucks`, `approvePlan`।                                                               | `services/trucks`, `bookings`, `emergencies`, `rescue`, `audit`, `dashboard`, `search` |
| **Page service (`X.Services.ts`)** | পেজের দরকারি সামান্য mapping/loading wrapper যা domain service ডাকে।                                                                | pages-এর `X.Services.ts`                                                               |
| **REST / HTTP method**             | API ডিজাইনের ধরন; `GET` পড়ে, `POST` তৈরি/action করে, `PATCH` আংশিক বদলায়, `DELETE` মুছে দেয়।                                        | সব API endpoint                                                                        |
| **Endpoint**                       | API-র একটি নির্দিষ্ট URL ও method।                                                                                                   | `/api/v1/trucks`, `/api/v1/bookings`, `/api/v1/disruptions`, `/api/v1/trucks/:truckId/telemetry` |
| **Request body**                   | POST/PATCH-এ পাঠানো JSON ডেটা।                                                                                                     | booking/emergency/truck form                                                           |
| **Header**                         | অনুরোধের সঙ্গে পাঠানো মেটাডেটা; এখানে গুরুত্বপূর্ণ `Idempotency-Key`।                                                                     | booking ও emergency create                                                             |
| **`Idempotency-Key`**              | একই লজিক্যাল অনুরোধ চিনে রাখার ক্লায়েন্টের দেওয়া কী; একই কী ও একই payload পুনরাবৃত্তি হলে নতুন রেকর্ড হয় না।                                | `createBooking`, `createEmergency`, `submitTelemetry`, ফর্মের key field                 |
| **Idempotent replay**              | একই key ও একই payload আবার এলে আগের সংরক্ষিত ফলাফল ফেরত পাওয়া, নতুন কাজ না হওয়া।                                                     | booking/emergency create response                                                      |
| **Key reuse conflict**             | একই key কিন্তু ভিন্ন payload — server `409 IDEMPOTENCY_KEY_REUSED` দেয়।                                                               | form error message                                                                     |
| **Success envelope**               | সফল API response-এর ধাঁচ: `{ data, meta? }`।                                                                                        | `http.service.ts`                                                                      |
| **Error envelope**                 | ব্যর্থ API response-এর ধাঁচ: `{ error: { code, message, details } }`।                                                                 | `http.service.ts`                                                                      |
| **`ApiError`**                     | Frontend-এর typed error class; `status`, `code`, `message`, `details` রাখে।                                                        | domain service / hooks                                                                 |
| **HTTP status 200 / 201**          | সফল read/action (200) বা নতুন resource তৈরি (201)।                                                                                  | GET/POST সফল হলে                                                                       |
| **HTTP status 400**                | অনুরোধের গঠন/মান ভুল বা `Idempotency-Key` নেই।                                                                                       | validation errors                                                                      |
| **HTTP status 404**                | অনুরোধ করা resource/route নেই।                                                                                                      | অজানা id/route                                                                         |
| **HTTP status 409**                | Capacity, idempotency, shipment বা plan state-এর conflict।                                                                         | booking/rescue conflict                                                                |
| **HTTP status 422**                | অনুরোধ গঠন ঠিক কিন্তু business rule ভঙ্গ (যেমন temperature compatible truck নেই)।                                                      | `NO_TEMPERATURE_COMPATIBLE_TRUCK`, `TRUCK_NOT_ELIGIBLE`                                |
| **HTTP status 500 / 503**          | অপ্রত্যাশিত server error / database অনুপলব্ধ; UI বার্তা ও retry দেখায়।                                                                  | error state                                                                            |
| **Pagination**                     | বড় তালিকাকে `page` ও `limit` দিয়ে ভাগ করা; `meta.total` মোট সংখ্যা দেয়।                                                             | list screen                                                                            |
| **Query parameters**               | URL-এর `?status=...&page=...` ধরনের filter/ options।                                                                               | list filter, search                                                                    |
| **Debounce**                       | দ্রুত বারবার পরিবর্তন হলে কিছু সময় অপেক্ষা করে শেষ মান নিয়ে কাজ করা; এখানে search 250ms।                                                | truck/booking filter, global search                                                    |
| **Deep link**                      | নির্দিষ্ট screen/filter/highlight-এ সরাসরি যাওয়া URL।                                                                                | global search results                                                                  |
| **Highlight param**                | `?highlight=<id>` দিয়ে মিলে যাওয়া row/header হাইলাইট করা।                                                                          | list/detail route                                                                      |
| **UI cache বনাম server cache**     | TanStack Query ব্রাউজারের UI cache; Redis backend-এর GET response cache; authoritative capacity/idempotency কখনো cache থেকে আসে না। | `services/http`, backend cache                                                         |
| **`X-Cache` header**               | Backend read cache-এর ফল `HIT`/`MISS`/`BYPASS` জানায়; UI-এর business logic এর ওপর নির্ভর করে না।                                    | backend cache middleware                                                               |
| **`Cache-Control: no-store`**      | ব্রাউজার যেন API response স্থায়ীভাবে cache না করে; backend সব `/api/v1` response-তে এই header দেয়।                                  | API responses                                                                          |
| **`NEXT_PUBLIC_*` env**            | ব্রাউজারে নিরাপদে যাওয়ার জন্য `NEXT_PUBLIC_` prefix-যুক্ত env; এতে secret রাখা নিষিদ্ধ।                                                 | `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_ENV`                                           |
| **No authentication**              | Assignment অনুযায়ী login/signup/JWT/RBAC নেই; UI-কে security boundary ধরা হয় না।                                                    | পুরো app; dispatcher label শুধু audit-এর জন্য                                              |
| **Trust boundary**                 | কোন স্তর কোন ইনপুট বিশ্বাস করতে পারে তার সীমা; এখানে business invariant backend-ই রক্ষা করে।                                           | UI কখনো authoritative মান বানায় না                                                     |

### ১০.২.১ নতুন v1 পরিভাষা (সংক্ষিপ্ত)

| টার্ম | বাংলা ব্যাখ্যা | কোথায় |
| --- | --- | --- |
| **Hub** | আঞ্চলিক পরিবহন কেন্দ্রের reference record; truck/shipment-এর origin/destination text case-insensitive code/name-এ মিলে Hub-এর সঙ্গে যুক্ত হয়, কিন্তু capacity source নয় | truck/booking form, detail DTO |
| **TruckSlot** | Allocation row থেকে computed read projection (`AVAILABLE`/`OCCUPIED`/`RESERVED`); কখনো persist বা capacity source নয় | Truck detail `TruckSlots`, `GET /api/v1/trucks/:truckId/slots` |
| **Telemetry** | Truck-এর temperature observation (`observedTemp`, `recordedAt`, `source`); breach হলে severity ও disruption তৈরি/reuse হয় | Truck detail `TruckTelemetryForm`, `POST /api/v1/trucks/:truckId/telemetry` |
| **Telemetry breach** | Reading active shipment range বা truck zone-এর বাইরে হলে breach; severity absolute deviation অনুযায়ী `CRITICAL`/`HIGH`/`MEDIUM`/`LOW` | telemetry result panel |
| **BREAKDOWN / DELAY** | নতুন disruption type; breakdown → truck `OUT_OF_SERVICE`, delay → truck status unchanged | disruption form/type badge |
| **Simulation / Load Tests** | Bounded in-process concurrency test (Flash Surge, Retry Storm); synthetic truck-এ real service চালিয়ে DB-derived ফল দেখায় | `/simulations` screen |
| **spoilageDeadline** | `deliveryBy`-এর v1 alias; response-এ দুটো সমান; দুটো একসঙ্গে পাঠানো যায় না | booking form/detail |
| **Truck version / expectedVersion** | Truck-এর optimistic counter; stale `expectedVersion` → `409 TRUCK_VERSION_CONFLICT` | Truck edit form |
| **RescuePlan revision / expectedRevision** | Plan-এর optimistic counter; approve/execute/reject-এ stale `expectedRevision` → `409 RESCUE_PLAN_ALREADY_PROCESSED` | rescue decision panel |

### ১০.৩ ডিজাইন, অ্যাকসেসিবিলিটি ও ইন্টারঅ্যাকশন

| টার্ম                          | বাংলা ব্যাখ্যা                                                                                       | এই প্রজেক্টে কোথায়                                                    |
| ----------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| **Pallet**                    | কার্গো রাখার একক/ট্রাকের এক স্লট; capacity হিসাবের একক।                                               | `palletCount`, `totalCapacity`, allocations                         |
| **Palette (colour palette)**  | ডিজাইন সিস্টেমের নির্বাচিত রঙের সংগ্রহ।                                                               | design tokens-এর colour family                                      |
| **Palette (command palette)** | কীবোর্ড দিয়ে খোলা search/navigation window।                                                         | `GlobalSearch`, `Ctrl+K`/`Cmd+K`                                    |
| **Semantic colour**           | রঙের সঙ্গে নির্দিষ্ট অর্থ যুক্ত করা; যেমন লাল = critical, সবুজ = healthy।                                 | status badge, warning/error alert                                   |
| **Status colour pairing**     | রঙের সঙ্গে অবশ্যই পাঠযোগ্য label/icon রাখা, যাতে রঙ-অন্ধ ব্যবহারকারীও বোঝেন।                            | status badge, token-ভিত্তিক রঙ ম্যাপিং                                |
| **Status badge**              | ছোট pill/chip যেখানে রঙ + লেখা + icon দিয়ে অবস্থা দেখানো হয়।                                        | truck, booking, emergency, plan তালিকা                              |
| **KPI**                       | Key Performance Indicator — dashboard-এর মূল সংখ্যা, যেমন available trucks বা pending rescue plans।  | Dashboard KPI কার্ড                                                  |
| **Chart / Donut**             | ডেটার অনুপাত দেখানো visualization; এখানে temperature distribution donut।                            | Recharts dashboard chart                                            |
| **Fleet map**                 | Truck-এর route/location ও emergency দেখানোর map widget।                                            | Dashboard fleet map                                                 |
| **Skeleton**                  | ডেটা আসার আগে চূড়ান্ত layout-এর হালকা placeholder।                                                   | detail/list loading                                                 |
| **Toast**                     | সাময়িক success/warning/error notification।                                                         | mutation result                                                     |
| **Modal / Dialog**            | একটু বড় form বা নিশ্চিতকরণের overlay window।                                                         | TruckForm, booking/emergency form                                   |
| **Confirm dialog**            | ধ্বংসাত্মক বা অপূরণীয় কাজের আগে দ্বিতীয়বার নিশ্চিতকরণ।                                                  | delete truck/emergency/plan, cancel booking                         |
| **Tooltip**                   | hover/focus করলে ছোট সহায়ক ব্যাখ্যা দেখানোর উপাদান।                                                  | icon-only নিয়ন্ত্রণ                                                   |
| **Drawer / Sheet**            | পাশ বা কোণ থেকে আসা স্লাইড-ইন প্যানেল।                                                               | শেয়ার করা template স্তর                                              |
| **Empty state**               | কোনো ডেটা না থাকলে নির্দেশসহ খালি অবস্থা।                                                            | list/empty page                                                     |
| **Error state**               | ব্যর্থ লোডে বার্তা ও retry।                                                                           | `StateBlock`, `ErrorView`                                           |
| **DataTable**                 | sorting, column visibility, row selection, pagination ও highlight-scroll সমর্থন করা table organism। | truck/booking/emergency/audit তালিকা                                |
| **Pagination control**        | পৃষ্ঠা পরিবর্তনের বাটন/নিয়ন্ত্রণ।                                                                       | list pages                                                          |
| **Responsive design**         | mobile/tablet/desktop-এ layout স্বয়ংক্রিয়ভাবে মানিয়ে নেওয়া।                                          | Tailwind breakpoints, KPI grid                                      |
| **Design guardrail**          | ডিজাইন-সংক্রান্ত স্থায়ী নিয়ম ও checklist।                                                             | `frontend/skill-docs/03-design-tokens.md`, `13-review-checklist.md` |
| **Accessibility**             | প্রতিবন্ধী ব্যবহারকারীসহ সবাই যেন UI ব্যবহার করতে পারে সেই নকশা।                                       | semantic markup, labels, keyboard                                   |
| **WCAG 2.1 AA**               | Web accessibility-এর আন্তর্জাতিক মানদণ্ডের AA স্তর।                                                    | contrast, focus, labeling                                           |
| **Semantic HTML**             | অর্থ অনুযায়ী সঠিক tag ব্যবহার (`button`, `table`, `label` ইত্যাদি)।                                    | সব screen                                                           |
| **ARIA / accessible name**    | Screen reader-এর জন্য অতিরিক্ত ভূমিকা/নাম; icon-only বাটনে নাম দেয়।                                   | icon button, chart/map                                              |
| **Keyboard focus**            | Tab দিয়ে কোনো নিয়ন্ত্রণে গেলে দৃশ্যমান focus ring।                                                     | সব interactive element                                              |
| **Reduced motion**            | ব্যবহারকারী animation কম চাইলে সেটি সম্মান করা (`prefers-reduced-motion`)।                           | motion/animation configuration                                      |
| **Color-only status নিষিদ্ধ**  | শুধু রঙ দিয়ে status না বোঝানো; সঙ্গে label/icon।                                                      | সব status display                                                   |
| **Marketing page**            | `/`, `/privacy`, `/terms`, `/contact`-এর static গৌণ পৃষ্ঠা; কোনো API ডেটা নেয় না।                    | `components/pages/marketing/`                                       |
| **Landing page**              | `/` visitor-facing প্রথম পৃষ্ঠা; নিবন্ধন/লগইন নেই, `/dashboard`-এ যাওয়ার পথ আছে।                       | `pages/marketing/Landing`                                           |

### ১০.৪ অ্যাসাইনমেন্ট ও ডোমেইন পরিভাষা

| টার্ম                                                                | বাংলা ব্যাখ্যা                                                                                                                                                           | এই প্রজেক্টে কোথায়                                  |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| **B2B cold-chain cargo capacity**                                   | ব্যবসায়-ব্যবসায়ী ঠান্ডা-শৃঙ্খল কার্গো পরিবহনের pallet-ভিত্তিক ক্যাপাসিটি ব্যবস্থাপনা।                                                                                            | পুরো প্রোডাক্ট; assignment business idea             |
| **Cold-chain / zero-spoilage**                                      | ঠান্ডা রাখার শৃঙ্খল যাতে নষ্ট না হয়; লক্ষ্য হলো শূন্যspoilage বা নষ্ট হওয়া কমানো।                                                                                               | rescue planning, temperature compatibility        |
| **Sub-minute disruption recovery**                                  | ব্যাঘাত ঘটার পর এক মিনিটেরও কম সময়ে পুনর্ব্যবস্থা; prototype-এ এটি deterministic planner ও দ্রুত approval দিয়ে সমর্থিত দাবি।                                                   | rescue planner/approval                           |
| **Flash-surge overselling**                                         | হঠাৎ চাহিদা বাড়লে একই slot একাধিক বুকিংয়ে বিক্রি হয়ে oversell হওয়া।                                                                                                      | concurrency locking, derived capacity             |
| **Split-shipment deadlock**                                         | একটি shipment একাধিক truck-এ ভাগ হওয়ার সময় একাংশ সফল ও বাকি অংশ ব্যর্থ হয়ে আটকে থাকা; এখানে all-or-nothing।                                                              | atomic split booking, rollback                    |
| **Duplicate webhook / retry storm**                                 | একই অনুরোধ বারবার আসায় ডুপ্লিকেট কাজ; idempotency দিয়ে রোধ।                                                                                                               | `Idempotency-Key`, durable record                 |
| **Triage bottleneck**                                               | বিপদে কোন ট্রাক উদ্ধার করবে সেই সিদ্ধান্তে দেরি হওয়া; deterministic planner দ্রুত প্রস্তাব দেয়।                                                                                | `rescue.planner.ts`                               |
| **Conflicting dispatcher override**                                 | একাধিক dispatcher একসঙ্গে একই rescue plan অনুমোদন/বাতিল করার সংঘাত।                                                                                                      | version + conditional transition + locks          |
| **AI-assisted rescue planner**                                      | সিদ্ধান্তে সাহায্যকারী পরিকল্পনা; এই প্রজেক্টে এটি স্থানীয়, offline, deterministic heuristic—paid API বা trained model নয়।                                                    | `heuristic-v1`, `local-heuristic`                 |
| **No authentication / no RBAC**                                     | Assignment অনুযায়ী login, signup, JWT বা role-based access নেই।                                                                                                         | পুরো UI ও API                                      |
| **Single-command Docker execution**                                 | `git pull`-এর পর এক কমান্ডে পুরো সিস্টেম চালানো।                                                                                                                          | `docker compose up --build`                       |
| **Original AI agent log**                                           | Assignment জমা দেওয়ার জন্য AI agent-কে দেওয়া আসল prompt ও কমান্ডের অপরিবর্তিত লগ।                                                                                         | রুট `git-log.md`; এই ডকুমেন্ট পরিবর্তন করে না         |
| **Truck / refrigerated truck**                                      | তাপমাত্রা নিয়ন্ত্রণ করা পরিবহন vehicle।                                                                                                                                   | `Truck`, `/trucks` screen                         |
| **Truck status**                                                    | ট্রাকের পরিচালন অবস্থা: `AVAILABLE`, `IN_TRANSIT`, `OUT_OF_SERVICE`, `MAINTENANCE`।                                                                                      | truck badge/filter                                |
| **Temperature zone**                                                | একটি truck যে তাপমাত্রার সীমা (`minTemp..maxTemp`) ধরে রাখতে পারে।                                                                                                      | truck form, eligibility                           |
| **Required temperature range**                                      | Shipment যে সীমার মধ্যে থাকতে হবে; truck-এর zone সম্পূর্ণভাবে এই সীমা ঢাকতে হবে।                                                                                           | booking/emergency/pallet display                  |
| **Frozen / chilled / ambient**                                      | হিমায়িত (`-20°C`-এর কাছাকাছি), ঠান্ডা (`2–8°C`-এর কাছাকাছি) ও পরিবেষ্টিত তাপমাত্রার শ্রেণি।                                                                                | temperature zones ও dashboard chart               |
| **Route / origin / destination / hub**                              | যাত্রার শুরু, শেষ ও আঞ্চলিক কেন্দ্র; truck-এর route-এর সঙ্গে shipment/affected truck মিলিয়ে দেখা হয়।                                                                          | route fields, planner compatibility               |
| **Coordinates / latitude / longitude**                              | Truck-এর অবস্থান দিয়ে দূরত্ব হিসাব করার সংখ্যা।                                                                                                                            | truck detail/map; planner Haversine               |
| **Capacity / totalCapacity**                                        | Truck মোট কত pallet নিতে পারবে তার সংখ্যা।                                                                                                                              | truck data, KPI                                   |
| **Allocated pallets**                                               | Active booking allocation ও active rescue hold মিলিয়ে বর্তমানে দখল করা স্লট।                                                                                             | UI capacity breakdown                             |
| **Available pallets**                                               | `max(0, totalCapacity - allocatedPallets)` হিসেবে server-গণিত খালি স্লট।                                                                                                | truck/plan display; frontend এটা বানায় না         |
| **Derived capacity**                                                | আলাদা mutable `availableCapacity` না রেখে allocation row থেকে প্রতিবার হিসাব করা capacity।                                                                              | backend capacity query, UI display                |
| **Allocation**                                                      | একটি shipment-এর নির্দিষ্ট পরিমাণ pallet নির্দিষ্ট truck-এ বরাদ্দ।                                                                                                          | `BookingAllocation`, `RescueAllocation`           |
| **Rescue reservation / hold**                                       | Approve-এ destination truck-এ `RESERVED` rescue allocation হিসেবে capacity ধরে; execute-এ `DISPATCHED` হয়।                                                          | rescue allocation capacity policy                 |
| **Booking**                                                         | Shipment পরিবহনের জন্য এক বা একাধিক truck allocation সহ নিশ্চিতকরণ রেকর্ড।                                                                                                | `/bookings`, `POST /api/v1/bookings`                 |
| **Booking status**                                                  | `CONFIRMED`, `CANCELLED`, `DISRUPTED`, `COMPLETED`।                                                                                                                    | booking badge/filter                              |
| **Shipment**                                                        | পরিবহনের কার্গো চাহিদা: reference, pallet count, required temp, origin/destination, urgency, deadline।                                                                  | booking form ও detail                             |
| **Shipment status**                                                 | `DRAFT`, `BOOKED`, `DISRUPTED`, `COMPLETED`, `CANCELLED`।                                                                                                              | shipment data; API display                        |
| **Allocation status**                                               | `ACTIVE`, `RELEASED`, `TRANSFERRED` — booking allocation-এর অবস্থা।                                                                                                     | booking detail inside data                        |
| **Emergency**                                                       | Truck বা shipment-এর বিরূপ ঘটনা, যেমন cooling failure বা temperature breach।                                                                                            | `/emergencies`, detail                            |
| **Emergency / Disruption type**                                     | `COOLING_FAILURE`, `TEMPERATURE_BREACH`, `BREAKDOWN` বা `DELAY`।                                                                                                        | emergency form/type badge                         |
| **Severity**                                                        | ঘটনার তীব্রতা: `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`।                                                                                                                     | emergency form, dashboard/plan                    |
| **Emergency / Disruption status**                                   | `DETECTED`, `PLANNING`, `PENDING_APPROVAL`, `APPROVED`, `DISPATCHED`, `COMPLETED`, `REJECTED`, `CANCELLED`, `FAILED` (enum)؛ approve → `APPROVED`, execute → `DISPATCHED`। UI-তে বর্তমান অবস্থা অনুযায়ী কাজ disable হয়। | emergency badge/filter                            |
| **Affected cargo / affected shipments**                             | যে shipment ও pallet পরিমাণ emergency-তে ক্ষতিগ্রস্ত হয়েছে; emergency তৈরির সময় snapshot আকারে রাখা হয়।                                                                   | emergency detail `affectedShipments`              |
| **Snapshot**                                                        | নির্দিষ্ট সময়ের ডেটার অপরিবর্তনীয় কপি; এখানে emergency creation-এর affected shipment।                                                                                     | emergency detail                                  |
| **Rescue plan**                                                     | ক্ষতিগ্রস্ত কার্গো অন্য compatible truck-এ সরানোর প্রস্তাব; approve না হওয়া পর্যন্ত advisory।                                                                                   | `/rescue-plans`, plan detail                      |
| **Planner version `heuristic-v1`**                                  | Deterministic দুই-ধাপের rescue planner-এর সংস্করণ চিহ্ন।                                                                                                                  | plan detail header                                |
| **Candidate / eligible / ineligible**                               | Rescue-এর জন্য বিবেচিত truck; hard filter পাস করলে eligible, নাহলে rejected।                                                                                            | candidate ও rejected candidate section            |
| **Proposed pallets**                                                | Rescue plan-এ একটি candidate truck-এ সরানোর প্রস্তাবিত pallet সংখ্যা।                                                                                                     | candidate card                                    |
| **Score ও score breakdown**                                         | Eligibility পাস করার পর distance, ETA, capacity fit ও route compatibility-র ভিত্তিতে ০–১০০ স্কোর ও তার ভাগ।                                                              | candidate card                                    |
| **Distance / ETA / capacity fit / route compatibility**             | Rescue scorer-এর চার উপাদান; UI-তে bar/মান দেখানো হয়।                                                                                                                  | candidate score breakdown                         |
| **Complete / incomplete rescue**                                    | সব affected pallet কভার হলে complete; না হলে incomplete এবং approve করা যায় না।                                                                                        | plan header/amber warning                         |
| **Triage assistant**                                                | Deterministic planner-এর ফলকে সারসংক্ষেপ করে দেওয়া স্থানীয়, rule-based সহায়ক স্তর; `provider: local-heuristic`, `version: local-triage-v1`।                               | rescue plan detail assistant panel                |
| **Advisory / guardrail**                                            | Assistant শুধু পরামর্শ দেয়, eligibility/capacity/order/completeness বদলাতে পারে না — এই সীমা।                                                                             | assistant panel note                              |
| **Recommendation**                                                  | Assistant-এর পরামর্শ: `READY_FOR_REVIEW`, `INCOMPLETE_RESCUE`, `NO_AFFECTED_CARGO`।                                                                                     | assistant badge                                   |
| **Risk flags**                                                      | Assistant যে ঝুঁকির কথা আলাদা করে চিহ্নিত করে, যেমন HIGH/CRITICAL severity বা missing location।                                                                           | assistant panel                                   |
| **Limitations**                                                     | Planner-এর সীমাবদ্ধতা, যেমন live traffic নেই বা neutral fallback ব্যবহার।                                                                                                | plan detail notes                                 |
| **Dispatcher**                                                      | Operations console ব্যবহারকারী যিনি rescue plan approve/reject করেন; তাঁর নাম audit-এ actor হিসেবে যায়।                                                                  | decision input, audit log                         |
| **`expectedRevision` / revision**                                   | Plan-এর বর্তমান সংস্করণ; stale decision আটকাতে approve/execute/reject request-এ পাঠানো হয়।                                                                               | decision payload, plan header                     |
| **Approve / execute / reject**                                      | Approve: `PENDING_APPROVAL→APPROVED` (`RESERVED`, no email); Execute: `APPROVED→DISPATCHED` (one email); Reject: কারণসহ `REJECTED`।                                      | decision panel                                    |
| **Conflict message**                                                | অন্য কেউ আগে সিদ্ধান্ত নেওয়া, capacity বদলানো ইত্যাদি কারণে API-র দেওয়া পরিষ্কার ব্যাখ্যা।                                                                                    | decision panel error alert                        |
| **Audit log / audit event**                                         | গুরুত্বপূর্ণ কাজের append-only রেকর্ড—actor, action, entity, metadata, সময়।                                                                                                  | `/audit-logs`                                     |
| **Append-only**                                                     | পুরোনো audit row বদলানো/মুছে ফেলা নয়; শুধু নতুন entry যোগ হয়।                                                                                                               | audit log rule                                    |
| **Append-only / actor / action / entityType / entityId / metadata** | Audit entry-র অংশ: কে, কী করল, কোন ধরনের কোন রেকর্ডে, অতিরিক্ত নিরাপদ প্রসঙ্গ।                                                                                             | audit table                                       |
| **Seed data**                                                       | ডেমো ও পরীক্ষার জন্য নির্দিষ্ট, পুনরাবৃত্তিযোগ্য প্রাথমিক ডেটা।                                                                                                                 | backend `seed.ts`; `TRUCK-001` উদাহরণ             |
| **KPI**                                                             | Overview-এর মূল সংখ্যা; dashboard API থেকে আসে, hardcode নয়।                                                                                                             | dashboard                                         |
| **Global alert badge**                                              | Active emergency সংখ্যা দেখানো shared notification count; sidebar/navbar-এ একই মান।                                                                                     | `alerts` store + `useAlertCountSync`              |
| **Global search**                                                   | Truck, booking, disruption, plan ও location জুড়ে এক জায়গায় খোঁজা।                                                                                                       | `GlobalSearch`, `GET /api/v1/search`                 |
| **Seed scenario**                                                   | Assignment-এর প্রদর্শনযোগ্য দৃশ্য: split booking, rollback, last-slot, idempotency, cooling rescue ও conflicting approval।                                                  | UI demo ও backend tests; backend ডকুমেন্টে বিস্তারিত |

### ১০.৫ টুলিং, টেস্ট, ডিপ্লয়মেন্ট ও সাবমিশন

| টার্ম                                      | বাংলা ব্যাখ্যা                                                                                         | এই প্রজেক্টে কোথায়                                                |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| **Node.js**                               | ব্রাউজারের বাইরে JavaScript/TypeScript চালানোর runtime; frontend build/dev-এও লাগে।                   | Docker image `node:22-alpine`, `pnpm`                           |
| **pnpm**                                  | package manager ও script runner; দ্রুত install ও deterministic lockfile দেয়।                           | `frontend/package.json`, Dockerfile                             |
| **`package.json` / script**               | Dependency ও চালানোর কমান্ডের তালিকা।                                                                 | `dev`, `build`, `test`, `typecheck` ইত্যাদি                      |
| **Dev server**                            | কোড বদলালে স্বয়ংক্রিয়ভাবে reload হওয়া development server।                                              | `pnpm dev`                                                      |
| **Production build**                      | Deploy-ready optimized build তৈরি।                                                                   | `pnpm build`, `next build`                                      |
| **Typecheck**                             | কোড চালানোর আগে TypeScript type error খোঁজা।                                                          | `pnpm typecheck`                                                |
| **Lint**                                  | কোডের সমস্যা, অনিয়ম ও ঝুঁকি খোঁজা।                                                                       | ESLint, `pnpm lint`                                             |
| **Format check**                          | কোড স্টাইল একরকম আছে কি না যাচাই।                                                                     | Prettier, `pnpm format:check`                                   |
| **Vitest**                                | Unit/component/page test runner।                                                                     | `pnpm test`                                                     |
| **Testing Library**                       | Component-কে ব্যবহারকারীর দৃষ্টিভঙ্গিতে query/verify করার টুল।                                            | page/component tests                                            |
| **user-event**                            | ক্লিক, টাইপ, keyboard-এর মতো বাস্তব ব্যবহারকারী আচরণ অনুকরণ।                                             | form/interaction tests                                          |
| **Mock (test double)**                    | Test-এ আসল service-এর বদলে নিয়ন্ত্রিত নকল; final app-এ নয়।                                             | page test-এ domain service mock                                 |
| **`pnpm check`**                          | Typecheck + lint + format check + test একসঙ্গে; build আলাদা চালাতে হয়।                                | CI-like local check                                             |
| **Docker Compose**                        | একাধিক container একসঙ্গে চালানো ও নির্ভরতা/healthcheck সামলানোর tool।                                  | রুট `docker-compose.yml`                                         |
| **Container / Image**                     | Container হলো চলমান আলাদা পরিবেশ; Image তার immutable template।                                      | `frontend/Dockerfile`                                           |
| **Docker build arg**                      | Image তৈরির সময় env-এর মতো মান দেওয়ার উপায়।                                                          | `NEXT_PUBLIC_API_URL`                                           |
| **Healthcheck / `depends_on`**            | Container প্রস্তুত কি না যাচাই ও তার ভিত্তিতে অন্য container চালু করার শর্ত।                                | backend `/health/ready`, frontend dependency                    |
| **Environment variable / `.env.example`** | Runtime configuration ও নিরাপদ নমুনা; আসল `.env` কখনো commit নয়।                                      | `.env.example`, `config/env.ts`                                 |
| **Assignment submission**                 | Public GitHub repo link, `README.md`-তে single Docker command, এবং অপরিবর্তিত `git-log.md` জমা দেওয়া। | repo root ও `rajtech-assignments/technical_assignment_brief.md` |

---

## ১১. সারসংক্ষেপ, সোর্স ম্যাপ ও ক্রস-লিংক

### ১১.১ এক লাইনে পুরো প্রবাহ

```text
ব্যবহারকারীর ক্লিক
  → Next.js App Router route entry
    → Page Layout + TanStack Query hook
      → Domain service (typed API wrapper)
        → services/http (Axios, /api/v1)
          → Express backend → PostgreSQL/Redis/MailHog
            → { data, meta? } বা { error, ... }
          → UI: loading / empty / error / filled / pending / conflict
          → সফল mutation-এ query invalidation ও refetch
```

### ১১.২ সোর্স ম্যাপ

| এই ডকুমেন্টের অংশ                                   | মূল সোর্স                                                                                                                                 |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend পরিচিতি, stack, folder ও operations flow | `frontend/README.md`, `frontend/skill-docs/01-architecture.md`, `02-folder-structure.md`                                                |
| রাউটিং, screen ম্যাপ ও deep link                   | `frontend/skill-docs/08-routing.md`, `frontend/src/app/`, `frontend/src/hooks/useGlobalSearch/`                                         |
| ডেটা, স্টেট, ফর্ম ও নেটওয়ার্ক flow                   | `frontend/skill-docs/06-services.md`, `07-state-management.md`, `frontend/src/services/`, `frontend/src/hooks/`                         |
| Design token, colour palette ও component নিয়ম     | `frontend/skill-docs/03-design-tokens.md`, `frontend/skill-docs/04-components.md`, `frontend/skill-docs/design-system-writer/DESIGN.md` |
| API চুক্তি ও error/status                           | `skills/api-spec-writer/API.md`                                                                                                         |
| এখানে উল্লেখিত backend আচরণ                        | [backend workflow](./workflow-backend-bn.md), `backend/README.md`                                                                       |
| Requirement ও assignment scope                    | `skills/prd-writer/PRD.md`, `rajtech-assignments/technical_assignment_brief.md`                                                         |

### ১১.৩ পড়া চালিয়ে যাওয়ার লিংক

- Backend startup, database schema, transaction/locking, Redis cache, idempotency, rescue planner, MailHog এবং API endpoint catalogue: [backend workflow](./workflow-backend-bn.md)
- মূল API চুক্তি ও error code-এর পূর্ণ তালিকা: `skills/api-spec-writer/API.md`
- ডিজাইন ও UI নিয়মের বিস্তারিত: `frontend/skill-docs/03-design-tokens.md` এবং `frontend/skill-docs/design-system-writer/DESIGN.md`
- Assignment brief ও জমা দেওয়ার নিয়ম: `rajtech-assignments/technical_assignment_brief.md`
