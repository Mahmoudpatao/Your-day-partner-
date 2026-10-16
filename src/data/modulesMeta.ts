import { BusinessType } from '../types';

export interface ModuleDefinition {
  id: BusinessType;
  nameAr: string;
  nameEn: string;
  shortDescAr: string;
  shortDescEn: string;
  iconName: string;
  tag: string;
  featuresListAr: string[];
  featuresListEn: string[];
}

export interface BusinessActivity {
  id: BusinessType;
  moduleKey: string;
  label: string;
  labelEn: string;
}

export const CANONICAL_MODULE_KEYS: BusinessType[] = [
  'wedding_hall',
  'dresses',
  'suits',
  'dj',
  'cars',
  'makeup',
  'barber',
  'flowers',
  'accessories',
];

export const CANONICAL_REGISTRATION_ACTIVITIES: BusinessActivity[] = [
  { id: 'wedding_hall', moduleKey: 'halls', label: 'قاعات الزفاف', labelEn: 'Wedding Halls' },
  { id: 'dresses', moduleKey: 'dresses', label: 'فساتين الزفاف', labelEn: 'Wedding Dresses' },
  { id: 'suits', moduleKey: 'suits', label: 'بدل الزفاف', labelEn: 'Wedding Suits' },
  { id: 'dj', moduleKey: 'dj', label: 'DJ', labelEn: 'DJ' },
  { id: 'cars', moduleKey: 'cars', label: 'سيارات الزفاف', labelEn: 'Wedding Cars' },
  { id: 'makeup', moduleKey: 'makeup', label: 'التجميل', labelEn: 'Beauty & Makeup' },
  { id: 'barber', moduleKey: 'barbers', label: 'الحلاقة', labelEn: 'Groom Barber' },
  { id: 'flowers', moduleKey: 'flowers', label: 'الزهور', labelEn: 'Flowers & Decor' },
  { id: 'accessories', moduleKey: 'accessories', label: 'الإكسسوارات', labelEn: 'Accessories' },
];

export const BUSINESS_ACTIVITIES = CANONICAL_REGISTRATION_ACTIVITIES;

