# تقرير مراجعة الشيفرة — Your Day Partner (مستودع `Your-day-partner-`)

**الفرع:** `arena/d01eaf38-your-day-partner` — مبني من `3b2a588` على `main`
**تاريخ المراجعة:** 2026-12-07
**النطاق:** 404 ملفاً متتبعاً في Git، 157,470 سطراً، ~6.3 MB (بدون `node_modules`)

> **ملاحظة مهمة عن «المستودعين»:** لا يوجد مستودع منفصل باسم `Your-day` في حساب `Mahmoudpatao`.
> المستودع الموجود هو `Your-day-partner-` فقط، وكل ما يخص تطبيق العميل (Customer App)
> موجود بداخله كطبقة Core Contract (`src/core/`) لا كتطبيق قائم بذاته. لذلك هذا التقرير
> يغطي المستودع الكامل، بما فيه طبقة `Your Day Core`.

---

## 1. ما هو المشروع فعلاً

نظام ERP SaaS عربي (RTL) لمزوّدي خدمات الأعراس في مصر، مبني بـ React 19 + Vite 8 + TypeScript 7
+ Tailwind v4، وكل البيانات محلية (`localStorage`) بدون باك اند.

| الطبقة | الملفات | الدور |
|---|---|---|
| `src/core/` | 15 | عقود Core موحّدة (Auth, Customer, Wedding, Provider, Marketplace, Availability, Basket, Booking, Finance, Communication) + `CoreGateway` + تنفيذ `LocalFakeCore` + 10 Adapters |
| `src/services/storage.ts` | 2,682 سطر | المتجر المركزي لكل الكيانات المعيارية (Provider, Business, Branch, Employee, Customer, Wedding, Service, Product, Booking, Invoice, Payment, Message, Notification) |
| `src/services/subscriptionStorage.ts` | 839 سطر | اشتراكات SaaS، الباقات، الحصص (Entitlements)، مفتاح التشغيل |
| `src/types/index.ts` | 1,955 سطر | الأنواع المعيارية + ~300 صلاحية + مصفوفة `ROLE_PERMISSIONS` لـ 13 دوراً |
| `src/modules/<sector>/` | 9 وحدات | كل وحدة: `types/` + `types/v2.ts` + `data/demoData*` + `services/*Storage` + `components/` + `pages/` + V2 |
| `src/modules/platform/` | 11 | مركز قيادة المنصة (8 شاشات) + خدمات تدقيق/أمان/صحة/رايات/إعدادات |
| `src/components/` | 27 | Views المشتركة + Layout (Sidebar 1,596 سطراً، ProviderWorkspaceLayout 1,049) + 8 مكوّنات UI |
| `scripts/` | 26 ملف تدقيق | أكثر من 1,900 تحقّق آلي (Accessories/Halls/DJ/Cars/Suits/Dresses/Makeup/Barbers/Flowers/Core/Subscriptions/Cross-module) |

### الوحدات القطاعية (9 قطاعات، لكل منها V1 + V2)

| القطاع | نوع النشاط | نمط المعرّف | V2 |
|---|---|---|---|
| القاعات | `wedding_hall` | `biz_hall_1` | CRM/Leads، موردون، BOM ومخزون، عروض أسعار، عقود، BEO، مخطط طاولات، تسوية ما بعد الحفل، تحليلات + AI |
| الفساتين | `dresses` | `biz_dresses_1` | غرف بروفة، قياسات، أوامر شغل، لوك بوك، معرض خاص، تسويات، صيانة |
| البدلات | `suits` | `biz_suits_1` | قطع/garments، خياطة، تسليم، تنظيف، حِزم، تحليلات، AI Stylist |
| DJ | `dj` | `biz_dj_1` | Leads، Music Briefs، أحداث، طاقم، معدات، إرسال، فحص، صيانة، مصاريف، قاعات |
| السيارات | `cars` | `biz_cars_1` | رحلات، صيانة، مصاريف، فحوصات، إعدادات — مع نوافذ تجهيز/عودة زمنية |
| الميكاب | `makeup` | `biz_makeup_1` | Bridal Party، Trials، Profiles، Kits، Mobile Ops، تحليلات، AI |
| الحلاقة | `barber` | `biz_barber_1` | Chairs، Squad، Recipes/BOM، Workflows، Waybills، Radar، تحليلات، AI |
| الزهور | `flowers` | `biz_flowers_1` | Designs، Briefs، Production، Inventory، Procurement، Dispatch، Timeline، AI |
| الإكسسوارات | `accessories` | `biz_accessories_1` | Suppliers، Purchase Orders/Sales/Returns — وفيها **خطأ معرّفات تم إصلاحه** (انظر §4) |

