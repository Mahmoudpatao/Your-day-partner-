import {
  User,
  Provider,
  Business,
  Branch,
  Employee,
  Customer,
  PrivateCustomer,
  Wedding,
  Service,
  Product,
  Booking,
  Invoice,
  Payment,
  Message,
  Conversation,
  Notification,
} from '../types';
import { Money } from '../utils/money';
import { UuidUtils } from '../utils/uuid';
import { initialSuits } from '../modules/suits/data/demoData';
import { initialDJs } from '../modules/dj/data/demoData';
import { getEventAbsoluteInterval, validateEventTimes } from '../modules/dj/services/djTimeUtils';
import {
  getEventAbsoluteInterval as getCarAbsoluteInterval,
  validateCarTimes,
} from '../modules/cars/services/carTimeUtils';

const STORAGE_KEYS = {
  USERS: 'ydp_users',
  PROVIDERS: 'ydp_providers',
  BUSINESSES: 'ydp_businesses',
  BRANCHES: 'ydp_branches',
  EMPLOYEES: 'ydp_employees',
  CUSTOMERS: 'ydp_customers',
  PRIVATE_CUSTOMERS: 'ydp_private_customers',
  WEDDINGS: 'ydp_weddings',
  SERVICES: 'ydp_services',
  PRODUCTS: 'ydp_products',
  BOOKINGS: 'ydp_bookings',
  INVOICES: 'ydp_invoices',
  PAYMENTS: 'ydp_payments',
  MESSAGES: 'ydp_messages',
  CONVERSATIONS: 'ydp_conversations',
  NOTIFICATIONS: 'ydp_notifications',
  CURRENT_USER_ID: 'ydp_current_user_id',
  CURRENT_BUSINESS_ID: 'ydp_current_business_id',
  CURRENT_BRANCH_ID: 'ydp_current_branch_id',
};

// Initial Seed Data - Egypt Configuration
const initialProvider: Provider = {
  id: 'prov_egypt_1',
  name: 'مجموعة ليلة العمر لإدارة وخدمات الأعراس',
  legalName: 'شركة ليلة العمر لتنظيم الحفلات وإدارة المنشآت ش.م.م',
  commercialRegistrationNumber: '198420',
  taxRegistrationNumber: '450-892-311',
  country: 'EG',
  currency: 'EGP',
  taxRate: 14, // 14% Egyptian standard VAT (fully configurable)
  isTaxEnabled: true,
  invoiceSettings: {
    prefix: 'INV-EG',
    footerNotes: 'فاتورة ضريبية رسمية تخضع للضوابط والقوانين المنظمة لضريبة القيمة المضافة بمصر',
    paymentTermsDays: 14,
    showTaxBreakdown: true,
  },
  email: 'info@laylatelomr.eg',
  phone: '+20 2 2810 5000',
  city: 'القاهرة',
  address: 'شارع التسعين الشمالي، مجمع البنوك، التجمع الخامس، القاهرة الجديدة',
  status: 'active',
  createdAt: '2024-01-15T00:00:00Z',
};

const initialUsers: User[] = [
  {
    id: 'usr_admin_platform',
    name: 'المدير الأعلى للمنصة (Platform Super Admin)',
    nameEn: 'Your Day Platform Super Admin',
    email: 'superadmin@yourday.eg',
    phone: '+20 100 000 0001',
    role: 'platform_super_admin',
    providerId: 'prov_egypt_1',
    accessibleBusinessIds: ['biz_hall_1', 'biz_dresses_1', 'biz_suits_1', 'biz_dj_1', 'biz_cars_1', 'biz_acc_1', 'biz_accessories_1', 'biz_makeup_1', 'biz_flowers_1', 'biz_barber_1'],
    accessibleBranchIds: ['all'],
    createdAt: '2024-01-01T00:00:00Z',
  },
  {
    id: 'usr_admin_standard',
    name: 'مدير المنصة العام (Platform Admin)',
    nameEn: 'Platform General Admin',
    email: 'admin@yourday.eg',
    phone: '+20 100 000 0002',
    role: 'platform_admin',
    providerId: 'prov_egypt_1',
    accessibleBusinessIds: ['biz_hall_1', 'biz_dresses_1', 'biz_suits_1', 'biz_dj_1', 'biz_cars_1', 'biz_acc_1', 'biz_accessories_1'],
    accessibleBranchIds: ['all'],
    createdAt: '2024-01-02T00:00:00Z',
  },
  {
    id: 'usr_admin_ops',
    name: 'مدير العمليات المركزية (Platform Operations)',
    nameEn: 'Platform Operations Admin',
    email: 'operations@yourday.eg',
    phone: '+20 100 000 0003',
    role: 'platform_operations',
    providerId: 'prov_egypt_1',
    accessibleBusinessIds: ['biz_hall_1', 'biz_dresses_1', 'biz_suits_1', 'biz_dj_1', 'biz_cars_1'],
    accessibleBranchIds: ['all'],
    createdAt: '2024-01-03T00:00:00Z',
  },
  {
    id: 'usr_admin_finance',
    name: 'مدير الرقابة المالية (Platform Finance)',
    nameEn: 'Platform Finance Admin',
    email: 'finance@yourday.eg',
    phone: '+20 100 000 0004',
    role: 'platform_finance',
    providerId: 'prov_egypt_1',
    accessibleBusinessIds: ['biz_hall_1', 'biz_dresses_1', 'biz_suits_1', 'biz_dj_1', 'biz_cars_1'],
    accessibleBranchIds: ['all'],
    createdAt: '2024-01-04T00:00:00Z',
  },
  {
    id: 'usr_admin_support',
    name: 'مسؤول الدعم الفني (Platform Support)',
    nameEn: 'Platform Support Specialist',
    email: 'support@yourday.eg',
    phone: '+20 100 000 0005',
    role: 'platform_support',
    providerId: 'prov_egypt_1',
    accessibleBusinessIds: ['biz_hall_1', 'biz_dresses_1', 'biz_suits_1'],
    accessibleBranchIds: ['all'],
    createdAt: '2024-01-05T00:00:00Z',
  },
  {
    id: 'usr_admin_sec',
    name: 'مراجع الأمان السيبراني (Platform Security Auditor)',
    nameEn: 'Security & Audit Officer',
    email: 'security@yourday.eg',
    phone: '+20 100 000 0006',
    role: 'platform_security_auditor',
    providerId: 'prov_egypt_1',
    accessibleBusinessIds: ['biz_hall_1'],
    accessibleBranchIds: ['all'],
    createdAt: '2024-01-06T00:00:00Z',
  },
  {
    id: 'usr_admin_ro',
    name: 'مدقق القراءة فقط (Platform Read-Only Auditor)',
    nameEn: 'Read-Only Compliance Auditor',
    email: 'auditor@yourday.eg',
    phone: '+20 100 000 0007',
    role: 'platform_read_only_auditor',
    providerId: 'prov_egypt_1',
    accessibleBusinessIds: ['biz_hall_1'],
    accessibleBranchIds: ['all'],
    createdAt: '2024-01-07T00:00:00Z',
  },
  {
    id: 'usr_owner_1',
    name: 'م. أحمد حسام الشريف',
    nameEn: 'Eng. Ahmed El Sherif',
    email: 'ahmed@laylatelomr.eg',
    phone: '+20 100 123 4567',
    role: 'owner',
    providerId: 'prov_egypt_1',
    accessibleBusinessIds: ['biz_hall_1', 'biz_dresses_1', 'biz_suits_1', 'biz_dj_1', 'biz_cars_1', 'biz_acc_1', 'biz_accessories_1', 'biz_flowers_1'],
    accessibleBranchIds: ['all'],
    createdAt: '2024-01-15T00:00:00Z',
  },
  {
    id: 'usr_manager_1',
    name: 'أ. نورهان السعدني',
    nameEn: 'Nourhan El Saadany',
    email: 'nourhan@laylatelomr.eg',
    phone: '+20 111 987 6543',
    role: 'manager',
    providerId: 'prov_egypt_1',
    accessibleBusinessIds: ['biz_hall_1', 'biz_dresses_1', 'biz_suits_1', 'biz_dj_1', 'biz_cars_1', 'biz_acc_1', 'biz_accessories_1', 'biz_makeup_1', 'biz_flowers_1'],
    accessibleBranchIds: ['all'],
    createdAt: '2024-02-01T00:00:00Z',
  },
  {
    id: 'usr_branch_mgr_1',
    name: 'أ. طارق عبد العزيز',
    nameEn: 'Tariq Abdelaziz',
    email: 'tariq.branch@laylatelomr.eg',
    phone: '+20 122 345 6789',
    role: 'branch_manager',
    providerId: 'prov_egypt_1',
    accessibleBusinessIds: ['biz_hall_1', 'biz_accessories_1'],
    accessibleBranchIds: ['br_hall_tagamoa', 'br_accessories_tagamoa'],
    createdAt: '2024-02-15T00:00:00Z',
  },
  {
    id: 'usr_accountant_1',
    name: 'أ. محمود عبد الرحمن',
    nameEn: 'Mahmoud Abdelrahman',
    email: 'mahmoud.finance@laylatelomr.eg',
    phone: '+20 102 456 7890',
    role: 'accountant',
    providerId: 'prov_egypt_1',
    accessibleBusinessIds: ['biz_hall_1', 'biz_cars_1', 'biz_dresses_1', 'biz_suits_1', 'biz_dj_1', 'biz_acc_1', 'biz_accessories_1', 'biz_makeup_1', 'biz_flowers_1'],
    accessibleBranchIds: ['all'],
    createdAt: '2024-03-01T00:00:00Z',
  },
  {
    id: 'usr_employee_1',
    name: 'منة الله الشناوي',
    nameEn: 'Menna El Shennawy',
    email: 'menna.events@laylatelomr.eg',
    phone: '+20 106 789 0123',
    role: 'employee',
    providerId: 'prov_egypt_1',
    accessibleBusinessIds: ['biz_hall_1', 'biz_dresses_1', 'biz_suits_1', 'biz_dj_1', 'biz_cars_1', 'biz_acc_1', 'biz_accessories_1', 'biz_makeup_1', 'biz_flowers_1'],
    accessibleBranchIds: ['br_dresses_korba', 'br_suits_mohandessin', 'br_suits_heliopolis', 'br_dj_cairo', 'br_dj_giza', 'br_makeup_tagamoa', 'br_makeup_zayed'],
    createdAt: '2024-03-15T00:00:00Z',
  },
  {
    id: 'usr_staff_1',
    name: 'كريم عبد الهادي',
    nameEn: 'Karim Abdelhady',
    email: 'karim.ops@laylatelomr.eg',
    phone: '+20 115 678 9012',
    role: 'staff',
    providerId: 'prov_egypt_1',
    accessibleBusinessIds: ['biz_cars_1', 'biz_suits_1'],
    accessibleBranchIds: ['br_cars_cairo', 'br_suits_mohandessin'],
    createdAt: '2024-04-01T00:00:00Z',
  },
];