export const BUSINESS_MODULES: Record<BusinessType, ModuleDefinition> = {
  wedding_hall: {
    id: 'wedding_hall',
    nameAr: 'إدارة قاعات الأفراح',
    nameEn: 'Wedding Hall Management',
    shortDescAr: 'إدارة جداول القاعات، الباقات، السعة، الديكورات، وخدمات الضيافة',
    shortDescEn: 'Hall schedules, packages, capacity, catering, decor & stages',
    iconName: 'Building2',
    tag: 'قاعات ومناسبات',
    featuresListAr: ['حجز القاعات', 'جدول التواريخ', 'سعة الضيوف', 'باقات الضيافة والكوشة', 'تجهيزات الصوت والمسرح'],
    featuresListEn: ['Hall Bookings', 'Date Availability', 'Guest Capacity', 'Catering Packages', 'Sound & Stage'],
  },
  dresses: {
    id: 'dresses',
    nameAr: 'إدارة فساتين الزفاف',
    nameEn: 'Dresses Management',
    shortDescAr: 'إدارة فساتين العرائس، المقاسات، البروفات، الإيجار والاسترجاع',
    shortDescEn: 'Bridal collections, fittings, sizes, rental & returns lifecycle',
    iconName: 'Shirt',
    tag: 'أزياء عرائس',
    featuresListAr: ['كتالوج الفساتين', 'مواعيد البروفات', 'المقاسات والتعديل', 'إدارة الإيجار والبيع', 'حالة الاسترجاع والتعقيم'],
    featuresListEn: ['Dress Catalog', 'Fitting Appointments', 'Alterations', 'Rent & Sale Lifecycle', 'Returns & Dry Cleaning'],
  },
  wedding_dresses: {
    id: 'wedding_dresses',
    nameAr: 'إدارة فساتين الزفاف',
    nameEn: 'Wedding Dresses Management',
    shortDescAr: 'إدارة فساتين العرائس، المقاسات، البروفات، الإيجار والاسترجاع',
    shortDescEn: 'Bridal collections, fittings, sizes, rental & returns lifecycle',
    iconName: 'Shirt',
    tag: 'أزياء عرائس',
    featuresListAr: ['كتالوج الفساتين', 'مواعيد البروفات', 'المقاسات والتعديل', 'إدارة الإيجار والبيع', 'حالة الاسترجاع والتعقيم'],
    featuresListEn: ['Dress Catalog', 'Fitting Appointments', 'Alterations', 'Rent & Sale Lifecycle', 'Returns & Dry Cleaning'],
  },
  suits: {
    id: 'suits',
    nameAr: 'إدارة بدلات العرسان',
    nameEn: 'Suits Management',
    shortDescAr: 'تشكيلات بدلات الزفاف، المقاسات، خياطة وتعديل، إيجار وبيع',
    shortDescEn: 'Groom suits collections, custom measurements, alterations & rentals',
    iconName: 'Briefcase',
    tag: 'أزياء عرسان',
    featuresListAr: ['تشكيلة البدلات الرسمية', 'سجل مقاسات العريس', 'جدول البروفة والتسليم', 'التأجير والبيع', 'إدارة الملحقات'],
    featuresListEn: ['Suit Collections', 'Measurements Record', 'Fittings Schedule', 'Rental & Sales', 'Accessories'],
  },
  groom_suits: {
    id: 'groom_suits',
    nameAr: 'إدارة بدلات العرسان',
    nameEn: 'Groom Suits Management',
    shortDescAr: 'تشكيلات بدلات الزفاف، المقاسات، خياطة وتعديل، إيجار وبيع',
    shortDescEn: 'Groom suits collections, custom measurements, alterations & rentals',
    iconName: 'Briefcase',
    tag: 'أزياء عرسان',
    featuresListAr: ['تشكيلة البدلات الرسمية', 'سجل مقاسات العريس', 'جدول البروفة والتسليم', 'التأجير والبيع', 'إدارة الملحقات'],
    featuresListEn: ['Suit Collections', 'Measurements Record', 'Fittings Schedule', 'Rental & Sales', 'Accessories'],
  },
  dj: {
    id: 'dj',
    nameAr: 'إدارة الدي جي وهندسة الصوت',
    nameEn: 'DJ & Sound Management',
    shortDescAr: 'إدارة عروض وحفلات الدي جي، أجهزة الصوت والإضاءة، وقوائم الأغاني',
    shortDescEn: 'DJ bookings, sound & lighting rigs, crew scheduling, playlists',
    iconName: 'Music',
    tag: 'صوتيات وإضاءة',
    featuresListAr: ['جدول الحفلات والعروض', 'قوائم الأغاني وطلبات العرسان', 'معدات الصوت والإضاءة', 'طواقم العمل الفني', 'باقات الحفلات'],
    featuresListEn: ['Event Schedule', 'Playlists & Song Requests', 'Sound & Light Equipment', 'Crew Allocation', 'Performance Packages'],
  },
  cars: {
    id: 'cars',
    nameAr: 'إدارة سيارات الزفاف',
    nameEn: 'Wedding Cars Management',
    shortDescAr: 'أسطول السيارات الفارهة والكلاسيكية، السائقين، الجداول وخطوط السير',
    shortDescEn: 'Luxury wedding car fleet, chauffeurs, schedules & routes',
    iconName: 'Car',
    tag: 'مواصلات فاخرة',
    featuresListAr: ['أسطول السيارات الفارهة', 'إدارة السائقين', 'جدول مواعيد الزفاف', 'مسارات الاستلام والتوصيل', 'حالة الصيانة'],
    featuresListEn: ['Luxury Fleet', 'Chauffeur Management', 'Event Timelines', 'Pickup & Drop-off Routes', 'Maintenance Status'],
  },
  wedding_cars: {
    id: 'wedding_cars',
    nameAr: 'إدارة سيارات الزفاف',
    nameEn: 'Wedding Cars Management',
    shortDescAr: 'أسطول السيارات الفارهة والكلاسيكية، السائقين، الجداول وخطوط السير',
    shortDescEn: 'Luxury wedding car fleet, chauffeurs, schedules & routes',
    iconName: 'Car',
    tag: 'مواصلات فاخرة',
    featuresListAr: ['أسطول السيارات الفارهة', 'إدارة السائقين', 'جدول مواعيد الزفاف', 'مسارات الاستلام والتوصيل', 'حالة الصيانة'],
    featuresListEn: ['Luxury Fleet', 'Chauffeur Management', 'Event Timelines', 'Pickup & Drop-off Routes', 'Maintenance Status'],
  },
  makeup: {
    id: 'makeup',
    nameAr: 'إدارة خبيرات التجميل',
    nameEn: 'Makeup Artist Management',
    shortDescAr: 'مواعيد وتجهيز العروس، باقات الميك أب والتسريحات، المنتجات',
    shortDescEn: 'Bridal makeup appointments, beauty packages, schedules & cosmetics',
    iconName: 'Sparkles',
    tag: 'تجميل وعناية',
    featuresListAr: ['مواعيد تجهيز العروس والمرافقات', 'باقات التجميل VIP', 'سجل المنتجات والماركات', 'إدارة الجداول', 'معرض الأعمال'],
    featuresListEn: ['Bridal Appointments', 'VIP Makeup Packages', 'Cosmetic Inventory', 'Master Schedule', 'Portfolio Gallery'],
  },
  barber: {
    id: 'barber',
    nameAr: 'إدارة صالونات الحلاقة والعناية',
    nameEn: 'Barber & Groom Care Management',
    shortDescAr: 'باقات تجهيز العريس، المواعيد المسبقة، خدمات الحلاقة والعناية',
    shortDescEn: 'Groom care packages, haircut & styling appointments, treatments',
    iconName: 'Scissors',
    tag: 'عناية بالعريس',
    featuresListAr: ['باقات يوم الزفاف للعريس', 'حجز المواعيد المسبقة', 'خدمات العناية بالبشرة والشعر', 'منتجات التصفيف', 'سجل الحجوزات'],
    featuresListEn: ['Wedding Day Groom Packages', 'Scheduled Bookings', 'Skin & Hair Treatments', 'Styling Products', 'Booking History'],
  },
  flowers: {
    id: 'flowers',
    nameAr: 'إدارة الزهور وتنسيق الأفراح',
    nameEn: 'Flowers & Floral Design',
    shortDescAr: 'مسكات العرائس، تزيين القاعات وطاولات المعازيم، زهور السيارات',
    shortDescEn: 'Bridal bouquets, centerpieces, venue floral decor & arrangements',
    iconName: 'Flower2',
    tag: 'ورود وديكور',
    featuresListAr: ['مسكات وباقات العرائس', 'تنسيق طاولات القاعة', 'تزيين سيارات الزفاف', 'مخزون الزهور الطبيعية', 'تجهيز مواقع الأفراح'],
    featuresListEn: ['Bridal Bouquets', 'Table Centerpieces', 'Wedding Car Florals', 'Fresh Flower Stock', 'Venue Setup Timeline'],
  },
  accessories: {
    id: 'accessories',
    nameAr: 'إدارة الإكسسوارات',
    nameEn: 'Accessories Management',
    shortDescAr: 'أطقم المجوهرات، التيجان، الطرح، أزرار القمصان، والساعات الفاخرة',
    shortDescEn: 'Jewelry sets, tiaras, veils, cufflinks, watches & bridal accessories',
    iconName: 'Gem',
    tag: 'إكسسوارات ومجوهرات',
    featuresListAr: ['أطقم الزفاف والتيجان الفاخرة', 'طرح العرائس وإكسسوارات الشعر', 'أزرار البدلات والساعات للعريس', 'نظام التأجير والبيع والوديعة', 'فحص الاسترجاع والتخزين'],
    featuresListEn: ['Bridal Sets & Luxury Tiaras', 'Veils & Hairpieces', 'Cufflinks & Groom Watches', 'Rent, Sale & Deposit Tracking', 'Inspection & Stockroom'],
  },
};
