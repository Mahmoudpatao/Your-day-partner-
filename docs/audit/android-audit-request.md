# طلب تدقيق — تطبيق Your Day (Android)

> **الغرض:** البريف ده مكتوب عشان يُنسخ حرفيًا في الشات الذي يحتوي على كود
> تطبيق Your Day (Android). الناتج المطلوب هو تقرير تدقيق تقني يكمّل
> **القسم A** من تقرير التكامل بين التطبيق ومنصة Your Day Partner.
>
> **المستهلك:** مهندس معماري يعمل على مشروع `Your-day-partner-` ويحتاج
> حقائق موثّقة عن تطبيق الأندرويد، **بدون تخمين**.

---

## 0. كيف تستخدم هذا الملف

1. انسخ كل ما يلي من **القسم 1** حتى نهاية الملف.
2. الصقه في الشات الذي يحتوي على كود الأندرويد.
3. اطلب منه تنفيذ الأوامر ثم إنتاج التقرير بصيغة **القسم 4**.
4. أعِد التقرير الناتج إلى الشات الحالي.

---

## 1. التعليمات التي تُعطى للوكيل الآخر

> أنت مهندس برمجيات أول تعمل على تدقيق كود تطبيق Android اسمه **Your Day**
> (تطبيق العملاء — العرائس والعرسان). مطلوب منك تقرير تدقيق تقني **قائم على
> الكود الفعلي فقط**، لأن مخرجاتك ستُستخدم في قرارات معمارية لمشروع تكامل
> مع منصة مزوّدي الخدمات.
>
> ### قواعد إلزامية
>
> 1. **لا تخمّن.** أي استنتاج غير مدعوم بملف وسطر يجب أن يُكتب صراحةً
>    `UNVERIFIED` مع سبب التعذّر.
> 2. **وجود الشاشة ≠ وجود الوظيفة.** لا تقل "الميزة موجودة" لأن هناك شاشة لها.
>    أثبت أنها تحفظ بيانات فعلًا، واذكر الملف الذي يقوم بالحفظ.
> 3. **كل ادّعاء يحتاج دليلًا** بصيغة `path/to/File.kt:123`.
> 4. إن كان ملف/مكتبة/خدمة غير موجود → اكتب `NOT PRESENT`، ولا تفترض وجوده.
> 5. لا تُعدّل أي ملف. التدقيق للقراءة فقط.
> 6. اكتب التقرير **بالإنجليزية** (للدقة التقنية)، مع السماح بملاحظات بالعربية.

---

## 2. الملفات المطلوبة

رتّبها بالأولوية. **Tier 0 إجباري**، والباقي حسب توفّره.

### Tier 0 — إجباري (هذه وحدها تكفي للبدء)

| # | الملف / المجلد | السبب |
|---|---|---|
| 1 | `settings.gradle` أو `settings.gradle.kts` | الـ modules والـ repositories |
| 2 | `build.gradle` (root) | الإصدارات، الـ plugins |
| 3 | `app/build.gradle` أو `app/build.gradle.kts` | **كل المكتبات** = الـ stack الحقيقي، `minSdk/targetSdk`, `applicationId` |
| 4 | `app/src/main/AndroidManifest.xml` | الصلاحيات، الـ activities، الـ services، الـ deep links |
| 5 | `gradle/libs.versions.toml` (إن وُجد) | version catalog |

### Tier 1 — مهم جدًا

| # | المطلوب | السبب |
|---|---|---|
| 6 | شجرة الملفات الكاملة (أمر في §3) | خريطة الـ packages والـ screens |
| 7 | كل ملفات **الشبكة**: أي `Retrofit`/`OkHttp`/`Ktor`/`ApiService`/`*Repository` | هل يوجد تكامل شبكة أصلًا، وما الـ endpoints |
| 8 | كل ملفات **المصادقة**: `*Auth*`, `*Login*`, `*Session*`, `*Token*`, أي `Otp` | أهم جزء — هل المصادقة حقيقية أم شكلية |
| 9 | كل ملفات **قاعدة البيانات المحلية**: `@Entity`, `@Dao`, `RoomDatabase`, `SQLiteOpenHelper`, أي migrations | الداتا موديل الحقيقي |
| 10 | ملف `google-services.json` **بحذر** (احذف المفاتيح/الـ API keys قبل المشاركة، أو اكتفِ بذكر وجوده) | هل Firebase مستخدم فعلًا |
| 11 | أي ملف فيه بيانات تجريبية/demo/hardcoded | لقياس "حقيقي vs وهمي" |

### Tier 2 — إن كان متاحًا بسهولة

| # | المطلوب |
|---|---|
| 12 | `navigation/` أو `*NavGraph*` أو أي ملف تنقّل (Compose Navigation / Navigation XML) |
| 13 | `app/src/main/res/xml/network_security_config.xml` |
| 14 | `proguard-rules.pro` |
| 15 | قائمة الـ DI modules (`Hilt`/`Koin`/`Dagger`) |
| 16 | أي `README` أو docs للمشروع |
| 17 | الـ `build/` **مستبعد** — لا ترسله (ضخم وبلا قيمة) |