const initialBusinesses: Business[] = [
  {
    id: 'biz_hall_1',
    providerId: 'prov_egypt_1',
    name: 'قصر البارون الكبرى للأفراح والمؤتمرات',
    nameEn: 'El Baron Grand Wedding Palace',
    type: 'wedding_hall',
    licenseNumber: 'CR-EG-198420-H',
    phone: '+20 2 2810 5001',
    email: 'palace@laylatelomr.eg',
    status: 'active',
    branchesCount: 2,
    description: 'قاعات ملكية فخمة بأنظمة صوت وإضاءة سينمائية، بوفيه مفتوح، ومسرح زفاف فاخر يتسع حتى 700 ضيف.',
    createdAt: '2024-01-20T00:00:00Z',
  },
  {
    id: 'biz_dresses_1',
    providerId: 'prov_egypt_1',
    name: 'دار زفاف كوتور لفساتين العرائس',
    nameEn: 'Zafaf Bridal Haute Couture',
    type: 'dresses',
    licenseNumber: 'CR-EG-198420-D',
    phone: '+20 2 2418 3344',
    email: 'dresses@laylatelomr.eg',
    status: 'active',
    branchesCount: 2,
    description: 'أرقى كولكشن فساتين زفاف وسواريه أوروبية، تفصيل كوتور خاص، وبروفات حصرية مع استشارات المظهر.',
    createdAt: '2024-02-01T00:00:00Z',
  },
  {
    id: 'biz_suits_1',
    providerId: 'prov_egypt_1',
    name: 'دار أوسكار لبدلات العريس والتاكسيدو',
    nameEn: 'Oscar Groom Tuxedos & Suits',
    type: 'suits',
    licenseNumber: 'CR-EG-198420-S',
    phone: '+20 2 3345 8899',
    email: 'suits@laylatelomr.eg',
    status: 'active',
    branchesCount: 2,
    description: 'أرقى تشكيلة بدلات تاكسيدو ملكية، تفصيل إيطالي مخصص، قمصان وبابيون وإكسسوارات رجالية راقية للزفاف والمناسبات.',
    createdAt: '2024-02-10T00:00:00Z',
  },
  {
    id: 'biz_dj_1',
    providerId: 'prov_egypt_1',
    name: 'شركة نغم لهندسة الصوت والدي جي',
    nameEn: 'Nagham DJ & Sound Engineering',
    type: 'dj',
    licenseNumber: 'CR-EG-198420-DJ',
    phone: '+20 2 2795 4400',
    email: 'dj@laylatelomr.eg',
    status: 'active',
    branchesCount: 2,
    description: 'أرقى عروض الدي جي وحفلات الزفاف، أحدث أنظمة الصوت لاين أري، إضاءة متحركة، مؤثرات بصرية وطواقم فنية متخصصة.',
    createdAt: '2024-03-01T00:00:00Z',
  },
  {
    id: 'biz_cars_1',
    providerId: 'prov_egypt_1',
    name: 'رويال ليموزين مصر لسيارات الزفاف',
    nameEn: 'Royal Limousine Egypt Fleet',
    type: 'cars',
    licenseNumber: 'CR-EG-198420-C',
    phone: '+20 100 555 7788',
    email: 'cars@laylatelomr.eg',
    status: 'active',
    branchesCount: 2,
    description: 'أسطول سيارات رولز رويس فانتوم، مرسيدس مايباخ، وكابريوليه كلاسيك مع سائقين مدربين وتزيين راقي.',
    createdAt: '2024-03-01T00:00:00Z',
  },
  {
    id: 'biz_acc_1',
    providerId: 'prov_egypt_1',
    name: 'بريق للألماظ وإكسسوارات العرائس',
    nameEn: 'Bareeq Bridal Jewels & Accessories',
    type: 'accessories',
    licenseNumber: 'CR-EG-198420-A',
    phone: '+20 2 3851 2299',
    email: 'accessories@laylatelomr.eg',
    status: 'active',
    branchesCount: 1,
    description: 'أطقم زفاف زركون وألماس سويسري فاخر، تيجان ملكية، طرحات مشغولة يدوياً، وأزرار أكمام وساعات للعريس.',
    createdAt: '2024-04-10T00:00:00Z',
  },
  {
    id: 'biz_makeup_1',
    providerId: 'prov_egypt_1',
    name: 'مركز لمسة حرير لميكب العرائس والجمال',
    nameEn: 'Silk Touch Bridal Makeup & Beauty Studio',
    type: 'makeup',
    licenseNumber: 'CR-EG-198420-MU',
    phone: '+20 102 999 8811',
    email: 'makeup@laylatelomr.eg',
    status: 'active',
    branchesCount: 2,
    description: 'أرقى خدمات ميكب العرائس الملكي، تسريحات الشعر الفاخرة، بروفات مسبقة وخدمات منزلية وخارجية بأفخم الماركات العالمية.',
    createdAt: '2024-03-01T00:00:00Z',
  },
  {
    id: 'biz_barber_1',
    providerId: 'prov_egypt_1',
    name: 'صالون العريس الملكي للحلاقة والعناية',
    nameEn: 'The Royal Groom Barber & Men Care Studio',
    type: 'barber',
    licenseNumber: 'CR-EG-198420-BR',
    phone: '+20 101 223 3445',
    email: 'barber@laylatelomr.eg',
    status: 'active',
    branchesCount: 2,
    description: 'أرقى صالون متكامل لتجهيز العرسان، قصات وتصفيف الشعر الكلاسيكي والحديث، حمامات البخار والمناشف الساخنة، وعلاجات البشرة الملكية.',
    createdAt: '2024-03-01T00:00:00Z',
  },
  {
    id: 'biz_flowers_1',
    providerId: 'prov_egypt_1',
    name: 'بوتيك توليب لتصميم زهور وزينة الأعراس',
    nameEn: 'Tulip Floral Design & Wedding Flowers Boutique',
    type: 'flowers',
    licenseNumber: 'CR-EG-198420-FL',
    phone: '+20 102 334 5566',
    email: 'flowers@laylatelomr.eg',
    status: 'active',
    branchesCount: 2,
    description: 'أرقى باقات ومسكات العرائس الملكية، تنسيق زهور طاولات ومسارح القاعات، تزيين سيارات الزفاف، واستيراد أجود الزهور الهولندية والأوركيد.',
    createdAt: '2024-03-01T00:00:00Z',
  },
  {
    id: 'biz_accessories_1',
    providerId: 'prov_egypt_1',
    name: 'دار بريق لإكسسوارات ومجوهرات الزفاف الملكية',
    nameEn: 'Bareeq Haute Joaillerie & Bridal Accessories',
    type: 'accessories',
    licenseNumber: 'CR-EG-198420-ACC',
    phone: '+20 2 3851 2299',
    email: 'accessories@laylatelomr.eg',
    status: 'active',
    branchesCount: 2,
    description: 'أطقم زفاف زركون وألماس سويسري فاخر، تيجان ملكية، طرحات مشغولة يدوياً، أزرار أكمام وساعات للعريس، وخدمات القياس والتأجير والبيع الفاخر.',
    createdAt: '2024-03-01T00:00:00Z',
  },
];

const initialBranches: Branch[] = [
  {
    id: 'br_dj_cairo',
    businessId: 'biz_dj_1',
    providerId: 'prov_egypt_1',
    name: 'فرع مدينة نصر - القاهرة',
    nameEn: 'Nasr City Branch - Cairo',
    code: 'CAI-DJ01',
    city: 'القاهرة',
    address: 'شارع عباس العقاد، مدينة نصر',
    phone: '+20 2 2270 3344',
    managerEmployeeId: 'usr_employee_1',
    isActive: true,
    capacity: 20,
    createdAt: '2024-03-01T00:00:00Z',
  },
  {
    id: 'br_dj_giza',
    businessId: 'biz_dj_1',
    providerId: 'prov_egypt_1',
    name: 'فرع الشيخ زايد - الجيزة',
    nameEn: 'Sheikh Zayed Branch - Giza',
    code: 'GIZ-DJ02',
    city: 'الجيزة',
    address: 'وصلة دهشور، الشيخ زايد',
    phone: '+20 2 3850 7788',
    managerEmployeeId: 'usr_employee_1',
    isActive: true,
    capacity: 15,
    createdAt: '2024-03-15T00:00:00Z',
  },
  {
    id: 'br_suits_mohandessin',
    businessId: 'biz_suits_1',
    providerId: 'prov_egypt_1',
    name: 'فرع المهندسين - الجيزة',
    nameEn: 'Mohandessin Branch - Giza',
    code: 'GIZ-ST01',
    city: 'الجيزة',
    address: 'شارع جامعة الدول العربية، المهندسين',
    phone: '+20 2 3760 1122',
    managerEmployeeId: 'usr_employee_1',
    isActive: true,
    capacity: 50,
    createdAt: '2024-02-10T00:00:00Z',
  },
  {
    id: 'br_suits_heliopolis',
    businessId: 'biz_suits_1',
    providerId: 'prov_egypt_1',
    name: 'فرع مصر الجديدة - القاهرة',
    nameEn: 'Heliopolis Branch - Cairo',
    code: 'CAI-ST02',
    city: 'القاهرة',
    address: 'شارع الميرغني، مصر الجديدة',
    phone: '+20 2 2419 5566',
    managerEmployeeId: 'usr_employee_1',
    isActive: true,
    capacity: 45,
    createdAt: '2024-02-20T00:00:00Z',
  },
  {
    id: 'br_hall_tagamoa',
    businessId: 'biz_hall_1',
    providerId: 'prov_egypt_1',
    name: 'فرع التجمع الخامس (القاهرة الجديدة)',
    nameEn: 'Fifth Settlement Branch (New Cairo)',
    code: 'CAI-HL01',
    city: 'القاهرة الجديدة',
    address: 'شارع التسعين الجنوبي، خلف الجامعة الأمريكية',
    phone: '+20 2 2810 5001',
    managerEmployeeId: 'usr_branch_mgr_1',
    isActive: true,
    capacity: 650,
    createdAt: '2024-01-20T00:00:00Z',
  },
  {
    id: 'br_hall_zayed',
    businessId: 'biz_hall_1',
    providerId: 'prov_egypt_1',
    name: 'فرع الشيخ زايد (مدينة 6 أكتوبر)',
    nameEn: 'Sheikh Zayed Branch (6th of October)',
    code: 'GIZ-HL02',
    city: 'الشيخ زايد - الجيزة',
    address: 'وصلة دهشور، بجوار سوديك، الشيخ زايد',
    phone: '+20 2 3850 6002',
    managerEmployeeId: 'emp_hall_zayed',
    isActive: true,
    capacity: 450,
    createdAt: '2024-02-15T00:00:00Z',
  },
  {
    id: 'br_dresses_korba',
    businessId: 'biz_dresses_1',
    providerId: 'prov_egypt_1',
    name: 'أتيليه الكوربة - مصر الجديدة',
    nameEn: 'Al Korba Atelier - Heliopolis',
    code: 'CAI-DR01',
    city: 'القاهرة',
    address: 'شارع بغداد، الكوربة، مصر الجديدة',
    phone: '+20 2 2418 3344',
    managerEmployeeId: 'usr_employee_1',
    isActive: true,
    capacity: 40,
    createdAt: '2024-02-01T00:00:00Z',
  },
  {
    id: 'br_dresses_zamalek',
    businessId: 'biz_dresses_1',
    providerId: 'prov_egypt_1',
    name: 'بوتيك الزمالك',
    nameEn: 'Zamalek Boutique',
    code: 'CAI-DR02',
    city: 'القاهرة',
    address: 'شارع 26 يوليو، الزمالك، القاهرة',
    phone: '+20 2 2736 8899',
    isActive: true,
    capacity: 35,
    createdAt: '2024-03-01T00:00:00Z',
  },
  {
    id: 'br_cars_cairo',
    businessId: 'biz_cars_1',
    providerId: 'prov_egypt_1',
    name: 'مركز أسطول القاهرة الكبرى',
    nameEn: 'Greater Cairo Fleet Center',
    code: 'CAI-CR01',
    city: 'القاهرة',
    address: 'طريق السويس، تقاطع الدائري، شرق القاهرة',
    phone: '+20 100 555 7788',
    managerEmployeeId: 'usr_staff_1',
    isActive: true,
    capacity: 30,
    createdAt: '2024-03-01T00:00:00Z',
  },
  {
    id: 'br_cars_giza',
    businessId: 'biz_cars_1',
    providerId: 'prov_egypt_1',
    name: 'مركز أسطول الشيخ زايد والجيزة',
    nameEn: 'Sheikh Zayed & Giza Fleet Center',
    code: 'GIZ-CR02',
    city: 'الجيزة',
    address: 'محور 26 يوليو، مدخل زايد 2000، الشيخ زايد',
    phone: '+20 102 456 7890',
    managerEmployeeId: 'usr_staff_1',
    isActive: true,
    capacity: 25,
    createdAt: '2024-03-10T00:00:00Z',
  },
  {
    id: 'br_acc_mallofarabia',
    businessId: 'biz_acc_1',
    providerId: 'prov_egypt_1',
    name: 'معرض مول العرب - الشيخ زايد',
    nameEn: 'Mall of Arabia Showroom',
    code: 'GIZ-AC01',
    city: 'الجيزة',
    address: 'مول العرب، بوابة 5، ميدان جهينة، 6 أكتوبر',
    phone: '+20 2 3851 2299',
    isActive: true,
    capacity: 50,
    createdAt: '2024-04-10T00:00:00Z',
  },
  {
    id: 'br_makeup_tagamoa',
    businessId: 'biz_makeup_1',
    providerId: 'prov_egypt_1',
    name: 'فرع التجمع الخامس (القاهرة الجديدة)',
    nameEn: 'Fifth Settlement Beauty Center',
    code: 'CAI-MU01',
    city: 'القاهرة الجديدة',
    address: 'شارع التسعين الشمالي، التجمع الخامس',
    phone: '+20 102 999 8811',
    managerEmployeeId: 'usr_employee_1',
    isActive: true,
    capacity: 25,
    createdAt: '2024-03-01T00:00:00Z',
  },
  {
    id: 'br_makeup_zayed',
    businessId: 'biz_makeup_1',
    providerId: 'prov_egypt_1',
    name: 'فرع الشيخ زايد (الجيزة)',
    nameEn: 'Sheikh Zayed Studio',
    code: 'GIZ-MU02',
    city: 'الجيزة',
    address: 'محور 26 يوليو، كابيتال بيزنس بارك، الشيخ زايد',
    phone: '+20 102 999 8822',
    managerEmployeeId: 'usr_employee_1',
    isActive: true,
    capacity: 20,
    createdAt: '2024-03-15T00:00:00Z',
  },
  {
    id: 'br_barber_tagamoa',
    businessId: 'biz_barber_1',
    providerId: 'prov_egypt_1',
    name: 'فرع التجمع الخامس (القاهرة الجديدة)',
    nameEn: 'Fifth Settlement Barber Studio',
    code: 'CAI-BR01',
    city: 'القاهرة الجديدة',
    address: 'شارع التسعين الجنوبي، مجمع البنوك، التجمع الخامس',
    phone: '+20 101 223 3445',
    managerEmployeeId: 'usr_employee_1',
    isActive: true,
    capacity: 15,
    createdAt: '2024-03-01T00:00:00Z',
  },
  {
    id: 'br_barber_zayed',
    businessId: 'biz_barber_1',
    providerId: 'prov_egypt_1',
    name: 'فرع الشيخ زايد (الجيزة)',
    nameEn: 'Sheikh Zayed Barber Studio',
    code: 'GIZ-BR02',
    city: 'الجيزة',
    address: 'وصلة دهشور، مول أركان بلازا، الشيخ زايد',
    phone: '+20 106 445 5667',
    managerEmployeeId: 'usr_employee_1',
    isActive: true,
    capacity: 12,
    createdAt: '2024-03-10T00:00:00Z',
  },
  {
    id: 'br_flowers_tagamoa',
    businessId: 'biz_flowers_1',
    providerId: 'prov_egypt_1',
    name: 'فرع التجمع الخامس (القاهرة الجديدة)',
    nameEn: 'Fifth Settlement Floral Boutique',
    code: 'CAI-FL01',
    city: 'القاهرة الجديدة',
    address: 'شارع التسعين الشمالي، سيتي جيت مول، التجمع الخامس',
    phone: '+20 102 334 5566',
    managerEmployeeId: 'usr_employee_1',
    isActive: true,
    capacity: 20,
    createdAt: '2024-03-01T00:00:00Z',
  },
  {
    id: 'br_flowers_zayed',
    businessId: 'biz_flowers_1',
    providerId: 'prov_egypt_1',
    name: 'فرع الشيخ زايد (الجيزة)',
    nameEn: 'Sheikh Zayed Floral Boutique',
    code: 'GIZ-FL02',
    city: 'الجيزة',
    address: 'بفارلي هيلز، مول ويست تاون، الشيخ زايد',
    phone: '+20 102 334 5577',
    managerEmployeeId: 'usr_employee_1',
    isActive: true,
    capacity: 15,
    createdAt: '2024-03-10T00:00:00Z',
  },
  {
    id: 'br_accessories_tagamoa',
    businessId: 'biz_accessories_1',
    providerId: 'prov_egypt_1',
    name: 'فرع التجمع الخامس (القاهرة الجديدة)',
    nameEn: 'Fifth Settlement Accessories Showroom',
    code: 'CAI-AC01',
    city: 'القاهرة الجديدة',
    address: 'شارع التسعين الجنوبي، مول الداون تاون، التجمع الخامس',
    phone: '+20 2 3851 2299',
    managerEmployeeId: 'usr_employee_1',
    isActive: true,
    capacity: 25,
    createdAt: '2024-03-01T00:00:00Z',
  },
  {
    id: 'br_accessories_zayed',
    businessId: 'biz_accessories_1',
    providerId: 'prov_egypt_1',
    name: 'فرع الشيخ زايد (الجيزة)',
    nameEn: 'Sheikh Zayed Accessories Showroom',
    code: 'GIZ-AC02',
    city: 'الجيزة',
    address: 'وصلة دهشور، مول العرب، الشيخ زايد',
    phone: '+20 2 3851 2298',
    managerEmployeeId: 'usr_employee_1',
    isActive: true,
    capacity: 20,
    createdAt: '2024-03-10T00:00:00Z',
  },
];

