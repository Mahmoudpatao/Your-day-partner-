/**
 * Text for /privacy and /terms.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * PLACEHOLDER. The final Arabic wording is supplied by the site owner and pasted
 * into this file. Nothing here is legal advice and nothing here may be shipped as
 * approved policy wording: the marker is rendered on the page so a visitor is
 * never shown draft text presented as final.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type { PublicRoute } from './publicRoutes';

export interface LegalSection {
  heading: string;
  paragraphs: string[];
}

export interface LegalDocument {
  title: string;
  /** Shown under the title; '' hides it. */
  updatedOn: string;
  placeholder: boolean;
  sections: LegalSection[];
}

const PLACEHOLDER_NOTE =
  'النص أدناه مسوَّد مؤقتًا: يُستبدل بنص سياسة الخصوصية المعتمد قبل الإطلاق الرسمي.';

export const PRIVACY_DOCUMENT: LegalDocument = {
  title: 'سياسة الخصوصية',
  updatedOn: '',
  placeholder: true,
  sections: [
    {
      heading: 'مسوَّدة',
      paragraphs: [PLACEHOLDER_NOTE],
    },
    {
      heading: 'ما نجمعه',
      paragraphs: [
        'بيانات الحساب (الاسم، البريد الإلكتروني، رقم الهاتف) وبيانات المنشأة التي تُدخلها للعمل على المنظومة.',
        'بيانات الحجوزات والفواتير والمدفوعات التي تُدخلها أنت أو فريقك لتشغيل المنشأة.',
      ],
    },
    {
      heading: 'كيف نستخدم البيانات',
      paragraphs: [
        'لتشغيل المنظومة التي اشتركت فيها: الحجوزات، الفواتير، التقارير، وإدارة الفروع والفريق.',
        'لا نبيع بياناتك، ولا نشاركها مع جهات أخرى لأغراض تسويقية.',
      ],
    },
    {
      heading: 'الاحتفاظ والحذف',
      paragraphs: [
        'تبقى بياناتك محفوظة طوال مدة الاشتراك وفق المدة التي يحددها النص المعتمد.',
      ],
    },
    {
      heading: 'التواصل',
      paragraphs: ['لأي استفسار يخص بياناتك، تواصل معنا عبر بيانات الاتصال المنشورة في الموقع.'],
    },
  ],
};

export const TERMS_DOCUMENT: LegalDocument = {
  title: 'شروط الاستخدام',
  updatedOn: '',
  placeholder: true,
  sections: [
    {
      heading: 'مسوَّدة',
      paragraphs: [
        'النص أدناه مسوَّد مؤقتًا: يُستبدل بشروط الاستخدام المعتمدة قبل الإطلاق الرسمي.',
      ],
    },
    {
      heading: 'الحساب',
      paragraphs: [
        'أنت مسؤول عن سرية بيانات الدخول وعن كل نشاط يجري من خلال حسابك.',
      ],
    },
    {
      heading: 'الاستخدام المقبول',
      paragraphs: [
        'يُستخدم الحساب في إدارة أنشطة خدمات الأعراس. يُمنع استخدام المنظومة في أي غرض مخالف للقانون.',
      ],
    },
    {
      heading: 'الاشتراك والتجربة',
      paragraphs: [
        'تُنشأ فترة تجريبية تلقائيًا لحساب المزوّد الجديد، وتُكمل بيانات المنشأة من لوحة التحكم.',
      ],
    },
    {
      heading: 'تعديل الشروط',
      paragraphs: ['قد تُحدَّث هذه الشروط، ويُعلن عن التحديث في هذه الصفحة.'],
    },
  ],
};

export const LEGAL_DOCUMENTS: Record<PublicRoute, LegalDocument> = {
  privacy: PRIVACY_DOCUMENT,
  terms: TERMS_DOCUMENT,
};
