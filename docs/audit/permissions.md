# الصلاحيات: Core ⇄ الواجهة

## المشكلة

الدخول بحساب owner على Core حقيقي ينجح، ثم تظهر «غير مصرح بالوصول» وتطلب
`view_dashboard`. الخدمة لا تُصدر هذا الاسم إطلاقًا.

Core تُصدر **تسعة** أسماء فقط (`fn_permissions`):

| الدور | الصلاحيات |
|---|---|
| owner / manager | `bookings.read` `bookings.write` `listings.write` `employees.write` `branches.write` `invoices.write` `ledger.read` `messages.write` `subscriptions.read` |
| branch_manager | `bookings.read` `bookings.write` `listings.write` `invoices.write` `messages.write` |
| accountant | `invoices.write` `ledger.read` `messages.write` |
| أي دور آخر | مصفوفة فارغة |

الواجهة تطلب **143** اسمًا مخترعًا: `view_dashboard`، `dress.edit`،
`hall.manage_pricing`، … لم يكن أي منها موجودًا في ما تُصدره الخدمة، فكانت
`hasPermission` ترجع `false` دائمًا على جلسة حقيقية — ولوحة التحكم أول شاشة بعد
الدخول، فظهرت «غير مصرح بالوصول» فورًا.

## الحل

`src/core/auth/permissions.ts` — الطبقة الوحيدة التي تتقابل فيها المفردتان.

```
صلاحية من Core  --ERP_PERMISSION_MAP-->  صلاحية تفهمها الواجهة
```

الاتجاه أحادي عمدًا:

- لا يمكن للخريطة أن تمنح اسمًا لم تُصدره الخدمة.
- لا يُضاف أي اسم إلى الخدمة؛ `CORE_PERMISSIONS` مطابقة حرفيًا لـ`fn_permissions`.
- `hasPermission` لم تعد تقرأ المصفوفة الخام، بل `translateCorePermissions`.

## الخريطة

| صلاحية الواجهة | تحتاج من Core | ملاحظة |
|---|---|---|
| `view_dashboard` | `bookings.read` | لوحة التحكم |
| `manage_bookings` | `bookings.write` | |
| `manage_catalog` | `listings.write` | |
| `manage_employees` / `view_employees` | `employees.write` | |
| `manage_branches` | `branches.write` | |
| `manage_invoices` / `view_invoices` | `invoices.write` | |
| `record_payments` / `view_payments` | `invoices.write` | |
| `view_reports` | `ledger.read` | |
| `send_messages` | `messages.write` | |
| `view_subscriptions` / `manage_subscriptions` | `subscriptions.read` | |
| `<sector>.view` | `bookings.read` | كل القطاعات |
| `<sector>.create/edit/delete` | `listings.write` | |
| `<sector>.manage_*` (كتالوج) | `listings.write` | الخدمات، الباقات، التسعير، المخزون… |
| `<sector>.manage_bookings` وما شابه | `bookings.write` | الحجوزات، العقود، التسليم، الاسترجاع… |
| `<sector>.view_reports` / `manage_analytics` | `ledger.read` | |

**بدون مقابل في Core:** `manage_businesses`، `manage_settings` — تُركت مغلقة
بصراحة بدل تخمين منح. لو ظهرت شاشة الإعدادات فارغة لحساب owner، فهذا سببها.

ملاحظة: `view_invoices` → `invoices.write` وليس افتراضًا. Core لا تملك
`invoices.read`؛ المحاسب يحمل `invoices.write` و`ledger.read` فقط، ولو ربطنا
العرض بـ`ledger.read` لأُغلق على مدير الفرع الذي يحمل `invoices.write` وحده.

## تحفّظ على الـfixture

`__fixtures__/coreResponses.ts` يحمل
`['bookings.read', 'bookings.write', 'finance.read']`. الملاحظتان:

1. `finance.read` **ليست** من الأسماء التسعة (الاسم هو `invoices.write` أو
   `ledger.read`)، ولا تُمنح أي صلاحية في الخريطة.
2. المجموعة أضيق من مجموعة owner الكاملة، فاختبار «كل شاشات owner» يعتمد على
   `CORE_ROLE_PERMISSIONS.owner` المشتقة من `fn_permissions`، لا على الـfixture.

لو كانت استجابة Core الحقيقية لحساب owner هي فعلًا هذه الثلاثة فقط، فالشاشات
المالية ستبقى مغلقة لحساب owner — وهذا قرار خدمة لا واجهة، وسيظهر في الجولة.

## التحقق

- `src/core/auth/permissions.test.ts` — 15 اختبارًا: الدخول يفتح لوحة التحكم،
  owner يفتح كل شاشات القطاعات، المحاسب لا يرى الحجوزات، مدير الفرع لا يدير
  الموظفين، ومجموعة فارغة أو اسم مخترع يمنح صفرًا.
- `src/core/auth/loginFlow.test.ts` — دخول كامل عبر البوابة ثم نفس بوابة
  `VIEW_REQUIRED_PERMISSIONS.dashboard`.
- `scripts/check_permissions_coverage.ts` — يتأكد أن كل اسم تستخدمه الواجهة
  (143) موجود في الخريطة؛ حاليًا: 142 مُغطّى، 1 مغلق (`manage_settings`)، 0 غير معروف.