const initialEmployees: Employee[] = [
  {
    id: 'emp_1',
    providerId: 'prov_egypt_1',
    businessId: 'biz_hall_1',
    branchId: 'br_hall_tagamoa',
    name: 'م. أحمد حسام الشريف',
    role: 'owner',
    email: 'ahmed@laylatelomr.eg',
    phone: '+20 100 123 4567',
    nationalId: '28501010104512',
    joinDate: '2024-01-15',
    salary: 65000,
    status: 'active',
  },
  {
    id: 'emp_2',
    providerId: 'prov_egypt_1',
    businessId: 'biz_dresses_1',
    branchId: 'br_dresses_korba',
    name: 'أ. نورهان السعدني',
    role: 'manager',
    email: 'nourhan@laylatelomr.eg',
    phone: '+20 111 987 6543',
    nationalId: '29003150106724',
    joinDate: '2024-02-01',
    salary: 38000,
    status: 'active',
  },
  {
    id: 'emp_3',
    providerId: 'prov_egypt_1',
    businessId: 'biz_hall_1',
    branchId: 'br_hall_tagamoa',
    name: 'أ. طارق عبد العزيز',
    role: 'branch_manager',
    email: 'tariq.branch@laylatelomr.eg',
    phone: '+20 122 345 6789',
    nationalId: '28807200103321',
    joinDate: '2024-02-15',
    salary: 28000,
    status: 'active',
  },
  {
    id: 'emp_4',
    providerId: 'prov_egypt_1',
    businessId: 'biz_hall_1',
    branchId: 'br_hall_tagamoa',
    name: 'أ. محمود عبد الرحمن',
    role: 'accountant',
    email: 'mahmoud.finance@laylatelomr.eg',
    phone: '+20 102 456 7890',
    nationalId: '29204120108913',
    joinDate: '2024-03-01',
    salary: 24000,
    status: 'active',
  },
  {
    id: 'emp_5',
    providerId: 'prov_egypt_1',
    businessId: 'biz_dresses_1',
    branchId: 'br_dresses_korba',
    name: 'منة الله الشناوي',
    role: 'employee',
    email: 'menna.events@laylatelomr.eg',
    phone: '+20 106 789 0123',
    nationalId: '29509180102145',
    joinDate: '2024-03-15',
    salary: 16000,
    status: 'active',
  },
  {
    id: 'emp_6',
    providerId: 'prov_egypt_1',
    businessId: 'biz_cars_1',
    branchId: 'br_cars_cairo',
    name: 'كريم عبد الهادي',
    role: 'staff',
    email: 'karim.ops@laylatelomr.eg',
    phone: '+20 115 678 9012',
    nationalId: '29311220105578',
    joinDate: '2024-04-01',
    salary: 13000,
    status: 'active',
  },
];

const initialCustomers: Customer[] = [
  {
    id: 'cust_1',
    providerId: 'prov_egypt_1',
    name: 'يوسف شريف الدسوقي',
    phone: '+20 100 811 2233',
    email: 'youssef.desouky@example.com',
    nationalId: '29405100109821',
    city: 'القاهرة الجديدة',
    address: 'كمبوند هايد بارك، التجمع الخامس',
    totalBookings: 2,
    totalSpent: 145000,
    notes: 'حفل زفاف كبير بالقاعة الملكية مع بوفيه فاخر لـ 400 فرد وزفة مايباخ',
    weddingDate: '2026-10-18',
    groomName: 'يوسف الدسوقي',
    brideName: 'مريم القاضي',
    createdAt: '2026-08-10T10:00:00Z',
  },
  {
    id: 'cust_2',
    providerId: 'prov_egypt_1',
    name: 'أحمد بهاء الدين عبد الله',
    phone: '+20 112 822 4455',
    email: 'ahmed.bahaa@example.com',
    nationalId: '29208140103329',
    city: 'الشيخ زايد',
    address: 'كمبوند كرمة 4، الشيخ زايد',
    totalBookings: 1,
    totalSpent: 28000,
    notes: 'حجز سيارة رولز رويس فانتوم بيضاء مع تزيين الورد الطبيعي',
    weddingDate: '2026-10-25',
    groomName: 'أحمد بهاء الدين',
    brideName: 'سلمى فهمي',
    createdAt: '2026-08-20T11:30:00Z',
  },
  {
    id: 'cust_3',
    providerId: 'prov_egypt_1',
    name: 'كريم عبد العزيز الزيات',
    phone: '+20 128 933 6677',
    email: 'karim.zayat@example.com',
    nationalId: '29103250106511',
    city: 'مصر الجديدة',
    address: 'شارع الحجاز، مصر الجديدة، القاهرة',
    totalBookings: 2,
    totalSpent: 92000,
    notes: 'حجز قاعة البارون بفرع زايد + فستان زفاف ملكي من أتيليه الكوربة',
    weddingDate: '2026-11-10',
    groomName: 'كريم الزيات',
    brideName: 'نادين بركات',
    createdAt: '2026-09-01T09:15:00Z',
  },
  {
    id: 'cust_4',
    providerId: 'prov_egypt_1',
    name: 'مصطفى كمال البحيري',
    phone: '+20 106 144 8899',
    email: 'mostafa.beheiry@example.com',
    nationalId: '29506190104412',
    city: 'المعادي',
    address: 'دجلة المعادي، القاهرة',
    totalBookings: 1,
    totalSpent: 18500,
    notes: 'استئجار طقم مجوهرات الماس سويسري وتاج ملكي من بريق للإكسسوارات',
    weddingDate: '2026-11-20',
    groomName: 'مصطفى البحيري',
    brideName: 'ياسمين الشافعي',
    createdAt: '2026-09-12T14:20:00Z',
  },
];

const initialPrivateCustomers: PrivateCustomer[] = initialCustomers.map((c) => ({
  id: c.id,
  providerId: c.providerId,
  name: c.name,
  phone: c.phone,
  email: c.email,
  nationalId: c.nationalId,
  city: c.city,
  address: c.address,
  totalBookings: c.totalBookings,
  totalSpent: c.totalSpent,
  totalSpentMinor: Money.toPiastres(c.totalSpent),
  notes: c.notes,
  weddingDate: c.weddingDate,
  groomName: c.groomName,
  brideName: c.brideName,
  createdAt: c.createdAt,
}));


const initialWeddings: Wedding[] = [
  {
    id: 'wed_1',
    providerId: 'prov_egypt_1',
    customerId: 'cust_1',
    groomName: 'يوسف شريف الدسوقي',
    brideName: 'مريم عادل القاضي',
    weddingDate: '2026-10-18',
    weddingTime: '19:30',
    venueName: 'قصر البارون الكبرى - القاعة الملكية A',
    city: 'القاهرة الجديدة',
    guestCount: 400,
    budget: 350000,
    notes: 'زفة العروس الساعة 9:30 مساءً وتجهيز جناح العروس من الساعة 2 ظهراً',
    status: 'upcoming',
    createdAt: '2026-08-10T10:00:00Z',
  },
  {
    id: 'wed_2',
    providerId: 'prov_egypt_1',
    customerId: 'cust_2',
    groomName: 'أحمد بهاء الدين',
    brideName: 'سلمى محمود فهمي',
    weddingDate: '2026-10-25',
    weddingTime: '20:00',
    venueName: 'قصر البارون الكبرى - القاعة الكريستالية B',
    city: 'الشيخ زايد',
    guestCount: 250,
    budget: 180000,
    notes: 'استلام سيارة رولز رويس فانتوم من فندق ماريوت الزمالك الساعة 4:30 عصراً',
    status: 'upcoming',
    createdAt: '2026-08-20T11:30:00Z',
  },
  {
    id: 'wed_3',
    providerId: 'prov_egypt_1',
    customerId: 'cust_3',
    groomName: 'كريم الزيات',
    brideName: 'نادين بركات',
    weddingDate: '2026-11-10',
    weddingTime: '20:30',
    venueName: 'قصر البارون - فرع الشيخ زايد',
    city: 'الشيخ زايد',
    guestCount: 300,
    budget: 250000,
    status: 'upcoming',
    createdAt: '2026-09-01T09:15:00Z',
  },
];

const initialServices: Service[] = [
  // Hall services
  {
    id: 'srv_hall_royal',
    businessId: 'biz_hall_1',
    name: 'حجز القاعة الملكية الكبرى (ليلة كاملة)',
    category: 'قاعات رئيسية',
    durationMinutes: 480,
    price: 85000,
    description: 'شاملة أنظمة إضاءة وصوت متطورة، طاقم ضيافة متكامل، جناح العروس، وشاشات عرض سينمائية',
    isAvailable: true,
    businessType: 'wedding_hall',
  },
  {
    id: 'srv_hall_buffet_vip',
    businessId: 'biz_hall_1',
    name: 'باقة البوفيه الملكي الفاخر (300 فرد)',
    category: 'ضيافة وبوفيه',
    durationMinutes: 180,
    price: 60000,
    description: 'تشكيلة مأكولات شرقية وغربية، أطباق لحوم ودواجن وأسماك فاخرة، بوفيه حلويات ومشروبات راقية',
    isAvailable: true,
    businessType: 'wedding_hall',
  },
  {
    id: 'srv_hall_stage',
    businessId: 'biz_hall_1',
    name: 'تصميم وتنفيذ كوشة المسرح الماسية',
    category: 'ديكور ومسرح',
    durationMinutes: 240,
    price: 35000,
    description: 'كوشة مودرن بتنسيق زهور طبيعية وإضاءات مسرحية متحركة وممر كريستالي مضيء',
    isAvailable: true,
    businessType: 'wedding_hall',
  },
  // Dresses services
  {
    id: 'srv_dress_fitting_vip',
    businessId: 'biz_dresses_1',
    name: 'جلسة بروفة واستشارة تصميم خاصة (VIP)',
    category: 'استشارات وبروفات',
    durationMinutes: 90,
    price: 3000,
    description: 'جلسة مغلقة مع مصممة الأزياء الرئيسية لتجربة 4 تشكيلات مختلفة وتحديد التعديلات المطلوبة',
    isAvailable: true,
    businessType: 'dresses',
  },
  {
    id: 'srv_dress_alteration',
    businessId: 'biz_dresses_1',
    name: 'خدمة التعديل الدقيق والخياطة الملكية',
    category: 'تعديل وخياطة',
    durationMinutes: 120,
    price: 5000,
    description: 'تعديل المقاسات، الطول، والذيل بدقة مع كي بخاري فندقي وتعقيم شامل',
    isAvailable: true,
    businessType: 'dresses',
  },
  // Cars services
  {
    id: 'srv_car_maybach',
    businessId: 'biz_cars_1',
    name: 'زفة مرسيدس مايباخ S-Class مع سائق خاص (8 ساعات)',
    category: 'زفات فاخرة',
    durationMinutes: 480,
    price: 12000,
    description: 'تشمل تزيين فاخر بالزهور الطبيعية البيضاء، سائق محترف بالزي الرسمي، ومشروبات باردة',
    isAvailable: true,
    businessType: 'cars',
  },
  {
    id: 'srv_car_rolls',
    businessId: 'biz_cars_1',
    name: 'زفة رولز رويس فانتوم بيضاء ملكية (10 ساعات)',
    category: 'زفات فاخرة',
    durationMinutes: 600,
    price: 24000,
    description: 'السيارة الأكثر فخامة للأعراس الكبرى مع سقف النجوم ومشروبات خاصة وسائق خبير',
    isAvailable: true,
    businessType: 'cars',
  },
  // Accessories services
  {
    id: 'srv_acc_fitting',
    businessId: 'biz_acc_1',
    name: 'تنسيق طقم المجوهرات والتاج والطرحة',
    category: 'استشارة أطقم',
    durationMinutes: 60,
    price: 2000,
    description: 'مساعدة العروس في اختيار التاج والقلادة والأقراط المناسبة لقصة الفستان وتسريحة الشعر',
    isAvailable: true,
    businessType: 'accessories',
  },
];

const initialProducts: Product[] = [
  // Dresses products
  {
    id: 'prd_dress_1',
    businessId: 'biz_dresses_1',
    sku: 'DR-PARIS-01',
    name: 'فستان زفاف "الأميرة الملكية" - تطريز لؤلؤ وخرز يدوي',
    category: 'فساتين زفاف',
    costPrice: 25000,
    rentalPrice: 18000,
    salePrice: 48000,
    stockQuantity: 3,
    availableQuantity: 2,
    condition: 'new',
    status: 'available',
    businessType: 'dresses',
  },
  {
    id: 'prd_dress_2',
    businessId: 'biz_dresses_1',
    sku: 'DR-MILAN-02',
    name: 'فستان ساتان ملكي إيطالي بذيل طويل 3 أمتار',
    category: 'فساتين زفاف',
    costPrice: 30000,
    rentalPrice: 22000,
    salePrice: 55000,
    stockQuantity: 2,
    availableQuantity: 1,
    condition: 'excellent',
    status: 'available',
    businessType: 'dresses',
  },
  // Accessories products
  {
    id: 'prd_acc_tiara_1',
    businessId: 'biz_acc_1',
    sku: 'AC-TIARA-01',
    name: 'تاج الملكة فيكتوريا - زركون سويسري مطلي بلاتين',
    category: 'تيجان ملكية',
    costPrice: 6000,
    rentalPrice: 3500,
    salePrice: 12000,
    stockQuantity: 4,
    availableQuantity: 3,
    condition: 'new',
    status: 'available',
    businessType: 'accessories',
  },
  {
    id: 'prd_acc_set_1',
    businessId: 'biz_acc_1',
    sku: 'AC-SET-02',
    name: 'طقم زفاف لؤلؤي وألماس صناعي درجة أولى (عقد + أقراط + سوار)',
    category: 'أطقم مجوهرات',
    costPrice: 9000,
    rentalPrice: 6000,
    salePrice: 18000,
    stockQuantity: 5,
    availableQuantity: 4,
    condition: 'excellent',
    status: 'available',
    businessType: 'accessories',
  },
  {
    id: 'prd_acc_cuff_1',
    businessId: 'biz_acc_1',
    sku: 'AC-CUFF-03',
    name: 'أزرار أكمام للعريس مطلية ذهب مع حجر عقيق أسود',
    category: 'إكسسوارات العريس',
    costPrice: 1200,
    salePrice: 2800,
    stockQuantity: 12,
    availableQuantity: 10,
    condition: 'new',
    status: 'available',
    businessType: 'accessories',
  },
];