### ملاحظة عند الإرسال

- الأفضل: **zip** للمشروع مع استبعاد `build/`, `.gradle/`, `.idea/`, `*.iml`.
- أو أوامر الاستخراج المباشرة في §3 (تنتج ملفات نصية صغيرة يمكن لصقها).
- لا ترسل مكتبات ثنائية أو صور أو خطوط.

---

## 3. الأوامر الجاهزة (لتشغيلها وإرسال ناتجها)

```bash
# 1) شجرة المشروع (بلا build)
find . -type f \( -name "*.kt" -o -name "*.java" -o -name "*.xml" \) \
  -not -path "*/build/*" -not -path "*/.gradle/*" | sort

# 2) كل ملفات الـ Gradle
cat settings.gradle settings.gradle.kts build.gradle build.gradle.kts \
    app/build.gradle app/build.gradle.kts gradle/libs.versions.toml 2>/dev/null

# 3) الـ Manifest
cat app/src/main/AndroidManifest.xml

# 4) الشبكة: هل يوجد أي كود شبكة؟
grep -rn "Retrofit\|OkHttp\|HttpURLConnection\|Volley\|Ktor\|HttpClient" \
  --include=*.kt --include=*.java . | head -60

# 5) الـ endpoints والعناوين
grep -rnoE "https?://[a-zA-Z0-9./_?=&%:-]+" --include=*.kt --include=*.java . \
  | grep -viE "schemas.android.com|xmlns|apache.org|w3.org" | sort -u | head -60

# 6) قاعدة البيانات المحلية
grep -rn "@Entity\|@Dao\|RoomDatabase\|SQLiteOpenHelper\|@Database\|Migration" \
  --include=*.kt --include=*.java . | head -60

# 7) التخزين الآمن للجلسة
grep -rn "SharedPreferences\|EncryptedSharedPreferences\|DataStore\|KeyStore\|getSharedPreferences" \
  --include=*.kt --include=*.java . | head -40

# 8) المصادقة
grep -rniE "login|signin|signup|register|otp|verif|token|session|jwt|bearer" \
  --include=*.kt --include=*.java . | head -80

# 9) Firebase / خدمات خارجية
grep -rn "Firebase\|Firestore\|RealtimeDatabase\|google-services\|Analytics\|Crashlytics" \
  --include=*.kt --include=*.java --include=*.gradle --include=*.kts . | head -40

# 10) بيانات وهمية / مؤقتة
grep -rniE "mock|fake|dummy|sample|demo|hardcod|TODO|FIXME|stub" \
  --include=*.kt --include=*.java . | head -80

# 11) الدفع
grep -rniE "payment|stripe|paymob|fawry|instapay|checkout|billing|invoice" \
  --include=*.kt --include=*.java . | head -40

# 12) الإشعارات
grep -rniE "FirebaseMessagingService|NotificationManager|OneSignal|push" \
  --include=*.kt --include=*.java . | head -30
```

---

## 4. صيغة التقرير المطلوبة

اكتب التقرير بهذه الأقسام بالترتيب. **لا تحذف قسمًا** — إن لم ينطبق اكتب
`NOT PRESENT`.

### R1 — Stack & Build
- اللغة، إصدار Kotlin/Java، AGP، `minSdk`/`targetSdk`/`compileSdk`، `applicationId`.
- نوع الـ UI: Jetpack Compose أم XML views (أثبت بأمر: عدد ملفات `@Composable` مقابل `layout/*.xml`).
- أهم المكتبات من `app/build.gradle` مع الإصدارات.
- الـ modules (هل مشروع multi-module؟).

### R2 — Package / Module Map
شجرة الـ packages الرئيسية ودور كل واحدة (سطر واحد لكل).

### R3 — Screen Inventory
جدول: `الملف | اسم الشاشة | مصدر البيانات (API / Room / hardcoded) | هل الحفظ فعلي؟`

### R4 — Data Layer
- كل `@Entity` بحقوله（أو الجدول المكافئ）.
- `@Dao` والعمليات.
- إصدار الـ DB وأي `Migration` موجودة.
- العلاقات (FK) وهل فيه تكرار لكيانات موجودة في الخادم.

### R5 — Auth & Session
- كيف يسجّل المستخدم دخوله؟ (OTP؟ هاتف؟ بريد؟ كلمة سر؟)
- أين يُخزَّن الـ token؟ (نوع التخزين، وهل مشفّر)
- هل يوجد `refresh token`؟ هل يُتحقق من الصلاحية محليًا؟
- هل يمكن تجاوز المصادقة؟ (مثال: شاشة تدخل بدون token)
- هل توجد بيانات دخول ثابتة في الكود؟

