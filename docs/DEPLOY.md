# النشر على Cloudflare Pages

| الإعداد | القيمة |
|---|---|
| Project name | `your-day-partner` |
| Production branch | `main` |
| Build command | `npm ci && npm run build` |
| Deploy command | `npx wrangler pages deploy dist` |
| Build output | `dist` (يُقرأ من `wrangler.toml`) |
| `VITE_CORE_BASE_URL` | `https://api.yourdaypartner.com` |
| `VITE_CORE_MODE` | `http` |
| `NODE_VERSION` | `22` |

## لماذا فشل البناء

Cloudflare رفضت `wrangler.jsonc` لأنه بصيغة Workers لا Pages:

> A Wrangler configuration file was found but it does not appear to be valid.
> Did you mean to use `wrangler.toml` to configure Pages? If so, then make sure
> the file is valid and contains the `pages_build_output_dir` property.

الحل في المستودع: حُذف `wrangler.jsonc` وأُضيف `wrangler.toml` بالخاصية
`pages_build_output_dir`.

## أمر النشر

`npx wrangler pages deploy dist` — لا `npx wrangler deploy`. الأمر الثاني يرفض
مشروع Pages صراحةً:

> It seems that you have run `wrangler deploy` on a Pages project,
> `wrangler pages deploy` should be used instead.

هذا الإعداد في لوحة Cloudflare عند مالك الحساب، لا في المستودع.

## حماية البناء

`vite.config.ts` يرفض البناء عندما يكون `CF_PAGES=1` (تضبطه Cloudflare) ولا
يكون عنوان Core مضبوطًا. بدون ذلك ينجح البناء وينتج موقعًا يعمل في الوضع المحلي
ويعرض بيانات تجريبية كأنها بيانات المنشأة الحقيقية — يبدو سليمًا وهو خاطئ.

يجب ضبط **الاثنين** معًا:

- `VITE_CORE_MODE=http`
- `VITE_CORE_BASE_URL=https://api.yourdaypartner.com`

`npm run build` محليًا بلا `CF_PAGES` لا يتأثر، فيبقى تطوير الوضع المحلي كما هو.

## SPA routing

`public/_redirects`:

```
/*  /index.html  200
```

بدونه أي تحديث لصفحة داخلية (مثل `/bookings`) يعطي 404 على Pages.

## التحقق

`.github/workflows/build.yml` يحاكي نشر Cloudflare حرفيًا: Node 22، `npm ci`، ثم
`npm run build` مع `CF_PAGES=1` وعنوان Core. لو كان هذا أخضر وCloudflare أحمر،
فالفرق في إعدادات اللوحة لا في الكود.

لا تنسَ `CORS_ORIGINS` على خدمة Core: يجب أن يتضمن
`https://your-day-partner.pages.dev` ومعاينات النشر.