---

## 2. الحالة الفنية كما قِيست فعلياً (لا من الوثائق)

كل ما يلي شُغّل داخل الـ sandbox بعد `npm install`:

| الفحص | النتيجة |
|---|---|
| `tsc --noEmit` | ✅ 0 أخطاء |
| `npm run build` | ✅ ينجح (حزمة 3.51 MB / 753 KB gzip — تحذير حجم فقط) |
| `npm run dev` | ✅ يعمل على 0.0.0.0:3000 |
| `deep_audit_suite` | ✅ 40/40 |
| `audit_core_integration_layer` | ✅ 54/54 |
| `audit_cross_module_integration` | ✅ 59/59 |
| `audit_suits_module` | ✅ 110/110 |
| `audit_accessories_v2` | ✅ 107/107 |
| `audit_flowers_v2` | ✅ 106/106 |
| `independent_deep_audit_flowers` | ✅ 86/86 |
| `independent_deep_audit_barbers` | ✅ 79/79 |
| `test-cars-audit.ts` | ✅ كل الاختبارات |
| باقي الـ 14 سكربتاً | ✅ 0 فشل |
| **`scripts/makeup-audit-test.ts`** | ❌ **معطّل** — يستدعي `subscriptionStorage.getEffectiveSubscription()` وهي دالة غير موجودة (الموجود `getSubscriptionByBusinessId` + `getEffectiveSubscriptionStatus`) |
| **`scripts/audit_seed_and_data_integrity.ts`** | ✅ **جديد** — 38/38 (أُضيف في هذه المراجعة) |

**ملاحظة:** «مراجعة مستقلة» ليست مستقلة فعلاً — سكربتات مثل `independent_deep_audit_*` تستورد نفس
الـ stores التي تختبرها، وتعيد استخدام مفاتيح `localStorage` نفسها في كل تشغيل (لا يوجد `clear()`
في بداية السكربتات)، فالنتائج تعتمد على ترتيب التشغيل. لذلك أضفت تدقيقاً مستقلاً على مستوى
**البيانات المزروعة نفسها** (Foreign Keys، تكرار المعرّفات، التعارضات الفيزيائية).

---

## 3. نقاط القوة الحقيقية

1. **ثبات المال:** كل الحسابات المالية بـ piastres صحيحة (`src/utils/money.ts`)، VAT شامل، عربون 20%، عمولة 3% للسوق فقط.
2. **رفض التعارض المزدوج على مستوى التخزين** لا الواجهة: `storage.saveBooking` يرفض تعارض القاعة/الفستان/البدلة/DJ/السيارة/السائق، مع فترات تجهيز وعودة، ومعالجة عبور منتصف الليل.
3. **RBAC بطبقتين:** مصفوفة أدوار (13 دوراً) + `VIEW_REQUIRED_PERMISSIONS` + `enforcePermission` داخل خدمات كل وحدة (DJ/Cars/…)، مع رفض تنفيذي لا مجرد إخفاء أزرار.
4. **ضمانات مالية في المتجر:** رفض `NaN`/السالب/الدفع الزائد للمفوترة أو للعقد، وإعادة حساب `paidAmount` من الدفعات الناجحة (idempotency).
5. **Idempotency + Rollback:** مفاتيح idempotency للسلة والحجوزات، و`rollbackBookings` في حالة فشل تسليم متعدد الموردين — مُختبَر فعلياً.
6. **عزل المستأجرين:** فلترة `businessId`/`branchId` في كل مخازن الوحدات، واختبارات «لا تسريب» بين الأنشطة.
7. **قرار معماري صحيح:** السلة (Basket) منفصلة عن الحجز (Booking)، والحجز الخاص (PRIVATE) منفصل عن طلب السوق (MARKETPLACE) مع إخفاء الهاتف حتى القبول.