### R6 — Networking
- هل يوجد طبقة شبكة أصلًا؟ نعم/لا + دليل.
- جدول بنقاط النهاية: `Method | Path | المستخدم في الملف | الوظيفة`.
- الـ base URL ومن أين يُقرأ (hardcoded أم build config؟).
- هل يوجد `Auth interceptor`؟ معالجة أخطاء؟ retry؟ SSL pinning؟

### R7 — Booking / Order Flow (الأهم)
تتبّع **رحلة مستخدم كاملة** من الكود:
`تصفح الخدمة → اختيار → إضافة للسلة (إن وُجد) → طلب حجز → حفظ`
- اذكر كل ملف/دالة تمر بها.
- أين تُحفظ النتيجة؟ (Room؟ SharedPreferences؟ API؟)
- هل يوجد مفهوم `status` للحجز؟ اذكر القيم.
- هل يوجد فرق بين طلب السوق (marketplace) والحجز الخاص؟

### R8 — Payments
هل يوجد تكامل دفع حقيقي؟ ما الـ SDK/الـ gateway؟ وهل يوجد webhook أو تحقق من الدفع؟

### R9 — Notifications & Chat
هل يوجد push فعلي (FCM)؟ هل توجد شاشة محادثة، وأين تُحفظ الرسائل؟

### R10 — Third-party Services
كل خدمة خارجية موجودة فعلًا في الاعتماديات أو الكود.

### R11 — Mock / Hardcoded Inventory
جدول: `الملف | نوع البيانات الوهمية | هل تُستخدم في مسار الإنتاج؟`

### R12 — الفجوات مقابل متطلبات التكامل
لكل بند: `موجود | جزئي | غير موجود` مع دليل:
1. هوية عميل موحّدة (هاتف/OTP).
2. كتالوج خدمات ومنتجات من مصدر ديناميكي.
3. صور ووصف وأسعار من الخادم.
4. إتاحة/مواعيد (availability).
5. سلة (cart) وطلب حجز.
6. متابعة حالة الحجز.
7. دفع عربون.
8. محادثة مع المزوّد.
9. إشعارات.
10. هل يوجد أي اتصال مباشر بقاعدة بيانات أو خادم منصة المزوّدين؟ (**يجب أن يكون: لا**)

### R13 — المخاطر
أعلى 10 مخاطر تقنية في التطبيق مع دليل وملف.

---

## 5. ما أحتاجه تحديدًا من إجابات (مختصر التنفيذ)

حتى لو لم تستطع إنتاج التقرير كاملًا، فهذه **الأسئلة الاثنا عشر** هي الحد
الأدنى المفيد. أجب عنها بدليل `file:line`:

| # | السؤال | لماذا |
|---|---|---|
| Q1 | ما الـ `applicationId` و`minSdk`/`targetSdk`؟ | التوافق |
| Q2 | Compose أم XML؟ | حجم إعادة الاستخدام |
| Q3 | هل يوجد أي `Retrofit`/`OkHttp`/`Ktor` في الاعتماديات؟ | وجود طبقة شبكة |
| Q4 | ما الـ base URL، وهل هو hardcoded؟ | جاهزية الربط بـ Core |
| Q5 | هل المصادقة حقيقية؟ بأي آلية (OTP/بريد)؟ | حجر أساس التكامل |
| Q6 | أين يُخزَّن الـ token؟ وهل مشفّر؟ | الأمان |
| Q7 | هل يوجد Room/SQLite؟ وما أهم 5 كيانات؟ | مطابقة الداتا موديل |
| Q8 | أين تُحفظ الحجوزات فعليًا؟ | هل هي حقيقية أم واجهة |
| Q9 | هل يوجد Firebase (وأي منتج تحديدًا)؟ |基础设施 قائمة |
| Q10 | هل يوجد كود دفع؟ أي مزوّد؟ | متطلب 10 |
| Q11 | كم نسبة الشاشات التي تعتمد على بيانات ثابتة؟ | قياس "حقيقي vs ديمو" |
| Q12 | هل التطبيق يتصل مباشرة بأي DB أو خادم غير مقصود؟ | مخالفة معمارية حرجة |

---

## 6. الممنوعات في التقرير

- ❌ "يبدو أن…" / "من المحتمل أن…" بدون دليل.
- ❌ وصف شاشة كأنها وظيفة عاملة.
- ❌ افتراض وجود backend أو Firebase أو PostgreSQL.
- ❌ تلخيص المكتبات من الذاكرة بدل قراءة ملف الـ Gradle.
- ❌ إخفاء الفجوات — التقرير الصادق أنفع من تقرير مكتمل شكليًا.

---

## 7. عند وصول التقرير

سيُدمج في `docs/audit/A-B-current-state.md` (القسم A) ويُستخدم لتحديث:
- **F** — تدفق البيانات بين الأندرويد والـ Core
- **G** — عقود الـ API المطلوبة من جهة العميل
- **H** — استراتيجية التزامن
- **I** — استراتيجية المصادقة
- **K** — الملفات التي تحتاج تعديلًا