const initialBookings: Booking[] = [
  {
    id: 'bk_1001',
    bookingNumber: 'BK-2026-1001',
    providerId: 'prov_egypt_1',
    businessId: 'biz_hall_1',
    branchId: 'br_hall_tagamoa',
    customerId: 'cust_1',
    weddingId: 'wed_1',
    serviceIds: ['srv_hall_royal', 'srv_hall_buffet_vip', 'srv_hall_stage'],
    bookingDate: '2026-08-10',
    eventDate: '2026-10-18',
    startTime: '17:00',
    endTime: '03:00',
    totalAmount: 180000,
    depositAmount: 60000,
    paidAmount: 120000,
    source: 'PRIVATE',
    status: 'confirmed',
    paymentStatus: 'partial',
    notes: 'الدفعة النهائية مستحقة قبل أسبوع من موعد الحفل',
    hallDetails: {
      hallId: 'hall_baron_royal',
      hallName: 'القاعة الملكية الكبرى',
      packageId: 'pkg_diamond_royal',
      packageName: 'باقة الألماظ الملكية الشاملة (Diamond VIP)',
      guestCount: 300,
      menuId: 'menu_royal_buffet',
      menuName: 'بوفيه الملوك الملكي VIP (Open Buffet)',
      cakeId: 'cake_royal_pearl_5',
      cakeName: 'تورتة اللؤلؤ الملكية - 5 أدوار',
      decorationId: 'decor_mirror_lilies',
      decorationName: 'كوشة المرايا الملكية وزهور الليليوم الطبيعية',
      entertainmentIds: ['ent_star_zaffa', 'ent_dj_pro', 'ent_fire_show'],
      entertainmentNames: [
        'زفة النجوم الإسكندرانية والفرقة الاستعراضية',
        'عرض الدي جي وهندسة الصوت ومؤثرات المسرح',
        'عرض الفاير شو البارد وألعاب الأضواء والسباركيلز',
      ],
      songRequests: {
        entranceSong: 'طلة عروس - حسين الجسمي',
        firstDanceSong: 'من أول دقيقة - إليسا وسعد لمجرد',
        cakeSong: 'مبروك يا عرايسنا - رامي عياش',
        specialNotes: 'تأكيد انطلاق الفاير شو البارد فور بدء الرقصة الأولى وتقطيع التورتة',
        playlistItems: [
          'أغاني فيروز وقت استقبال الضيوف والكوكتيل',
          'زفة بلدي إسكندراني بالطبول والمزامير',
          'ميدلي أغاني تسعينات مصرية',
        ],
      },
      baseHallPrice: 85000,
      packagePrice: 165000,
      menuPerPersonPrice: 420,
      additionalServicesPrice: 15000,
      discountAmount: 0,
    },
    createdAt: '2026-08-10T10:30:00Z',
  },
  {
    id: 'bk_1002',
    bookingNumber: 'BK-2026-1002',
    providerId: 'prov_egypt_1',
    businessId: 'biz_cars_1',
    branchId: 'br_cars_cairo',
    customerId: 'cust_2',
    weddingId: 'wed_2',
    serviceIds: ['srv_car_rolls'],
    bookingDate: '2026-08-20',
    eventDate: '2026-10-25',
    startTime: '15:00',
    endTime: '01:00',
    totalAmount: 24000,
    depositAmount: 10000,
    paidAmount: 24000,
    status: 'confirmed',
    paymentStatus: 'paid',
    notes: 'تم سداد كامل المبلغ مع اعتماد خط سير الزفة من الزمالك للشيخ زايد',
    carDetails: {
      vehicleId: 'veh_maybach_s680',
      vehicleName: 'مرسيدس-مايباخ S-Class S680 فاخرة',
      vehiclePlate: 'ق هـ ر 1984',
      vehicleCategory: 'luxury_sedan',
      driverId: 'drv_mohamed_ragab',
      driverName: 'الكابتن محمد رجب',
      driverPhone: '+20 100 234 5678',
      withDriver: true,
      packageId: 'pkg_wedding_entrance',
      packageName: 'باقة زفة العروسين الملكية (Wedding Entrance)',
      pickupLocation: 'فندق ماريوت الزمالك - صالون التجميل',
      destinationLocation: 'فندق الفورسيزونز نايل بلازا - جاردن سيتي',
      pickupTime: '15:00',
      eventDate: '2026-10-25',
      startTime: '15:00',
      endTime: '01:00',
      durationHours: 10,
      preparationBufferMinutes: 60,
      postTripBufferMinutes: 45,
      preparationStartTime: '14:00',
      postTripEndTime: '01:45',
      stops: [
        { order: 1, location: 'صالون الكوافير - الزمالك', arrivalTime: '15:00' },
        { order: 2, location: 'قصر محمد علي بالمنيل (جلسة التصوير)', arrivalTime: '17:00' },
        { order: 3, location: 'مدخل قاعة الفورسيزونز جاردن سيتي', arrivalTime: '19:30' },
      ],
      bridePickupLocation: 'فندق ماريوت الزمالك',
      groomPickupLocation: 'نادي الجزيرة - الزمالك',
      venueArrivalLocation: 'فندق الفورسيزونز نايل بلازا',
      returnTrip: true,
      returnTripTime: '01:00',
      specialInstructions: 'تزيين السيارة بورد طبيعي هولندي أبيض مع شريط ساتان كلاسيكي',
      basePrice: 18000,
      extraHoursCount: 4,
      extraHourRate: 1000,
      extraHoursPrice: 4000,
      stopsPrice: 800,
      driverFee: 1200,
      addonsPrice: 0,
      discountAmount: 0,
    },
    createdAt: '2026-08-20T12:00:00Z',
  },
  {
    id: 'bk_1003',
    bookingNumber: 'BK-2026-1003',
    providerId: 'prov_egypt_1',
    businessId: 'biz_dresses_1',
    branchId: 'br_dresses_korba',
    customerId: 'cust_1',
    weddingId: 'wed_1',
    serviceIds: ['srv_dress_fitting_vip', 'srv_dress_alteration'],
    productIds: ['prd_dress_1'],
    bookingDate: '2026-08-25',
    eventDate: '2026-10-18',
    startTime: '14:00',
    endTime: '16:00',
    totalAmount: 26000,
    depositAmount: 10000,
    paidAmount: 26000,
    status: 'in_progress',
    paymentStatus: 'paid',
    notes: 'موعد البروفة النهائية محدد يوم 12 أكتوبر 2026',
    dressDetails: {
      dressId: 'dress_princess_jasmine',
      dressName: 'فستان الأميرة ياسمين',
      dressCode: 'DR-PRN-02',
      selectedSize: '38',
      isCustomFit: true,
      measurements: {
        bust: 88,
        waist: 66,
        hips: 96,
        length: 155,
      },
      rentalStartDate: '2026-10-16',
      rentalEndDate: '2026-10-20',
      fittingAppointmentDates: ['2026-10-05', '2026-10-12'],
      alterationCost: 1500,
      alterationsDetails: {
        types: ['waist', 'length'],
        description: 'تضييق الخصر 2 سم وتقصير الحاشية الأمامية',
        cost: 1500,
        dueDate: '2026-10-10',
      },
      selectedAccessories: [
        { id: 'acc_underskirt_6', name: 'جيبونة ملوكي 6 أدوار لتكبير التنورة', category: 'underskirt', price: 0 },
        { id: 'acc_veil_cathedral', name: 'طرحة زفاف كاتيدرال ملكية (3 أمتار)', category: 'veil', price: 2500 },
      ],
      depositAmount: 8000,
      depositRefundStatus: 'pending',
      returnStatus: 'pending_return',
      expectedReturnDate: '2026-10-20',
    },
    createdAt: '2026-08-25T14:15:00Z',
  },
  {
    id: 'bk_1004',
    bookingNumber: 'BK-2026-1004',
    providerId: 'prov_egypt_1',
    businessId: 'biz_acc_1',
    branchId: 'br_acc_mallofarabia',
    customerId: 'cust_4',
    productIds: ['prd_acc_tiara_1', 'prd_acc_set_1'],
    serviceIds: ['srv_acc_fitting'],
    bookingDate: '2026-09-12',
    eventDate: '2026-11-20',
    startTime: '16:00',
    endTime: '18:00',
    totalAmount: 11500,
    depositAmount: 4000,
    paidAmount: 4000,
    source: 'MARKETPLACE',
    status: 'SUBMITTED',
    paymentStatus: 'PARTIALLY_PAID',
    notes: 'تأمين استرجاع مسترد 3,000 ج.م عند إعادة الطقم والتاج بحالة سليمة',
    createdAt: '2026-09-12T15:00:00Z',
  },
  {
    id: 'bk_1005',
    bookingNumber: 'BK-2026-1005',
    providerId: 'prov_egypt_1',
    businessId: 'biz_suits_1',
    branchId: 'br_suits_mohandessin',
    customerId: 'cust_1',
    weddingId: 'wed_1',
    serviceIds: ['suit_black_tie_oscar'],
    productIds: ['suit_black_tie_oscar'],
    bookingDate: '2026-09-01',
    eventDate: '2026-10-24',
    startTime: '15:00',
    endTime: '17:00',
    totalAmount: 11000,
    depositAmount: 4000,
    paidAmount: 11000,
    status: 'confirmed',
    paymentStatus: 'paid',
    notes: 'حجز تاكسيدو ملكي شال فاخر مع طقم أزرار أكمام وبابيون حرير',
    suitDetails: {
      suitId: 'suit_black_tie_oscar',
      suitName: 'تاكسيدو الباشا الملكي شال لابيل (Royal Shawl Tuxedo)',
      suitCode: 'ST-ROYAL-01',
      selectedSize: '50',
      measurements: {
        height: 182,
        weight: 80,
        chest: 104,
        waist: 88,
        shoulder: 46,
        sleeveLength: 64,
        jacketLength: 76,
        trouserWaist: 86,
        trouserLength: 106,
        thigh: 60,
        neck: 41,
        notes: 'تقصير البنطلون 2 سم وتجسيم بسيط في خصر الجاكيت',
      },
      rentalStartDate: '2026-10-23',
      rentalEndDate: '2026-10-26',
      expectedReturnDate: '2026-10-26',
      fittingAppointmentDates: ['2026-10-18'],
      alterationCost: 600,
      alterationsDetails: {
        types: ['shortening', 'waist_adjustment'],
        description: 'تقصير بنطلون التاكسيدو بمقدار 2 سم وتضييق خصر الجاكيت',
        cost: 600,
        dueDate: '2026-10-22',
      },
      selectedAccessories: [
        { id: 'acc_suit_bowtie_silk', name: 'بابيون سهرة حرير طبيعي أسود إيطالي', category: 'bow_tie', price: 0 },
        { id: 'acc_suit_cufflinks_onyx', name: 'طقم أزرار أكمام بلاتين مرصع بالأونيكس الأسود', category: 'cufflinks', price: 0 },
        { id: 'acc_suit_shirt_wing', name: 'قميص تاكسيدو سهرة فاخر (Wing Collar)', category: 'shirt', price: 900 },
      ],
      depositAmount: 4000,
      depositRefundStatus: 'pending',
      returnStatus: 'returned',
    },
    createdAt: '2026-09-01T10:00:00Z',
  },
  {
    id: 'bk_1006',
    bookingNumber: 'BK-2026-1006',
    providerId: 'prov_egypt_1',
    businessId: 'biz_dj_1',
    branchId: 'br_dj_cairo',
    customerId: 'cust_1',
    weddingId: 'wed_1',
    serviceIds: ['pkg_wedding_gold'],
    productIds: ['eq_rcf_sub8006', 'eq_cold_spark'],
    bookingDate: '2026-09-05',
    eventDate: '2026-10-18',
    startTime: '19:00',
    endTime: '01:00',
    totalAmount: 24500,
    depositAmount: 10000,
    paidAmount: 10000,
    status: 'confirmed',
    paymentStatus: 'partial',
    notes: 'حجز دي جي الباقة الذهبية الملكية مع ماكينة سباركيلز وساب ووفر عملاق',
    djDetails: {
      djId: 'dj_omar',
      djName: 'عمر كابو (DJ Omar Capo)',
      isTeam: false,
      packageId: 'pkg_wedding_gold',
      packageName: 'باقة الزفاف الذهبية (Gold VIP Wedding)',
      eventDate: '2026-10-18',
      startTime: '19:00',
      endTime: '01:00',
      durationHours: 6,
      setupStartTime: '17:30',
      teardownEndTime: '02:00',
      venueName: 'قصر البارون الكبرى - القاعة الملكية',
      venueAddress: 'شارع التسعين الجنوبي، التجمع الخامس',
      isOutdoor: false,
      expectedGuests: 300,
      mcIncluded: true,
      mcName: 'أحمد نبيل (MC Ahmed Nabil)',
      selectedEquipmentIds: ['eq_rcf_sub8006', 'eq_cold_spark'],
      songRequests: {
        entranceSong: 'طلة عروس - حسين الجسمي',
        firstDanceSong: 'من أول دقيقة - إليسا وسعد لمجرد',
        cakeSong: 'مبروك يا عرايسنا - رامي عياش',
        brideEntranceSong: 'زفة ملكية - ماجد المهندس',
        groomEntranceSong: 'دقوا المزاهر - فريد الأطرش',
        requestedSongs: [
          'سطلانة - عبد الباسط حمودة',
          'وسع وسع - أحمد سعد',
          'حبيبي يا ليل - عمرو دياب',
          'الغزالة رايقة - كريم محمود عبد العزيز',
        ],
        doNotPlaySongs: [
          'أغاني مهرجانات غير لائقة',
          'أغاني أجنبية صاخبة في بداية الحفل',
        ],
        preferredGenres: ['arabic', 'egyptian', 'shaabi', 'pop', 'mixed'],
        notes: 'التركيز على رقصة السلو مع تشغيل السحابة الباردة والشرارات الفورية',
      },
      basePackagePrice: 22000,
      mcFee: 0,
      equipmentAddonsPrice: 2500,
      discountAmount: 0,
      notes: 'تنسيق موعد الدخول مع مهندس صوت القاعة قبل الحفل بساعتين',
    },
    createdAt: '2026-09-05T11:00:00Z',
  },
  {
    id: 'bk_1007',
    bookingNumber: 'BK-MU-2026-1007',
    providerId: 'prov_egypt_1',
    businessId: 'biz_makeup_1',
    branchId: 'br_makeup_tagamoa',
    customerId: 'cust_1',
    weddingId: 'wed_1',
    serviceIds: ['srv_bridal_royal_vip'],
    productIds: [],
    bookingDate: '2026-08-15',
    eventDate: '2026-10-18',
    startTime: '11:00',
    endTime: '15:00',
    totalAmount: 18000,
    depositAmount: 5000,
    paidAmount: 5000,
    status: 'confirmed',
    paymentStatus: 'partial',
    notes: 'تجهيز العروس مريم القاضي لجلسة تصوير زفاف القاعة الملكية',
    makeupDetails: {
      artistId: 'art_nour_elsharif',
      artistName: 'نور الهدى الشريف',
      assistantIds: ['art_sara_farid'],
      assistantNames: ['سارة فريد'],
      packageId: 'srv_bridal_royal_vip',
      packageName: 'باقة العروس الملكية VIP الكاملة',
      serviceCategory: 'bridal',
      locationType: 'studio',
      locationAddress: 'فرع التجمع الخامس',
      travelFee: 0,
      companionCount: 0,
      companionTotal: 0,
      trialSessionDate: '2026-10-05',
      trialSessionStatus: 'completed',
      readyByTime: '15:30',
      skinTypeNotes: 'بشرة مختلطة حساسة - تفضل درجات النيود المضيئة والرموش الطبيعية',
      selectedAddonIds: [],
      addonsPrice: 0,
      basePrice: 18000,
      discountAmount: 0,
      bufferMinutesBefore: 45,
      bufferMinutesAfter: 45,
      preparationStartTime: '10:15',
      postSessionEndTime: '15:45',
    },
    createdAt: '2026-08-15T12:00:00Z',
  },
  {
    id: 'bk_1008',
    bookingNumber: 'BK-BARB-2026-1008',
    providerId: 'prov_egypt_1',
    businessId: 'biz_barber_1',
    branchId: 'br_barber_tagamoa',
    customerId: 'cust_1',
    weddingId: 'wed_1',
    serviceIds: ['srv_barb_groom_vip'],
    productIds: [],
    bookingDate: '2026-08-15',
    eventDate: '2026-10-18',
    startTime: '16:00',
    endTime: '18:00',
    totalAmount: 3500,
    depositAmount: 1000,
    paidAmount: 1000,
    status: 'confirmed',
    paymentStatus: 'partial',
    notes: 'تجهيز العريس يوسف الدسوقي لباقة العريس الملكية VIP قبل الزفاف',
    barberDetails: {
      barberId: 'barb_tarek_royal',
      barberName: 'طارق رضوان (كبير مصممي إطلالات العرسان)',
      assistantBarberIds: ['barb_omar_assistant'],
      assistantBarberNames: ['عمر فؤاد (مساعد تجهيز وغسيل)'],
      serviceId: 'srv_barb_groom_vip',
      packageName: 'باقة العريس الملكية VIP المتكاملة يوم الزفاف',
      serviceCategory: 'groom_package',
      locationType: 'shop',
      locationAddress: 'فرع التجمع الخامس',
      travelFee: 0,
      companionCount: 0,
      companionTotal: 0,
      isWalkIn: false,
      chairNumber: 1,
      groomPreparationDate: '2026-10-18',
      readyByTime: '18:30',
      selectedAddonIds: [],
      addonsPrice: 0,
      basePrice: 3500,
      discountAmount: 0,
      bufferMinutesBefore: 15,
      bufferMinutesAfter: 15,
      preparationStartTime: '15:45',
      postSessionEndTime: '18:15',
    },
    createdAt: '2026-08-15T14:00:00Z',
  },
];