---

## 4. ما تم اكتشافه وإصلاحه في هذه المراجعة (5 تعديلات)

| # | المشكلة | الأثر قبل الإصلاح | الإصلاح |
|---|---|---|---|
| 1 | **معرّفان لنشاط الإكسسوارات:** `biz_acc_1` و`biz_accessories_1` | زرع كتالوج الإكسسوارات (6 منتجات، 2 أطقم، 4 خدمات) على `biz_accessories_1`، بينما 6 شاشات و11 مكوّناً تفتح على `currentBusiness?.id` — أي أن مستخدم نشاط «بريق للألماظ» (`biz_acc_1`) كان يرى **شاشات إكسسوارات فارغة تماماً** | حذف النشاط المكرر، وتوحيد كل البيانات (فرع مول العرب، الحجز `bk_1004`، المحادثة `conv_3`، إشعار `notif_4`، الخدمة، المنتجات، الاشتراك) على المعرّف المعياري `biz_accessories_1` |
| 2 | **بيانات قديمة في `localStorage`** | أي متصفح سبق فتحه للنظام يحتفظ بالحجوزات القديمة المرتبطة بـ `biz_acc_1` ولا يُعاد زرع البيانات أبداً (`init()` كان يفحص `country !== 'EG'` فقط) | إضافة `ydp_seed_version` وإعادة الزرع تلقائياً عند تغيير الإصدار |
| 3 | **حجب مضيف المعاينة** | `npm run dev` كان يرفض `https://<port>-<id>.e2b.app` بـ **403 Blocked request** → المعاينة لا تعمل | `server.allowedHosts: true` في `vite.config.ts` (تم التحقق: HTTP 200) |
| 4 | **`npm install` يفشل** | تعارض peer dependencies: `vite@8` يطلب `esbuild ^0.27/0.28` بينما المشروع مثبّت `^0.25` → فشل ERESOLVE على أي جهاز جديد | رفع `esbuild` إلى `^0.28.0`؛ الآن `npm install` ينجح بدون `--legacy-peer-deps` |
| 5 | **تقرير صحة المنصة يعدّ مزدوجاً** | `businessId === 'biz_accessories_1' || 'biz_acc_1'` | توحيده على المعرّف المعياري |
| 6 | **أرقام تحليلات مُختلقة (fabricated) في القاعات** | `hallV2Storage.calculateAnalyticsSnapshot` كانت تعيد أرقاماً وهمية عند غياب البيانات: `totalFoodCost = 0 \|\| 48000`، `fnbRevenue \|\| 120000`، `wasteTotalCost \|\| 3200`، `consumptionVariance \|\| 8.5`، و`occupancy = confirmed / 12` بمقام ثابت. قياس فعلي: نشاط بلا أي بيانات كان يُظهر «تكلفة أغذية 48,000 ج.م» و«هالك 3,200 ج.م»، والنشاط الحقيقي يُظهر **هامش ربح 100%** لأن `isEligible` كانت تعتمد على وجود حجز لا على وجود تكلفة | كل الأرقام الآن مشتقة من الحركات المخزنية والقوائم المسجّلة فقط؛ الإشغال = الحجوزات المؤكدة ÷ (القاعات النشطة × 30 ليلة)؛ `isEligible` تتطلب تكلفة مباشرة مسجّلة، وتُعرض رسالة صريحة بدل هامش وهمي |