const initialInvoices: Invoice[] = [
  {
    id: 'inv_2001',
    invoiceNumber: 'INV-EG-2026-001',
    providerId: 'prov_egypt_1',
    businessId: 'biz_hall_1',
    branchId: 'br_hall_tagamoa',
    customerId: 'cust_1',
    bookingId: 'bk_1001',
    issueDate: '2026-08-10',
    dueDate: '2026-10-10',
    subtotal: 157894.74,
    taxRateApplied: 14,
    taxAmount: 22105.26,
    discountAmount: 0,
    totalAmount: 180000,
    paidAmount: 120000,
    status: 'partially_paid',
    currency: 'EGP',
    notes: 'فاتورة ضريبية رسمية لحجز القاعة الملكية وبوفيه 300 فرد وكوشة العروس',
    items: [
      { id: 'item_1', description: 'حجز القاعة الملكية الكبرى (ليلة كاملة)', type: 'service', quantity: 1, unitPrice: 85000, total: 85000 },
      { id: 'item_2', description: 'باقة البوفيه الملكي الفاخر (300 فرد)', type: 'service', quantity: 1, unitPrice: 60000, total: 60000 },
      { id: 'item_3', description: 'تصميم وتنفيذ كوشة المسرح الماسية', type: 'service', quantity: 1, unitPrice: 35000, total: 35000 },
    ],
    createdAt: '2026-08-10T11:00:00Z',
  },
  {
    id: 'inv_2002',
    invoiceNumber: 'INV-EG-2026-002',
    providerId: 'prov_egypt_1',
    businessId: 'biz_cars_1',
    branchId: 'br_cars_cairo',
    customerId: 'cust_2',
    bookingId: 'bk_1002',
    issueDate: '2026-08-20',
    dueDate: '2026-08-20',
    subtotal: 21052.63,
    taxRateApplied: 14,
    taxAmount: 2947.37,
    discountAmount: 0,
    totalAmount: 24000,
    paidAmount: 24000,
    status: 'paid',
    currency: 'EGP',
    notes: 'فاتورة ضريبية مسددة بالكامل - حجز زفة رولز رويس فانتوم',
    items: [
      { id: 'item_c1', description: 'زفة رولز رويس فانتوم بيضاء ملكية (10 ساعات)', type: 'service', quantity: 1, unitPrice: 24000, total: 24000 },
    ],
    createdAt: '2026-08-20T12:30:00Z',
  },
  {
    id: 'inv_2003',
    invoiceNumber: 'INV-EG-2026-003',
    providerId: 'prov_egypt_1',
    businessId: 'biz_dresses_1',
    branchId: 'br_dresses_korba',
    customerId: 'cust_1',
    bookingId: 'bk_1003',
    issueDate: '2026-08-25',
    dueDate: '2026-09-01',
    subtotal: 22807.02,
    taxRateApplied: 14,
    taxAmount: 3192.98,
    discountAmount: 0,
    totalAmount: 26000,
    paidAmount: 26000,
    status: 'paid',
    currency: 'EGP',
    notes: 'إيجار فستان زفاف ملكي مع بروفة وتعديل مقاسات VIP',
    items: [
      { id: 'item_d1', description: 'فستان زفاف الأميرة الملكية (تطريز لؤلؤ يدوي)', type: 'product', quantity: 1, unitPrice: 18000, total: 18000 },
      { id: 'item_d2', description: 'جلسة بروفة واستشارة خاصة VIP', type: 'service', quantity: 1, unitPrice: 3000, total: 3000 },
      { id: 'item_d3', description: 'التعديل الدقيق والخياطة والكي الفندقي', type: 'service', quantity: 1, unitPrice: 5000, total: 5000 },
    ],
    createdAt: '2026-08-25T14:30:00Z',
  },
  {
    id: 'inv_2006',
    invoiceNumber: 'INV-EG-2026-006',
    providerId: 'prov_egypt_1',
    businessId: 'biz_dj_1',
    branchId: 'br_dj_cairo',
    customerId: 'cust_1',
    bookingId: 'bk_1006',
    issueDate: '2026-09-05',
    dueDate: '2026-10-18',
    subtotal: 21491.23,
    taxRateApplied: 14,
    taxAmount: 3008.77,
    discountAmount: 0,
    totalAmount: 24500,
    paidAmount: 10000,
    status: 'partially_paid',
    currency: 'EGP',
    notes: 'فاتورة ضريبية رسمية لحجز باقة الدي جي الملكية والمؤثرات الصوتية',
    items: [
      { id: 'item_dj1', description: 'باقة الزفاف الذهبية (Gold VIP Wedding) - دي جي + مهندس صوت + MC', type: 'service', quantity: 1, unitPrice: 22000, total: 22000 },
      { id: 'item_dj2', description: 'إضافة ساب ووفر عملاق RCF ومؤثرات سباركيلز باردة', type: 'product', quantity: 1, unitPrice: 2500, total: 2500 },
    ],
    createdAt: '2026-09-05T11:30:00Z',
  },
  {
    id: 'inv_2007',
    invoiceNumber: 'INV-EG-2026-007',
    providerId: 'prov_egypt_1',
    businessId: 'biz_makeup_1',
    branchId: 'br_makeup_tagamoa',
    customerId: 'cust_1',
    bookingId: 'bk_1007',
    issueDate: '2026-08-15',
    dueDate: '2026-10-18',
    subtotal: 15789.47,
    taxRateApplied: 14,
    taxAmount: 2210.53,
    discountAmount: 0,
    totalAmount: 18000,
    paidAmount: 5000,
    status: 'partially_paid',
    currency: 'EGP',
    notes: 'فاتورة ضريبية رسمية لحجز باقة العروس الملكية VIP',
    items: [
      { id: 'item_mu1', description: 'باقة العروس الملكية VIP الكاملة - الخبيرة نور الهدى الشريف', type: 'service', quantity: 1, unitPrice: 18000, total: 18000 },
    ],
    createdAt: '2026-08-15T12:30:00Z',
  },
  {
    id: 'inv_2008',
    invoiceNumber: 'INV-EG-2026-008',
    providerId: 'prov_egypt_1',
    businessId: 'biz_barber_1',
    branchId: 'br_barber_tagamoa',
    customerId: 'cust_1',
    bookingId: 'bk_1008',
    issueDate: '2026-08-15',
    dueDate: '2026-10-18',
    subtotal: 3070.18,
    taxRateApplied: 14,
    taxAmount: 429.82,
    discountAmount: 0,
    totalAmount: 3500,
    paidAmount: 1000,
    status: 'partially_paid',
    currency: 'EGP',
    notes: 'فاتورة ضريبية رسمية لحجز باقة العريس الملكية VIP لصالون الحلاقة',
    items: [
      { id: 'item_barb_1', description: 'باقة العريس الملكية VIP المتكاملة يوم الزفاف', type: 'service', quantity: 1, unitPrice: 3500, total: 3500 },
    ],
    createdAt: '2026-08-15T14:30:00Z',
  },
];

const initialPayments: Payment[] = [
  {
    id: 'pay_3001',
    paymentNumber: 'REC-EG-2026-001',
    providerId: 'prov_egypt_1',
    businessId: 'biz_hall_1',
    branchId: 'br_hall_tagamoa',
    invoiceId: 'inv_2001',
    bookingId: 'bk_1001',
    customerId: 'cust_1',
    amount: 60000,
    currency: 'EGP',
    paymentMethod: 'bank_transfer',
    paymentProviderName: 'البنك التجاري الدولي CIB',
    transactionRef: 'TRX-CIB-98124',
    paymentDate: '2026-08-10',
    recordedByEmployeeId: 'usr_accountant_1',
    notes: 'عربون تأكيد حجز القاعة الملكية عبر تحويل بنكي',
    status: 'successful',
  },
  {
    id: 'pay_3002',
    paymentNumber: 'REC-EG-2026-002',
    providerId: 'prov_egypt_1',
    businessId: 'biz_hall_1',
    branchId: 'br_hall_tagamoa',
    invoiceId: 'inv_2001',
    bookingId: 'bk_1001',
    customerId: 'cust_1',
    amount: 60000,
    currency: 'EGP',
    paymentMethod: 'electronic_wallet',
    paymentProviderName: 'إنستاباي InstaPay',
    transactionRef: 'INSTA-EG-449182',
    paymentDate: '2026-09-15',
    recordedByEmployeeId: 'usr_accountant_1',
    notes: 'الدفعة الثانية لحجز القاعة والبوفيه عبر إنستاباي',
    status: 'successful',
  },
  {
    id: 'pay_3003',
    paymentNumber: 'REC-EG-2026-003',
    providerId: 'prov_egypt_1',
    businessId: 'biz_cars_1',
    branchId: 'br_cars_cairo',
    invoiceId: 'inv_2002',
    bookingId: 'bk_1002',
    customerId: 'cust_2',
    amount: 24000,
    currency: 'EGP',
    paymentMethod: 'card',
    paymentProviderName: 'بطاقة فيزا البنك الأهلي المصري',
    transactionRef: 'VISA-NBE-77120',
    paymentDate: '2026-08-20',
    recordedByEmployeeId: 'usr_owner_1',
    notes: 'سداد كامل قيمة سيارة الزفاف رولز رويس',
    status: 'successful',
  },
  {
    id: 'pay_3004',
    paymentNumber: 'REC-EG-2026-004',
    providerId: 'prov_egypt_1',
    businessId: 'biz_dresses_1',
    branchId: 'br_dresses_korba',
    invoiceId: 'inv_2003',
    bookingId: 'bk_1003',
    customerId: 'cust_1',
    amount: 26000,
    currency: 'EGP',
    paymentMethod: 'electronic_wallet',
    paymentProviderName: 'فودافون كاش Vodafone Cash',
    transactionRef: 'VF-CASH-881290',
    paymentDate: '2026-08-25',
    recordedByEmployeeId: 'usr_manager_1',
    notes: 'سداد كامل قيمة فستان العروس وجلسة البروفات',
    status: 'successful',
  },
  {
    id: 'pay_3006',
    paymentNumber: 'REC-EG-2026-006',
    providerId: 'prov_egypt_1',
    businessId: 'biz_dj_1',
    branchId: 'br_dj_cairo',
    invoiceId: 'inv_2006',
    bookingId: 'bk_1006',
    customerId: 'cust_1',
    amount: 10000,
    currency: 'EGP',
    paymentMethod: 'electronic_wallet',
    paymentProviderName: 'إنستاباي InstaPay',
    transactionRef: 'INSTA-DJ-449102',
    paymentDate: '2026-09-05',
    recordedByEmployeeId: 'usr_owner_1',
    notes: 'عربون تأكيد حجز دي جي الزفاف الملكي عبر إنستاباي',
    status: 'successful',
  },
  {
    id: 'pay_3007',
    paymentNumber: 'REC-EG-2026-007',
    providerId: 'prov_egypt_1',
    businessId: 'biz_makeup_1',
    branchId: 'br_makeup_tagamoa',
    invoiceId: 'inv_2007',
    bookingId: 'bk_1007',
    customerId: 'cust_1',
    amount: 5000,
    currency: 'EGP',
    paymentMethod: 'electronic_wallet',
    paymentProviderName: 'إنستاباي InstaPay',
    transactionRef: 'INSTA-MU-889104',
    paymentDate: '2026-08-15',
    recordedByEmployeeId: 'usr_owner_1',
    notes: 'عربون تأكيد حجز باقة ميكب العروس الملكية عبر إنستاباي',
    status: 'successful',
  },
  {
    id: 'pay_3008',
    paymentNumber: 'REC-EG-2026-008',
    providerId: 'prov_egypt_1',
    businessId: 'biz_barber_1',
    branchId: 'br_barber_tagamoa',
    invoiceId: 'inv_2008',
    bookingId: 'bk_1008',
    customerId: 'cust_1',
    amount: 1000,
    currency: 'EGP',
    paymentMethod: 'electronic_wallet',
    paymentProviderName: 'إنستاباي InstaPay',
    transactionRef: 'INSTA-BR-771920',
    paymentDate: '2026-08-15',
    recordedByEmployeeId: 'usr_owner_1',
    notes: 'عربون تأكيد حجز باقة العريس الملكية عبر إنستاباي',
    status: 'successful',
  },
];