إضافةً لذلك تمت إزالة `biz_acc_1`/`sub_acc_1` من `subscriptionStorage.ts` و`accessibleBusinessIds` لكل المستخدمين،
وإضافة سكربت تدقيق جديد `scripts/audit_seed_and_data_integrity.ts` (34 تحققاً) يمنع تكرار هذه الفئة من الأخطاء:
نشاط مكرر، وحدة بلا بيانات، Foreign Key معلّق، اشتراك مفقود/مكرر، تعارض حجز داخل البيانات المزروعة، حالة غير معيارية.

**التعديل السادس هو الوحيد الذي يمسّ منطق أعمال**، وهو إصلاح دقة (إزالة fallback مُختلق) لا تغيير سياسة؛
بقية التعديلات بيانات/أدوات/إعدادات. لم تُمسّ أي واجهة أو حساب مالي أو قاعدة صلاحيات أخرى.

---

## 5. المشاكل المتبقية (مرتبة بالأثر)

### 🔴 أولوية عالية (تمنع الاستخدام الحقيقي، وليست أخطاء «تنظيف»)
1. **لا يوجد باك اند ولا مصادقة حقيقية.** `platform_security_auditor` لا يملك حتى `platform.users.*`، لكن على المستوى المعماري: `localStorage` قابل للتعديل من المتصفح، والـ `token: 'jwt_sim_…'` شكلي. أي إطلاق حقيقي يحتاج API + جلسات على الخادم.
2. **`scripts/makeup-audit-test.ts` معطّل** (استدعاء دالة غير موجودة) — الاختبار الذي يحمي وحدة الميكاب من الانحدار لا يعمل، ويُنهي Process بـ exit=1.
3. **غياب طبقة هجرة للبيانات:** لا نسخ احتياطي/تصدير/استيراد لبيانات `localStorage` (توجد `platformDataService.exportPlatformData` لكنها تصدير تقرير لا نسخة قابلة للاستعادة).
4. **سكربتات التدقيق ليست معزولة:** تعمل على نفس مفاتيح التخزين وتتأثر بترتيب التشغيل، وقد تُبقي بيانات اختبار (مثال: تدقيق الميكاب يضيف ثم يحذف صنفاً؛ تدقيق BMW يحقن حجوزات وهمية مثل `bk_probe_*` عند التشغيل اليدوي).

### 🟠 أولوية متوسطة (جودة معمارية)
5. **ازدواجية نظام الحجز/الفاتورة:** `storage.ts` و`LocalFakeCore.ts` و`localCoreAdapter.ts` و`localCoreBookingAdapter` و`localCoreFinancialAdapter` تنفّذ نفس القواعد 4 مرات (VAT، عربون، حالات). أي تغيير في القاعدة يجب أن يُطبَّق في 4 أماكن — مصدر مؤكد لأخطاء مستقبلية.
6. **حجم ملفات يستدعي تفكيكاً:** `Sidebar.tsx` 1,596 سطراً، `ProviderWorkspaceLayout.tsx` 1,049 (176 حالة `case` في `switch` واحد)، `storage.ts` 2,682 (كل بيانات الزرع مدمجة بالكود، لا يمكن تحميلها بشكل بطيء أو فصلها).
7. **حزمة 3.5 MB بلا code-splitting** — كل الـ 2403 موديول في ملف واحد؛ الزمن الأولي على شبكة مصرية سيكون ثقيلاً.
8. **قيود على مستوى اليوم في القاعات** (مقصود في تصميم القاعات) لكن دالة `checkHallAvailability` تفحص التاريخ فقط (فترة صباحية/مسائية غير مدعومة حتى الآن).
   وملاحظة مرتبطة بالإصلاح #6: بعض «تحليلات» القاعات كانت تعرض رقماً ثابتاً — أُصلح، لكن مصادر التكلفة نفسها
   (حركات مخزون/ورديات) ما زالت غير مربوطة تلقائياً بتنفيذ الحجز، فتبقى معظم نسب F&B صفراً حتى تُسجَّل يدوياً.
9. **`makeup-audit-test` وأمثاله تستخدم `as any` بكثافة** (154 استخداماً في `src`). مقبول في بيانات تجريبية، مرفوض في عقود Core.
10. **`express` و`@google/genai` و`dotenv` مدرجة في `package.json` وبلا أي استخدام** — وزن وتشويش، و`MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API` في `metadata.json` غير مستخدم (كل «AI» في النظام حتمي/محلي كما هو مذكور في الوثائق نفسها).

### 🟡 أولوية منخفضة (نظافة)
11. 33 `console.log/error` داخل `src`، بعضها يسرّب تفاصيل داخلية.
12. 5 ملفات نصية كبيرة في `public/assets/aistudio/` (152 KB) هي **نصوص أوامر تصميم** لا أصول واجهة، ولا أحد يستوردها → يجب نقلها إلى `docs/` أو حذفها.
13. ازدواج «بريق» في الاسم العربي/الإنجليزي بين `biz_acc_1` المحذوف و`biz_accessories_1` (بقيت النسخة المعيارية فقط الآن).
14. `scripts/setup_polyfill.ts` و`setup-env.ts` وظيفتهما متطابقة تقريباً (نسخة `localStorage` وهمية).
15. لا يوجد `.github/workflows` — كل التدقيقات يدوية، و`npm run lint` هو نفسه `tsc --noEmit`.

---

## 6. تقييم عام

| المحور | التقييم | التعليق |
|---|---|---|
| اكتمال المنتج (وظائف) | 9/10 | 9 قطاعات بعمق ERP حقيقي (BOM، عقود، تسويات، BEO، Radar) — نادر في مشروع بهذا الحجم |
| هندسة النطاق والدومين | 8/10 | عقود Core وأدوار وتدفقات سليمة؛ ينقصها طبقة تنفيذ واحدة بدل الازدواج |
| سلامة البيانات والأموال | 8.5/10 | تحقق مالي وتعارض ممتاز على مستوى التخزين؛ لكن بلا خادم أو معاملات ذرية حقيقية |
| جودة الشيفرة | 6.5/10 | TypeScript نظيف (0 أخطاء) لكن ملفات ضخمة، `any` منتشر، وتكرار منطق |
| قابلية الإطلاق | 4/10 | demo/localStorage فقط: لا مصادقة، لا API، لا نسخ احتياطي |
| الاختبارات | 7.5/10 | 1,900+ تحقق، لكن غير معزولة، وسكربت واحد معطّل، وبلا CI — والتدقيق الجديد يغطي فجوة البيانات |

**الخلاصة في سطر واحد:** هذا ليس «مشروع واجهات تجريبية» — هو نموذج ERP حقيقي العمق لقطاع الأعراس،
أنظف بكثير من متوسط المشاريع المولّدة، وأهم ثغرة فيه ليست الشيفرة بل **البنية التحتية** (خادم + مصادقة + هجرة بيانات)،
مع ثلاث مشاكل ملموسة أُصلحت الآن: شاشات إكسسوارات فارغة، فشل `npm install`، وحجب معاينة التطوير.

---

## 7. الملفات المعدّلة في هذه المراجعة

```
package.json                                        esbuild ^0.25 → ^0.28 (إصلاح ERESOLVE)
vite.config.ts                                      server.allowedHosts: true (إصلاح 403 للمعاينة)
src/services/storage.ts                             توحيد معرّف الإكسسوارات + ydp_seed_version
src/services/subscriptionStorage.ts                 حذف اشتراك النشاط المكرر
src/modules/platform/services/platformHealthService.ts  توحيد إحصاء الحجوزات
src/modules/halls/services/hallV2Storage.ts          إزالة أرقام التحليلات المُختلقة + إشغال مبني على السعة الحقيقية
src/modules/halls/pages/HallAnalyticsView.tsx       تنبيه صريح عند غياب تكاليف مسجّلة بدل هامش وهمي
scripts/audit_seed_and_data_integrity.ts            جديد: 38 تحققاً لسلامة البيانات المزروعة والتحليلات
```