const initialConversations: Conversation[] = [
  {
    id: 'conv_1',
    customerId: 'cust_1',
    customerName: 'يوسف شريف الدسوقي (العريس)',
    businessId: 'biz_hall_1',
    lastMessage: 'أهلاً بحضرتك م. أحمد، تم اعتماد قائمة العشاء وزفة القاعة الملكية',
    lastMessageTime: '10:45 ص',
    unreadCount: 0,
  },
  {
    id: 'conv_2',
    customerId: 'cust_2',
    customerName: 'أحمد بهاء الدين (العريس)',
    businessId: 'biz_cars_1',
    lastMessage: 'هل يمكن تقديم موعد وصول الرولز رويس نصف ساعة لنقل العروس أولاً؟',
    lastMessageTime: 'أمس',
    unreadCount: 1,
  },
  {
    id: 'conv_3',
    customerId: 'cust_4',
    customerName: 'مصطفى كمال البحيري',
    businessId: 'biz_acc_1',
    lastMessage: 'مساء الخير، هل التاج وطقم الألماظ جاهزين للاستلام قبل الفرح بيومين؟',
    lastMessageTime: 'منذ يومين',
    unreadCount: 0,
  },
];

const initialMessages: Message[] = [
  {
    id: 'msg_1',
    providerId: 'prov_egypt_1',
    businessId: 'biz_hall_1',
    conversationId: 'conv_1',
    senderType: 'provider',
    senderId: 'usr_owner_1',
    senderName: 'م. أحمد الشريف',
    recipientId: 'cust_1',
    recipientName: 'يوسف الدسوقي',
    content: 'أهلاً بحضرتك يا فندم، نود تذكيركم بمراجعة قائمة أصناف البوفيه الملكي واعتماد التوقيت النهائي للزفة.',
    timestamp: '2026-10-01T09:15:00Z',
    isRead: true,
  },
  {
    id: 'msg_2',
    providerId: 'prov_egypt_1',
    businessId: 'biz_hall_1',
    conversationId: 'conv_1',
    senderType: 'customer',
    senderId: 'cust_1',
    senderName: 'يوسف شريف الدسوقي',
    recipientId: 'usr_owner_1',
    recipientName: 'م. أحمد الشريف',
    content: 'أهلاً بحضرتك م. أحمد، تم اعتماد قائمة العشاء وزفة القاعة الملكية',
    timestamp: '2026-10-01T10:45:00Z',
    isRead: true,
  },
  {
    id: 'msg_3',
    providerId: 'prov_egypt_1',
    businessId: 'biz_cars_1',
    conversationId: 'conv_2',
    senderType: 'customer',
    senderId: 'cust_2',
    senderName: 'أحمد بهاء الدين',
    recipientId: 'usr_owner_1',
    recipientName: 'م. أحمد الشريف',
    content: 'هل يمكن تقديم موعد وصول الرولز رويس نصف ساعة لنقل العروس أولاً؟',
    timestamp: '2026-10-01T17:30:00Z',
    isRead: false,
  },
];

const initialNotifications: Notification[] = [
  {
    id: 'notif_1',
    providerId: 'prov_egypt_1',
    businessId: 'biz_hall_1',
    title: 'حفل زفاف قادم خلال 16 يوماً',
    message: 'زفاف يوسف الدسوقي ومريم القاضي في قصر البارون الكبرى بالتجمع الخامس بتاريخ 18 أكتوبر 2026',
    type: 'wedding',
    isRead: false,
    timestamp: 'منذ ساعتين',
    linkTarget: 'bookings',
  },
  {
    id: 'notif_2',
    providerId: 'prov_egypt_1',
    businessId: 'biz_cars_1',
    title: 'طلب تعديل موعد سيارة الزفاف',
    message: 'العريس أحمد بهاء استفسر عن تقديم موعد وصول الرولز رويس الفانتوم',
    type: 'booking',
    isRead: false,
    timestamp: 'منذ 4 ساعات',
    linkTarget: 'messages',
  },
  {
    id: 'notif_3',
    providerId: 'prov_egypt_1',
    businessId: 'biz_hall_1',
    title: 'سداد دفعة جديدة بقيمة 60,000 ج.م',
    message: 'تم تسجيل دفعة عبر إنستاباي InstaPay للفاتورة INV-EG-2026-001 بنجاح',
    type: 'payment',
    isRead: true,
    timestamp: 'أمس',
    linkTarget: 'payments',
  },
  {
    id: 'notif_4',
    providerId: 'prov_egypt_1',
    businessId: 'biz_acc_1',
    title: 'حجز طقم وإكسسوارات زفاف جديد',
    message: 'حجز جديد رقم BK-2026-1004 للعميل مصطفى البحيري',
    type: 'booking',
    isRead: true,
    timestamp: 'منذ 3 أيام',
    linkTarget: 'bookings',
  },
];

class StorageService {
  private memoryStore: Record<string, string> = {};

  private get<T>(key: string, fallback: T): T {
    try {
      if (typeof localStorage !== 'undefined') {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : fallback;
      }
      const memData = this.memoryStore[key];
      return memData ? JSON.parse(memData) : fallback;
    } catch {
      return fallback;
    }
  }

  private set<T>(key: string, value: T): void {
    try {
      const serialized = JSON.stringify(value);
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, serialized);
      }
      this.memoryStore[key] = serialized;
    } catch (e) {
      console.error(`Error saving to localStorage [${key}]:`, e);
    }
  }

  public init() {
    // If the storage still has the old Saudi provider or keys, reset to the new Egypt configuration
    const existing = this.get<Provider[]>(STORAGE_KEYS.PROVIDERS, []);
    if (!existing.length || existing[0]?.country !== 'EG') {
      this.resetToDefaults();
    }
  }

  public resetToDefaults() {
    this.set(STORAGE_KEYS.PROVIDERS, [initialProvider]);
    this.set(STORAGE_KEYS.USERS, initialUsers);
    this.set(STORAGE_KEYS.BUSINESSES, initialBusinesses);
    this.set(STORAGE_KEYS.BRANCHES, initialBranches);
    this.set(STORAGE_KEYS.EMPLOYEES, initialEmployees);
    this.set(STORAGE_KEYS.CUSTOMERS, initialCustomers);
    this.set(STORAGE_KEYS.PRIVATE_CUSTOMERS, initialPrivateCustomers);
    this.set(STORAGE_KEYS.WEDDINGS, initialWeddings);
    this.set(STORAGE_KEYS.SERVICES, initialServices);
    this.set(STORAGE_KEYS.PRODUCTS, initialProducts);
    this.set(STORAGE_KEYS.BOOKINGS, initialBookings);
    this.set(STORAGE_KEYS.INVOICES, initialInvoices);
    this.set(STORAGE_KEYS.PAYMENTS, initialPayments);
    this.set(STORAGE_KEYS.CONVERSATIONS, initialConversations);
    this.set(STORAGE_KEYS.MESSAGES, initialMessages);
    this.set(STORAGE_KEYS.NOTIFICATIONS, initialNotifications);
    this.set(STORAGE_KEYS.CURRENT_USER_ID, initialUsers[0].id);
    this.set(STORAGE_KEYS.CURRENT_BUSINESS_ID, initialBusinesses[0].id);
    this.set(STORAGE_KEYS.CURRENT_BRANCH_ID, 'all');
  }

  // Session state
  public getCurrentUserId(): string {
    return this.get(STORAGE_KEYS.CURRENT_USER_ID, initialUsers[0].id);
  }
  public setCurrentUserId(id: string): void {
    this.set(STORAGE_KEYS.CURRENT_USER_ID, id);
  }

  public getCurrentBusinessId(): string {
    return this.get(STORAGE_KEYS.CURRENT_BUSINESS_ID, initialBusinesses[0].id);
  }
  public setCurrentBusinessId(id: string): void {
    this.set(STORAGE_KEYS.CURRENT_BUSINESS_ID, id);
  }

  public getCurrentBranchId(): string {
    return this.get(STORAGE_KEYS.CURRENT_BRANCH_ID, 'all');
  }
  public setCurrentBranchId(id: string): void {
    this.set(STORAGE_KEYS.CURRENT_BRANCH_ID, id);
  }

  // Providers
  public getProviders(): Provider[] {
    return this.get(STORAGE_KEYS.PROVIDERS, [initialProvider]);
  }
  public getProviderById(id: string): Provider | undefined {
    return this.getProviders().find((p) => p.id === id);
  }
  public updateProvider(provider: Provider): void {
    const list = this.getProviders().map((p) => (p.id === provider.id ? provider : p));
    this.set(STORAGE_KEYS.PROVIDERS, list);
  }

  // Users
  public getUsers(): User[] {
    return this.get(STORAGE_KEYS.USERS, initialUsers);
  }
  public getUserById(id: string): User | undefined {
    return this.getUsers().find((u) => u.id === id);
  }
  public saveUser(user: User): void {
    const users = this.getUsers();
    const idx = users.findIndex((u) => u.id === user.id);
    if (idx >= 0) users[idx] = user;
    else users.push(user);
    this.set(STORAGE_KEYS.USERS, users);
  }

  // Businesses
  public getBusinesses(providerId?: string): Business[] {
    const all = this.get(STORAGE_KEYS.BUSINESSES, initialBusinesses);
    return providerId ? all.filter((b) => b.providerId === providerId) : all;
  }
  public getBusinessById(id: string): Business | undefined {
    return this.getBusinesses().find((b) => b.id === id);
  }
  public saveBusiness(business: Business): void {
    const list = this.getBusinesses();
    const idx = list.findIndex((b) => b.id === business.id);
    if (idx >= 0) list[idx] = business;
    else list.push(business);
    this.set(STORAGE_KEYS.BUSINESSES, list);
  }

  // Branches
  public getBranches(businessId?: string): Branch[] {
    const all = this.get(STORAGE_KEYS.BRANCHES, initialBranches);
    return businessId ? all.filter((b) => b.businessId === businessId) : all;
  }
  public getBranchById(id: string): Branch | undefined {
    return this.getBranches().find((b) => b.id === id);
  }
  public saveBranch(branch: Branch): void {
    const list = this.get(STORAGE_KEYS.BRANCHES, initialBranches);
    const idx = list.findIndex((b) => b.id === branch.id);
    if (idx >= 0) list[idx] = branch;
    else list.push(branch);
    this.set(STORAGE_KEYS.BRANCHES, list);

    const biz = this.getBusinessById(branch.businessId);
    if (biz) {
      biz.branchesCount = list.filter((b) => b.businessId === branch.businessId).length;
      this.saveBusiness(biz);
    }
  }

  // Employees
  public getEmployees(businessId?: string, branchId?: string): Employee[] {
    let list = this.get(STORAGE_KEYS.EMPLOYEES, initialEmployees);
    if (businessId) list = list.filter((e) => e.businessId === businessId);
    if (branchId && branchId !== 'all') list = list.filter((e) => e.branchId === branchId);
    return list;
  }
  public getEmployeeById(id: string): Employee | undefined {
    return this.getEmployees().find((e) => e.id === id);
  }
  public saveEmployee(emp: Employee): void {
    const list = this.get(STORAGE_KEYS.EMPLOYEES, initialEmployees);
    const idx = list.findIndex((e) => e.id === emp.id);
    if (idx >= 0) list[idx] = emp;
    else list.push(emp);
    this.set(STORAGE_KEYS.EMPLOYEES, list);
  }

  // Customers
  public getCustomers(providerId?: string): Customer[] {
    const list = this.get(STORAGE_KEYS.CUSTOMERS, initialCustomers);
    return providerId ? list.filter((c) => c.providerId === providerId) : list;
  }
  public getCustomerById(id: string): Customer | undefined {
    return this.getCustomers().find((c) => c.id === id);
  }
  public saveCustomer(customer: Customer): void {
    const list = this.getCustomers();
    const idx = list.findIndex((c) => c.id === customer.id);
    if (idx >= 0) list[idx] = customer;
    else list.unshift(customer);
    this.set(STORAGE_KEYS.CUSTOMERS, list);
  }

  // Private Customers (Provider-Scoped ERP)
  public getPrivateCustomers(providerId?: string): PrivateCustomer[] {
    const list = this.get(STORAGE_KEYS.PRIVATE_CUSTOMERS, initialPrivateCustomers);
    return providerId ? list.filter((c) => c.providerId === providerId) : list;
  }
  public getPrivateCustomerById(id: string): PrivateCustomer | undefined {
    return this.getPrivateCustomers().find((c) => c.id === id);
  }
  public savePrivateCustomer(customer: PrivateCustomer): void {
    const list = this.getPrivateCustomers();
    const idx = list.findIndex((c) => c.id === customer.id);
    if (idx >= 0) list[idx] = customer;
    else list.unshift(customer);
    this.set(STORAGE_KEYS.PRIVATE_CUSTOMERS, list);
  }
  public deletePrivateCustomer(id: string): void {
    const list = this.getPrivateCustomers().filter((c) => c.id !== id);
    this.set(STORAGE_KEYS.PRIVATE_CUSTOMERS, list);
  }

  // Weddings
  public getWeddings(customerId?: string): Wedding[] {
    const list = this.get(STORAGE_KEYS.WEDDINGS, initialWeddings);
    return customerId ? list.filter((w) => w.customerId === customerId) : list;
  }
  public getWeddingById(id: string): Wedding | undefined {
    return this.getWeddings().find((w) => w.id === id);
  }
  public saveWedding(wedding: Wedding): void {
    const list = this.getWeddings();
    const idx = list.findIndex((w) => w.id === wedding.id);
    if (idx >= 0) list[idx] = wedding;
    else list.unshift(wedding);
    this.set(STORAGE_KEYS.WEDDINGS, list);
  }

  // Services
  public getServices(businessId?: string): Service[] {
    const list = this.get(STORAGE_KEYS.SERVICES, initialServices);
    return businessId ? list.filter((s) => s.businessId === businessId) : list;
  }
  public saveService(service: Service): void {
    const list = this.get(STORAGE_KEYS.SERVICES, initialServices);
    const idx = list.findIndex((s) => s.id === service.id);
    if (idx >= 0) list[idx] = service;
    else list.push(service);
    this.set(STORAGE_KEYS.SERVICES, list);
  }

  // Products
  public getProducts(businessId?: string): Product[] {
    const list = this.get(STORAGE_KEYS.PRODUCTS, initialProducts);
    return businessId ? list.filter((p) => p.businessId === businessId) : list;
  }
  public saveProduct(product: Product): void {
    const list = this.get(STORAGE_KEYS.PRODUCTS, initialProducts);
    const idx = list.findIndex((p) => p.id === product.id);
    if (idx >= 0) list[idx] = product;
    else list.push(product);
    this.set(STORAGE_KEYS.PRODUCTS, list);
  }

  // Bookings
  public getBookings(businessId?: string, branchId?: string): Booking[] {
    let list = this.get(STORAGE_KEYS.BOOKINGS, initialBookings);
    const bk1 = list.find((b: Booking) => b.id === 'bk_1001');
    if (bk1 && !bk1.hallDetails) {
      const initBk1 = initialBookings.find((b) => b.id === 'bk_1001');
      if (initBk1?.hallDetails) {
        bk1.hallDetails = initBk1.hallDetails;
        this.set(STORAGE_KEYS.BOOKINGS, list);
      }
    }
    const bk3 = list.find((b: Booking) => b.id === 'bk_1003');
    if (bk3 && !bk3.dressDetails) {
      const initBk3 = initialBookings.find((b) => b.id === 'bk_1003');
      if (initBk3?.dressDetails) {
        bk3.dressDetails = initBk3.dressDetails;
        this.set(STORAGE_KEYS.BOOKINGS, list);
      }
    }
    const bk5 = list.find((b: Booking) => b.id === 'bk_1005');
    if (bk5 && !bk5.suitDetails) {
      const initBk5 = initialBookings.find((b) => b.id === 'bk_1005');
      if (initBk5?.suitDetails) {
        bk5.suitDetails = initBk5.suitDetails;
        this.set(STORAGE_KEYS.BOOKINGS, list);
      }
    }
    if (businessId) list = list.filter((b) => b.businessId === businessId);
    if (branchId && branchId !== 'all') list = list.filter((b) => b.branchId === branchId);
    return list;
  }
  public getBookingById(id: string): Booking | undefined {
    return this.get(STORAGE_KEYS.BOOKINGS, initialBookings).find((b: Booking) => b.id === id);
  }
  public saveBooking(booking: Booking): void {
    const list = this.get<Booking[]>(STORAGE_KEYS.BOOKINGS, initialBookings);

    // Storage-level Double-Booking Rejection for Wedding Halls
    if (booking.hallDetails?.hallId && booking.status !== 'cancelled') {
      const conflict = list.find(
        (b: Booking) =>
          b.id !== booking.id &&
          b.status !== 'cancelled' &&
          b.eventDate === booking.eventDate &&
          b.hallDetails?.hallId === booking.hallDetails?.hallId
      );
      if (conflict) {
        throw new Error(
          `[DoubleBookingError] القاعة محجوزة بالفعل في تاريخ (${booking.eventDate}) لحساب العقد (${conflict.bookingNumber}). تم رفض الحجز المزدوج بمستوى التخزين المركزي.`
        );
      }
    }

    // Storage-level Conflicting Rental Period Rejection for Wedding Dresses
    if (booking.dressDetails?.dressId && booking.status !== 'cancelled') {
      const bStart = booking.dressDetails.rentalStartDate || booking.eventDate;
      const bEnd = booking.dressDetails.rentalEndDate || booking.eventDate;
      const conflict = list.find((b: Booking) => {
        if (
          b.id === booking.id ||
          b.status === 'cancelled' ||
          !b.dressDetails ||
          b.dressDetails.dressId !== booking.dressDetails?.dressId
        ) {
          return false;
        }
        // If completed and returned in good order, effective occupied period ends on actualReturnDate
        const isReturnedAndClean =
          b.status === 'completed' &&
          (b.dressDetails.returnStatus === 'returned' || b.dressDetails.returnStatus === 'ready_again');
        const existStart = b.dressDetails.rentalStartDate || b.eventDate;
        const existEnd = isReturnedAndClean
          ? (b.dressDetails.actualReturnDate || b.dressDetails.rentalEndDate || b.eventDate)
          : (b.dressDetails.rentalEndDate || b.eventDate);
        return bStart <= existEnd && existStart <= bEnd;
      });
      if (conflict) {
        throw new Error(
          `[DressRentalConflictError] فستان الزفاف (${booking.dressDetails.dressName || booking.dressDetails.dressCode}) محجوز ومؤجر بالفعل خلال الفترة من (${conflict.dressDetails?.rentalStartDate || conflict.eventDate}) إلى (${conflict.dressDetails?.rentalEndDate || conflict.eventDate}) بموجب العقد رقم (${conflict.bookingNumber}). تم رفض التضارب بمستوى التخزين المركزي.`
        );
      }
    }

    // Storage-level Conflicting Rental Period Rejection for Groom Suits
    if (booking.suitDetails?.suitId && booking.status !== 'cancelled') {
      try {
        const suitsRaw = typeof localStorage !== 'undefined' ? localStorage.getItem('ydp_suits') : null;
        const suitsList: any[] = suitsRaw ? JSON.parse(suitsRaw) : initialSuits;
        const st = suitsList.find((s) => s.id === booking.suitDetails?.suitId);
        if (st) {
          if (st.status === 'damaged') {
            throw new Error(
              `[SuitRentalConflictError] لا يمكن حجز البدلة (${st.name || st.code}) لأن حالتها الحالية تالفة وبانتظار الفحص والصيانة.`
            );
          }
          if (st.status === 'maintenance') {
            throw new Error(
              `[SuitRentalConflictError] لا يمكن حجز البدلة (${st.name || st.code}) لأنها قيد الصيانة والترميم.`
            );
          }
          if (st.status === 'cleaning') {
            throw new Error(
              `[SuitRentalConflictError] لا يمكن حجز البدلة (${st.name || st.code}) لأنها في التنظيف الجاف والتعقيم وغير جاهزة للحجز.`
            );
          }
          if (st.status === 'inactive') {
            throw new Error(
              `[SuitRentalConflictError] لا يمكن حجز البدلة (${st.name || st.code}) لأنها مؤرشفة وغير نشطة.`
            );
          }
        }
      } catch (err: any) {
        if (err.message && err.message.includes('[SuitRentalConflictError]')) {
          throw err;
        }
      }

      const bStart = booking.suitDetails.rentalStartDate || booking.eventDate;
      const bEnd = booking.suitDetails.rentalEndDate || booking.eventDate;
      const conflict = list.find((b: Booking) => {
        if (
          b.id === booking.id ||
          b.status === 'cancelled' ||
          !b.suitDetails ||
          b.suitDetails.suitId !== booking.suitDetails?.suitId
        ) {
          return false;
        }
        // If completed but still damaged/cleaning/repair, it blocks availability
        if (
          b.status === 'completed' &&
          b.suitDetails.returnStatus !== 'returned' &&
          b.suitDetails.returnStatus !== 'ready_again'
        ) {
          return true;
        }
        // If completed and returned in good order, effective occupied period ends on actualReturnDate
        const isReturnedAndClean =
          b.status === 'completed' &&
          (b.suitDetails.returnStatus === 'returned' || b.suitDetails.returnStatus === 'ready_again');
        const existStart = b.suitDetails.rentalStartDate || b.eventDate;
        const existEnd = isReturnedAndClean
          ? (b.suitDetails.actualReturnDate || b.suitDetails.rentalEndDate || b.eventDate)
          : (b.suitDetails.rentalEndDate || b.eventDate);
        return bStart <= existEnd && existStart <= bEnd;
      });
      if (conflict) {
        if (
          conflict.status === 'completed' &&
          conflict.suitDetails?.returnStatus !== 'returned' &&
          conflict.suitDetails?.returnStatus !== 'ready_again'
        ) {
          throw new Error(
            `[SuitRentalConflictError] بدلة العريس (${booking.suitDetails.suitName || booking.suitDetails.suitCode}) غير متاحة لأن العقد السابق رقم (${conflict.bookingNumber}) مسجل بحالة (${conflict.suitDetails?.returnStatus}) وبانتظار اعتماد الجاهزية (ready_again / returned). تم الرفض بمستوى التخزين المركزي.`
          );
        }
        throw new Error(
          `[SuitRentalConflictError] بدلة العريس (${booking.suitDetails.suitName || booking.suitDetails.suitCode}) محجوزة ومؤجرة بالفعل خلال الفترة من (${conflict.suitDetails?.rentalStartDate || conflict.eventDate}) إلى (${conflict.suitDetails?.rentalEndDate || conflict.eventDate}) بموجب العقد رقم (${conflict.bookingNumber}). تم رفض التضارب بمستوى التخزين المركزي.`
        );
      }
    }

    // Storage-level Double-Booking Rejection for DJ / Entertainment
    if (booking.djDetails?.djId && booking.status !== 'cancelled') {
      const dj = booking.djDetails;
      const bDate = dj.eventDate || booking.eventDate;
      const bStart = dj.startTime || booking.startTime || '18:00';
      const bEnd = dj.endTime || booking.endTime || '23:00';

      const calcDiffMinutes = (laterTime: string, earlierTime: string): number => {
        const [lH, lM] = (laterTime || '00:00').split(':').map(Number);
        const [eH, eM] = (earlierTime || '00:00').split(':').map(Number);
        const diff = ((lH || 0) * 60 + (lM || 0)) - ((eH || 0) * 60 + (eM || 0));
        return Math.max(0, diff < 0 ? diff + 1440 : diff);
      };

      const setupMins = dj.setupStartTime
        ? calcDiffMinutes(bStart, dj.setupStartTime)
        : 60;
      const teardownMins = dj.teardownEndTime
        ? calcDiffMinutes(dj.teardownEndTime, bEnd)
        : 45;

      const val = validateEventTimes(bDate, bStart, bEnd, setupMins, teardownMins);
      if (!val.valid) {
        throw new Error(`[DJValidationError] ${val.error}`);
      }

      const reqInterval = getEventAbsoluteInterval(
        bDate,
        bStart,
        bEnd,
        setupMins,
        teardownMins
      );

      const conflict = list.find((b: Booking) => {
        if (
          b.id === booking.id ||
          b.status === 'cancelled' ||
          !b.djDetails ||
          b.djDetails.djId !== booking.djDetails?.djId
        ) {
          return false;
        }

        const existDate = b.djDetails.eventDate || b.eventDate;
        const existStart = b.djDetails.startTime || b.startTime || '18:00';
        const existEnd = b.djDetails.endTime || b.endTime || '23:00';
        const existSetup = b.djDetails.setupStartTime
          ? calcDiffMinutes(existStart, b.djDetails.setupStartTime)
          : 60;
        const existTeardown = b.djDetails.teardownEndTime
          ? calcDiffMinutes(b.djDetails.teardownEndTime, existEnd)
          : 45;

        const existInterval = getEventAbsoluteInterval(
          existDate,
          existStart,
          existEnd,
          existSetup,
          existTeardown
        );

        return reqInterval.effectiveStartMs < existInterval.effectiveEndMs &&
               existInterval.effectiveStartMs < reqInterval.effectiveEndMs;
      });

      if (conflict) {
        const cDate = conflict.djDetails?.eventDate || conflict.eventDate;
        const cStart = conflict.djDetails?.startTime || conflict.startTime;
        const cEnd = conflict.djDetails?.endTime || conflict.endTime;
        throw new Error(
          `[DJDoubleBookingError] فنان / فريق الدي جي (${booking.djDetails.djName}) مرتبط بالفعل بحجز آخر بتاريخ (${cDate}) من الساعة (${cStart}) إلى (${cEnd}) بموجب العقد رقم (${conflict.bookingNumber}). تم منع التعارض المزدوج بمستوى التخزين المركزي.`
        );
      }
    }

    // Storage-level Double-Booking Rejection for Wedding Cars (Vehicle & Driver)
    if (booking.carDetails?.vehicleId && booking.status !== 'cancelled') {
      const car = booking.carDetails;
      const bDate = car.eventDate || booking.eventDate;
      const bStart = car.startTime || booking.startTime || '18:00';
      const bEnd = car.endTime || booking.endTime || '23:00';
      const bPrep = car.preparationBufferMinutes !== undefined ? car.preparationBufferMinutes : 60;
      const bPost = car.postTripBufferMinutes !== undefined ? car.postTripBufferMinutes : 45;

      const val = validateCarTimes(bDate, bStart, bEnd, bPrep, bPost);
      if (!val.valid) {
        throw new Error(`[CarValidationError] ${val.error}`);
      }

      const reqInterval = getCarAbsoluteInterval(bDate, bStart, bEnd, bPrep, bPost);

      // 1. Vehicle Conflict Check
      const vehConflict = list.find((b: Booking) => {
        if (
          b.id === booking.id ||
          b.status === 'cancelled' ||
          !b.carDetails ||
          b.carDetails.vehicleId !== car.vehicleId
        ) {
          return false;
        }

        const existDate = b.carDetails.eventDate || b.eventDate;
        const existStart = b.carDetails.startTime || b.startTime || '18:00';
        const existEnd = b.carDetails.endTime || b.endTime || '23:00';
        const existPrep = b.carDetails.preparationBufferMinutes !== undefined ? b.carDetails.preparationBufferMinutes : 60;
        const existPost = b.carDetails.postTripBufferMinutes !== undefined ? b.carDetails.postTripBufferMinutes : 45;

        const existInterval = getCarAbsoluteInterval(existDate, existStart, existEnd, existPrep, existPost);

        return reqInterval.effectiveStartMs < existInterval.effectiveEndMs &&
               existInterval.effectiveStartMs < reqInterval.effectiveEndMs;
      });

      if (vehConflict) {
        const cDate = vehConflict.carDetails?.eventDate || vehConflict.eventDate;
        const cStart = vehConflict.carDetails?.startTime || vehConflict.startTime;
        const cEnd = vehConflict.carDetails?.endTime || vehConflict.endTime;
        throw new Error(
          `[VehicleDoubleBookingError] السيارة (${car.vehicleName || car.vehiclePlate}) محجوزة ومجدولة بالفعل لرحلة أخرى بتاريخ (${cDate}) من الساعة (${cStart}) إلى (${cEnd}) بموجب العقد رقم (${vehConflict.bookingNumber}). تم منع التعارض المزدوج بمستوى التخزين المركزي.`
        );
      }

      // 2. Driver Conflict Check (if withDriver and driver assigned)
      if (car.withDriver && car.driverId) {
        const drvConflict = list.find((b: Booking) => {
          if (
            b.id === booking.id ||
            b.status === 'cancelled' ||
            !b.carDetails ||
            !b.carDetails.withDriver ||
            b.carDetails.driverId !== car.driverId
          ) {
            return false;
          }

          const existDate = b.carDetails.eventDate || b.eventDate;
          const existStart = b.carDetails.startTime || b.startTime || '18:00';
          const existEnd = b.carDetails.endTime || b.endTime || '23:00';
          const existPrep = b.carDetails.preparationBufferMinutes !== undefined ? b.carDetails.preparationBufferMinutes : 60;
          const existPost = b.carDetails.postTripBufferMinutes !== undefined ? b.carDetails.postTripBufferMinutes : 45;

          const existInterval = getCarAbsoluteInterval(existDate, existStart, existEnd, existPrep, existPost);

          return reqInterval.effectiveStartMs < existInterval.effectiveEndMs &&
                 existInterval.effectiveStartMs < reqInterval.effectiveEndMs;
        });

        if (drvConflict) {
          const cDate = drvConflict.carDetails?.eventDate || drvConflict.eventDate;
          const cStart = drvConflict.carDetails?.startTime || drvConflict.startTime;
          const cEnd = drvConflict.carDetails?.endTime || drvConflict.endTime;
          throw new Error(
            `[DriverDoubleBookingError] السائق (${car.driverName || 'المعين'}) مرتبط بالفعل بمشوار زفاف آخر بتاريخ (${cDate}) من الساعة (${cStart}) إلى (${cEnd}) بموجب العقد رقم (${drvConflict.bookingNumber}). تم منع تعيين نفس السائق في حجزين متداخلين.`
          );
        }
      }
    }

    const idx = list.findIndex((b: Booking) => b.id === booking.id);
    if (idx >= 0) list[idx] = booking;
    else list.unshift(booking);
    this.set(STORAGE_KEYS.BOOKINGS, list);

    // Update customer stats
    const cust = this.getCustomerById(booking.customerId);
    if (cust) {
      cust.totalBookings = list.filter((b: Booking) => b.customerId === cust.id).length;
      cust.totalSpent = list
        .filter((b: Booking) => b.customerId === cust.id)
        .reduce((sum: number, b: Booking) => sum + (b.paidAmount || 0), 0);
      this.saveCustomer(cust);
    }
  }

  public rollbackBookings(bookingIdsToRemove: string[]): void {
    if (!bookingIdsToRemove || bookingIdsToRemove.length === 0) return;
    const list = this.get<Booking[]>(STORAGE_KEYS.BOOKINGS, initialBookings);
    const filtered = list.filter((b) => !bookingIdsToRemove.includes(b.id));
    this.set(STORAGE_KEYS.BOOKINGS, filtered);
  }

  // Invoices
  public getInvoices(businessId?: string, branchId?: string): Invoice[] {
    let list = this.get(STORAGE_KEYS.INVOICES, initialInvoices);
    if (businessId) list = list.filter((inv) => inv.businessId === businessId);
    if (branchId && branchId !== 'all') list = list.filter((inv) => inv.branchId === branchId);
    return list;
  }
  public getInvoiceById(id: string): Invoice | undefined {
    return this.get(STORAGE_KEYS.INVOICES, initialInvoices).find((i: Invoice) => i.id === id);
  }
  public saveInvoice(invoice: Invoice): void {
    const list = this.get(STORAGE_KEYS.INVOICES, initialInvoices);
    const idx = list.findIndex((i: Invoice) => i.id === invoice.id);
    if (idx >= 0) list[idx] = invoice;
    else list.unshift(invoice);
    this.set(STORAGE_KEYS.INVOICES, list);
  }

  /**
   * Replace the cached Core snapshot.
   *
   * This is a **replacement**, not a merge: Core is the source of truth, so the
   * previous snapshot is discarded entirely. Merging would duplicate records on
   * every sync (the same booking arriving twice under the same id, once from the
   * prior sync and once from this one).
   *
   * It is a no-op guard in local mode by contract — local mode's data is seeded
   * and authoritative in the browser, and mixing Core rows into it would present
   * fabricated provenance. Callers must not reach here in local mode; the guard
   * is defence in depth.
   */
  public replaceCoreSnapshot(snapshot: {
    bookings?: Booking[];
    invoices?: Invoice[];
    payments?: Payment[];
    /**
     * Core-owned private customers.
     *
     * They MUST come from Core: the invoice and booking forms pick a customer
     * from this list, and the seeded browser rows have ids like `cust_1` that are
     * not UUIDs — sending one to Core is a 400.
     */
    customers?: Customer[];
  }): void {
    if (snapshot.bookings) this.set(STORAGE_KEYS.BOOKINGS, snapshot.bookings);
    if (snapshot.invoices) this.set(STORAGE_KEYS.INVOICES, snapshot.invoices);
    if (snapshot.payments) this.set(STORAGE_KEYS.PAYMENTS, snapshot.payments);
    if (snapshot.customers) this.set(STORAGE_KEYS.CUSTOMERS, snapshot.customers);
  }

  // Payments
  public getPayments(businessId?: string, branchId?: string): Payment[] {
    let list = this.get(STORAGE_KEYS.PAYMENTS, initialPayments);
    if (businessId) list = list.filter((p) => p.businessId === businessId);
    if (branchId && branchId !== 'all') list = list.filter((p) => p.branchId === branchId);
    return list;
  }
  public getPaymentById(id: string): Payment | undefined {
    return this.get<Payment[]>(STORAGE_KEYS.PAYMENTS, initialPayments).find((p: Payment) => p.id === id);
  }
  public savePayment(payment: Payment): void {
    // Financial Invariant Boundary Enforcement (P3-01)
    if (typeof payment.amount !== 'number' || Number.isNaN(payment.amount) || !Number.isFinite(payment.amount)) {
      throw new Error('[FinancialInvariantError] قيمة الدفعة يجب أن تكون رقماً مالياً صالحاً ومحدداً (غير مقبولة القيم غير المعرفة أو NaN).');
    }
    if (payment.amount <= 0) {
      throw new Error('[FinancialInvariantError] قيمة الدفعة يجب أن تكون رقماً موجباً أكبر من الصفر.');
    }

    const list = this.get<Payment[]>(STORAGE_KEYS.PAYMENTS, initialPayments);

    // Overpayment check for linked invoice
    if (payment.invoiceId) {
      const inv = this.getInvoiceById(payment.invoiceId);
      if (inv) {
        const otherPayments = list.filter(
          (p: Payment) => p.invoiceId === inv.id && p.id !== payment.id && p.status === 'successful'
        );
        const currentPaidExcludingThis = otherPayments.reduce((sum, p) => sum + p.amount, 0);
        const projectedTotal = currentPaidExcludingThis + (payment.status === 'successful' ? payment.amount : 0);

        if (projectedTotal - inv.totalAmount > 0.01) {
          throw new Error(
            `[OverpaymentError] إجمالي المدفوعات (${projectedTotal}) يتجاوز القيمة الإجمالية للفاتورة (${inv.totalAmount}). تم رفض تسجيل الدفعة لحماية النزاهة المالية.`
          );
        }
      }
    }

    // Overpayment check for direct booking deposit when no invoice is linked
    if (payment.bookingId && !payment.invoiceId) {
      const b = this.getBookingById(payment.bookingId);
      if (b && b.totalAmount > 0) {
        const otherPayments = list.filter(
          (p: Payment) => p.bookingId === b.id && p.id !== payment.id && p.status === 'successful'
        );
        const currentPaidExcludingThis = otherPayments.reduce((sum, p) => sum + p.amount, 0);
        const projectedTotal = currentPaidExcludingThis + (payment.status === 'successful' ? payment.amount : 0);

        if (projectedTotal - b.totalAmount > 0.01) {
          throw new Error(
            `[OverpaymentError] إجمالي المدفوعات (${projectedTotal}) يتجاوز إجمالي العقد (${b.totalAmount}).`
          );
        }
      }
    }

    const existingIdx = list.findIndex((p: Payment) => p.id === payment.id);
    if (existingIdx >= 0) {
      list[existingIdx] = payment;
    } else {
      list.unshift(payment);
    }
    this.set(STORAGE_KEYS.PAYMENTS, list);

    let linkedBookingId = payment.bookingId;

    if (payment.invoiceId) {
      const inv = this.getInvoiceById(payment.invoiceId);
      if (inv) {
        // Deterministically compute paid amount from all successful payments for this invoice
        const invPayments = list.filter(
          (p: Payment) => p.invoiceId === inv.id && p.status === 'successful'
        );
        inv.paidAmount = invPayments.reduce((sum, p) => sum + p.amount, 0);
        if (inv.paidAmount >= inv.totalAmount) {
          inv.status = 'paid';
        } else if (inv.paidAmount > 0) {
          inv.status = 'partially_paid';
        } else {
          inv.status = 'issued';
        }
        this.saveInvoice(inv);
        if (!linkedBookingId && inv.bookingId) {
          linkedBookingId = inv.bookingId;
        }
      }
    }

    if (linkedBookingId) {
      const b = this.getBookingById(linkedBookingId);
      if (b) {
        // Deterministically compute paid amount from all successful payments for this booking
        const bookingPayments = list.filter(
          (p: Payment) => p.bookingId === b.id && p.status === 'successful'
        );
        b.paidAmount = bookingPayments.reduce((sum, p) => sum + p.amount, 0);
        if (b.paidAmount >= b.totalAmount) {
          b.paymentStatus = 'paid';
        } else if (b.paidAmount > 0) {
          b.paymentStatus = 'partial';
        } else {
          b.paymentStatus = 'unpaid';
        }
        this.saveBooking(b);
      }
    }

    if (payment.customerId) {
      const cust = this.getCustomerById(payment.customerId);
      if (cust) {
        const allCustPayments = list.filter(
          (p) => p.customerId === cust.id && p.status === 'successful'
        );
        cust.totalSpent = allCustPayments.reduce((sum, p) => sum + p.amount, 0);
        this.saveCustomer(cust);
      }
    }
  }

  // Messages & Conversations
  public getConversations(businessId?: string): Conversation[] {
    const list = this.get(STORAGE_KEYS.CONVERSATIONS, initialConversations);
    return businessId ? list.filter((c) => c.businessId === businessId) : list;
  }
  public getMessages(conversationId: string): Message[] {
    const list = this.get(STORAGE_KEYS.MESSAGES, initialMessages);
    return list.filter((m) => m.conversationId === conversationId);
  }
  public sendMessage(msg: Omit<Message, 'id' | 'timestamp' | 'isRead'>): Message {
    const newMsg: Message = {
      ...msg,
      id: 'msg_' + Date.now(),
      timestamp: new Date().toISOString(),
      isRead: false,
    };
    const list = this.get(STORAGE_KEYS.MESSAGES, initialMessages);
    list.push(newMsg);
    this.set(STORAGE_KEYS.MESSAGES, list);

    const convs = this.getConversations();
    const c = convs.find((item) => item.id === msg.conversationId);
    if (c) {
      c.lastMessage = msg.content;
      c.lastMessageTime = 'الآن';
      this.set(STORAGE_KEYS.CONVERSATIONS, convs);
    }
    return newMsg;
  }

  // Notifications
  public getNotifications(providerId?: string): Notification[] {
    const list = this.get(STORAGE_KEYS.NOTIFICATIONS, initialNotifications);
    return providerId ? list.filter((n) => n.providerId === providerId) : list;
  }
  public markNotificationAsRead(id: string): void {
    const list = this.getNotifications();
    const notif = list.find((n) => n.id === id);
    if (notif) {
      notif.isRead = true;
      this.set(STORAGE_KEYS.NOTIFICATIONS, list);
    }
  }
  public markAllNotificationsAsRead(): void {
    const list = this.getNotifications().map((n) => ({ ...n, isRead: true }));
    this.set(STORAGE_KEYS.NOTIFICATIONS, list);
  }
  public addNotification(notif: Omit<Notification, 'id' | 'timestamp' | 'isRead'>): void {
    const newNotif: Notification = {
      ...notif,
      id: 'notif_' + Date.now(),
      timestamp: 'الآن',
      isRead: false,
    };
    const list = this.getNotifications();
    list.unshift(newNotif);
    this.set(STORAGE_KEYS.NOTIFICATIONS, list);
  }
}

export const storage = new StorageService();
storage.init();
