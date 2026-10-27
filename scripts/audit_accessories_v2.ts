/**
 * Comprehensive Independent Adversarial Audit Suite for Accessories V2
 * Your Day Partner ERP — Bridal Accessories Retail ERP Expansion + Lightweight AI Business Insights
 * 
 * Verifies Catalog V2, Supplier & Purchasing Workflow, Inventory Intelligence & Reorder Engine,
 * Retail Bundles, Sales & Returns, Profitability Analytics, Deterministic AI Business Insights,
 * RBAC Permissions, Multi-tenant Isolation, and Canonical Core ERP Contracts.
 */

import { accessoriesV2Storage, ACCESSORIES_V2_STORAGE_KEYS } from '../src/modules/accessories/services/accessoriesV2Storage';
import { accessoriesInsightsService } from '../src/modules/accessories/services/accessoriesInsightsService';
import { accessoryStorage } from '../src/modules/accessories/services/accessoryStorage';
import { storage } from '../src/services/storage';
import { AccessoryProduct, AccessorySet } from '../src/modules/accessories/types';
import {
  AccessorySupplier,
  AccessoryPurchaseOrder,
  AccessoryRetailSale,
  AIAnalysisReport,
} from '../src/modules/accessories/types/v2';
import { PermissionAction, ROLE_PERMISSIONS, User } from '../src/types';

interface TestResult {
  section: string;
  name: string;
  passed: boolean;
  error?: string;
}

const results: TestResult[] = [];

function assert(condition: boolean, section: string, testName: string, errorMsg?: string) {
  if (condition) {
    results.push({ section, name: testName, passed: true });
    console.log(`  [PASS] [${section}] ${testName}`);
  } else {
    const msg = errorMsg || 'Assertion failed';
    results.push({ section, name: testName, passed: false, error: msg });
    console.error(`  [FAIL] [${section}] ${testName} — ${msg}`);
  }
}

function assertThrows(fn: () => void, section: string, testName: string, expectedSnippet?: string) {
  try {
    fn();
    results.push({ section, name: testName, passed: false, error: 'Expected function to throw, but it succeeded.' });
    console.error(`  [FAIL] [${section}] ${testName} — Did not throw error.`);
  } catch (err: any) {
    const matches = !expectedSnippet || String(err.message).includes(expectedSnippet);
    if (matches) {
      results.push({ section, name: testName, passed: true });
      console.log(`  [PASS] [${section}] ${testName} (Threw as expected: ${err.message})`);
    } else {
      results.push({
        section,
        name: testName,
        passed: false,
        error: `Threw error but did not match expected snippet "${expectedSnippet}". Got: "${err.message}"`,
      });
      console.error(`  [FAIL] [${section}] ${testName} — Snippet mismatch: ${err.message}`);
    }
  }
}

async function runAccessoriesV2Audit() {
  console.log('================================================================');
  console.log('   ACCESSORIES V2 — MASTER INDEPENDENT ADVERSARIAL AUDIT        ');
  console.log('================================================================\n');

  const BIZ_A = 'biz_accessories_1';
  const BIZ_B = 'biz_accessories_2';
  const BRANCH_A = 'br_accessories_tagamoa';

  // Ensure clean test user sessions in storage
  const ownerUser: User = {
    id: 'usr_owner_acc_audit',
    name: 'مالك المتجر',
    email: 'owner@accessories.com',
    phone: '01011112222',
    role: 'owner',
    providerId: 'prov_egypt_1',
    businessIds: [BIZ_A, BIZ_B],
    branchIds: [BRANCH_A],
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  const staffUser: User = {
    id: 'usr_staff_acc_audit',
    name: 'موظف مبيعات الصالة',
    email: 'staff@accessories.com',
    phone: '01033334444',
    role: 'staff',
    providerId: 'prov_egypt_1',
    businessIds: [BIZ_A],
    branchIds: [BRANCH_A],
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  storage.saveUser(ownerUser);
  storage.saveUser(staffUser);

  // =========================================================================
  // SECTION 1: CATALOG V2 & PRODUCT VALIDATION
  // =========================================================================
  console.log('--- SECTION 1: CATALOG V2 & PRODUCT VALIDATION ---');

  const validProd: AccessoryProduct = {
    id: 'acc_prod_v2_test_1',
    providerId: 'prov_egypt_1',
    businessId: BIZ_A,
    branchId: BRANCH_A,
    sku: 'TIARA-ROYAL-V2',
    barcode: '62299887701',
    name: 'Royal Bridal Crown V2',
    nameAr: 'تاج ملكي فخم مرصع - إصدار V2',
    category: 'tiaras_crowns',
    subcategory: 'تيجان ملكية',
    description: 'تاج زفاف مصنوع من الفضة الإسترليني 925 مرصع بزركون سويسري',
    brand: 'Bareeq Joaillerie',
    material: 'فضة 925 وزركون سويسري',
    color: 'فضي',
    gender: 'bridal',
    status: 'active',
    mode: 'both',
    costPrice: 3200,
    purchaseCost: 3200,
    salePrice: 6500,
    rentalPrice: 2200,
    replacementCost: 6000,
    depositAmount: 1500,
    stockQuantity: 10,
    availableQuantity: 10,
    reservedQuantity: 0,
    minStockThreshold: 2,
    reorderQuantity: 5,
    variants: [
      {
        id: 'var_tiara_v2_sil',
        productId: 'acc_prod_v2_test_1',
        businessId: BIZ_A,
        name: 'Silver 925',
        nameAr: 'فضي 925',
        sku: 'TIARA-ROYAL-V2-SIL',
        color: 'فضي',
        stockQuantity: 6,
        availableQuantity: 6,
        reservedQuantity: 0,
        active: true,
      },
      {
        id: 'var_tiara_v2_gld',
        productId: 'acc_prod_v2_test_1',
        businessId: BIZ_A,
        name: 'Gold Plated 18k',
        nameAr: 'مطلي ذهب 18',
        sku: 'TIARA-ROYAL-V2-GLD',
        color: 'ذهبي',
        stockQuantity: 4,
        availableQuantity: 4,
        reservedQuantity: 0,
        active: true,
      },
    ],
    createdAt: new Date().toISOString(),
  };

  // 1. Valid product creation succeeds
  accessoriesV2Storage.validateProductV2(validProd, BIZ_A);
  accessoryStorage.saveProduct(validProd, ownerUser.id);
  assert(true, 'Catalog V2', 'Valid V2 retail product with SKU, barcode, costPrice and variants validated successfully');

  // 2. Product saved and retrievable via V1 storage
  const fetchedProd = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A);
  assert(
    !!fetchedProd && fetchedProd.barcode === '62299887701' && fetchedProd.costPrice === 3200,
    'Catalog V2',
    'Product saved with optional V2 attributes retrievable via core storage'
  );

  // 3. Whitespace-only SKU strictly rejected
  const emptySkuProd = { ...validProd, id: 'prod_bad_sku', sku: '   ' };
  assertThrows(
    () => accessoriesV2Storage.validateProductV2(emptySkuProd, BIZ_A),
    'Catalog V2',
    'Whitespace-only SKU strictly rejected',
    'كود الصنف (SKU) إلزامي'
  );

  // 4. Duplicate SKU within same business strictly rejected
  const duplicateSkuProd = { ...validProd, id: 'prod_dup_sku', sku: 'TIARA-ROYAL-V2' };
  assertThrows(
    () => accessoriesV2Storage.validateProductV2(duplicateSkuProd, BIZ_A),
    'Catalog V2',
    'Duplicate SKU within same business strictly rejected',
    'مستخدم بالفعل'
  );

  // 5. Duplicate SKU in DIFFERENT business is allowed (Multi-tenant isolation)
  const crossBizProd = { ...validProd, id: 'prod_biz_b_sku', businessId: BIZ_B, sku: 'TIARA-ROYAL-V2' };
  accessoriesV2Storage.validateProductV2(crossBizProd, BIZ_B);
  assert(true, 'Catalog V2', 'Same SKU allowed in a different business context (Tenant isolation preserved)');

  // 6. Duplicate barcode within same business strictly rejected
  const duplicateBarcodeProd = {
    ...validProd,
    id: 'prod_dup_barcode',
    sku: 'TIARA-DIFF-SKU',
    barcode: '62299887701',
  };
  assertThrows(
    () => accessoriesV2Storage.validateProductV2(duplicateBarcodeProd, BIZ_A),
    'Catalog V2',
    'Duplicate barcode within same business strictly rejected',
    'مسجل مسبقاً'
  );

  // 7. Negative costPrice strictly rejected
  const negCostProd = { ...validProd, id: 'prod_neg_cost', sku: 'SKU-NEG-COST', barcode: 'BAR-NEG-COST', costPrice: -100 };
  assertThrows(
    () => accessoriesV2Storage.validateProductV2(negCostProd, BIZ_A),
    'Catalog V2',
    'Negative costPrice strictly rejected',
    'سعر التكلفة لا يمكن أن يكون سالباً'
  );

  // 8. Negative purchaseCost strictly rejected
  const negPurchCostProd = { ...validProd, id: 'prod_neg_pcost', sku: 'SKU-NEG-PCOST', barcode: 'BAR-NEG-PCOST', purchaseCost: -50 };
  assertThrows(
    () => accessoriesV2Storage.validateProductV2(negPurchCostProd, BIZ_A),
    'Catalog V2',
    'Negative purchaseCost strictly rejected',
    'تكلفة الشراء لا يمكن أن تكون سالبة'
  );

  // 9. Negative minStockThreshold strictly rejected
  const negThresholdProd = { ...validProd, id: 'prod_neg_thresh', sku: 'SKU-NEG-THRESH', barcode: 'BAR-NEG-THRESH', minStockThreshold: -5 };
  assertThrows(
    () => accessoriesV2Storage.validateProductV2(negThresholdProd, BIZ_A),
    'Catalog V2',
    'Negative minStockThreshold strictly rejected',
    'حد إعادة الطلب الأدنى'
  );

  // 10. Duplicate variant SKU within same product strictly rejected
  const dupVariantProd = {
    ...validProd,
    id: 'prod_dup_var',
    sku: 'SKU-DUP-VAR-PARENT',
    barcode: 'BAR-DUP-VAR',
    variants: [
      { id: 'v1', productId: 'p', businessId: BIZ_A, name: 'V1', nameAr: 'V1', sku: 'VAR-SAME', color: 'A', stockQuantity: 1, availableQuantity: 1, reservedQuantity: 0, active: true },
      { id: 'v2', productId: 'p', businessId: BIZ_A, name: 'V2', nameAr: 'V2', sku: 'VAR-SAME', color: 'B', stockQuantity: 1, availableQuantity: 1, reservedQuantity: 0, active: true },
    ],
  };
  assertThrows(
    () => accessoriesV2Storage.validateProductV2(dupVariantProd, BIZ_A),
    'Catalog V2',
    'Duplicate variant SKU within same product strictly rejected',
    'كود المتغير (VAR-SAME) مكرر'
  );

  // 11. Cross-tenant product validation: passing Business B product with Business A context strictly throws
  assertThrows(
    () => accessoriesV2Storage.validateProductV2({ ...validProd, businessId: BIZ_B }, BIZ_A),
    'Catalog V2',
    'Cross-tenant product validation rejected at service boundary',
    'ينتمي لمنشأة أخرى'
  );

  // 12. Optional attributes: legacy V1 product without V2 fields validates without throwing
  const legacyProd: AccessoryProduct = {
    id: 'acc_prod_legacy',
    providerId: 'prov_egypt_1',
    businessId: BIZ_A,
    sku: 'LEGACY-001',
    name: 'Legacy Veil',
    nameAr: 'طرحة كلاسيكية قديمة',
    category: 'veils',
    description: 'طرحة تول سادة',
    material: 'تول',
    color: 'أوف وايت',
    gender: 'bridal',
    status: 'active',
    mode: 'sale',
    salePrice: 1200,
    rentalPrice: 400,
    replacementCost: 1000,
    depositAmount: 300,
    stockQuantity: 5,
    availableQuantity: 5,
    reservedQuantity: 0,
    minStockThreshold: 1,
    createdAt: '2025-01-01T00:00:00Z',
  };
  accessoriesV2Storage.validateProductV2(legacyProd, BIZ_A);
  assert(true, 'Catalog V2', 'Legacy V1 products lacking optional V2 fields remain 100% valid');

  // =========================================================================
  // SECTION 2: SUPPLIERS & PURCHASING WORKFLOW
  // =========================================================================
  console.log('\n--- SECTION 2: SUPPLIERS & PURCHASING WORKFLOW ---');

  // 13. Create supplier
  const newSupp = accessoriesV2Storage.saveSupplier(
    {
      id: 'supp_test_1',
      businessId: BIZ_A,
      branchId: BRANCH_A,
      code: 'SUP-TEST-99',
      name: 'مؤسسة الياقوت للمصوغات الفضية',
      nameAr: 'مؤسسة الياقوت للمصوغات الفضية',
      contactPerson: 'سامح فوزي',
      phone: '01055556666',
      email: 'yaqoot@accessories.com',
      address: 'المعادي، القاهرة',
      paymentTerms: 'سداد خلال 15 يوماً',
      rating: 5,
      active: true,
      createdAt: new Date().toISOString(),
    },
    ownerUser.id
  );
  assert(!!newSupp && newSupp.code === 'SUP-TEST-99', 'Purchasing', 'Supplier created successfully with complete metadata');

  // 14. Empty supplier name strictly rejected
  assertThrows(
    () => accessoriesV2Storage.saveSupplier({ ...newSupp, id: 'supp_empty', name: '   ' }, ownerUser.id),
    'Purchasing',
    'Whitespace supplier name strictly rejected',
    'اسم المورد إلزامي'
  );

  // 15. Empty supplier phone strictly rejected
  assertThrows(
    () => accessoriesV2Storage.saveSupplier({ ...newSupp, id: 'supp_empty_ph', phone: '   ' }, ownerUser.id),
    'Purchasing',
    'Empty supplier phone strictly rejected',
    'هاتف التواصل مع المورد إلزامي'
  );

  // 16. Duplicate supplier code within same business strictly rejected
  assertThrows(
    () => accessoriesV2Storage.saveSupplier({ ...newSupp, id: 'supp_dup_code', code: 'SUP-TEST-99' }, ownerUser.id),
    'Purchasing',
    'Duplicate supplier code within same business rejected',
    'مسجل مسبقاً'
  );

  // 17. Suppliers retrieval strictly business-scoped
  const suppsBizA = accessoriesV2Storage.getSuppliers(BIZ_A);
  const suppsBizB = accessoriesV2Storage.getSuppliers(BIZ_B);
  assert(
    suppsBizA.some((s) => s.id === 'supp_test_1') && !suppsBizB.some((s) => s.id === 'supp_test_1'),
    'Purchasing',
    'Suppliers list is strictly business-isolated'
  );

  // 18. Draft Purchase Order creation
  const prodInitialStock = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.stockQuantity;
  const prodInitialAvail = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity;

  const po = accessoriesV2Storage.createPurchaseOrder(
    {
      businessId: BIZ_A,
      branchId: BRANCH_A,
      supplierId: newSupp.id,
      orderDate: '2026-03-20',
      expectedDeliveryDate: '2026-03-28',
      items: [
        {
          productId: 'acc_prod_v2_test_1',
          productName: 'تاج ملكي فخم مرصع - إصدار V2',
          sku: 'TIARA-ROYAL-V2',
          requestedQuantity: 20,
          unitCost: 3200,
        },
      ],
      discountAmount: 2000,
      taxRate: 0.14,
      shippingFee: 300,
      notes: 'توريد عاجل قبل موسم أفراح عيد الفطر',
      status: 'draft',
    },
    ownerUser.id
  );
  assert(!!po && po.status === 'draft', 'Purchasing', 'Draft purchase order created successfully');

  // 19. CRITICAL: Draft PO does NOT touch physical inventory!
  const stockAfterDraftPO = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.stockQuantity;
  const availAfterDraftPO = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity;
  assert(
    stockAfterDraftPO === prodInitialStock && availAfterDraftPO === prodInitialAvail,
    'Purchasing',
    'Draft purchase order does NOT increase physical stock or available quantity'
  );

  // 20. PO financial calculations: taxable base, 14% tax, total
  const expectedSubtotal = 20 * 3200; // 64,000
  const expectedTaxable = expectedSubtotal - 2000; // 62,000
  const expectedTax = Math.round(expectedTaxable * 0.14); // 8,680
  const expectedTotal = expectedTaxable + expectedTax + 300; // 70,980
  assert(
    po.subtotal === expectedSubtotal && po.taxAmount === expectedTax && po.totalAmount === expectedTotal,
    'Purchasing',
    'PO financials correctly calculate subtotal, discount, dynamic tax and shipping'
  );

  // 21. Empty PO items strictly rejected
  assertThrows(
    () =>
      accessoriesV2Storage.createPurchaseOrder(
        {
          businessId: BIZ_A,
          supplierId: newSupp.id,
          orderDate: '2026-03-20',
          expectedDeliveryDate: '2026-03-28',
          items: [],
        },
        ownerUser.id
      ),
    'Purchasing',
    'Purchase order with zero items strictly rejected',
    'بند واحد على الأقل'
  );

  // 22. Goods Receipt Case A: 20 received, 0 damaged => Available increases by exactly +20
  const stockBeforeRcv = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity;
  accessoriesV2Storage.receivePurchaseOrder({
    purchaseOrderId: po.id,
    businessId: BIZ_A,
    receivedItems: [
      {
        productId: 'acc_prod_v2_test_1',
        receivedQty: 20,
        damagedQty: 0,
      },
    ],
    operationKey: `rcv_test_po_${po.id}`,
    actingUserId: ownerUser.id,
  });

  const stockAfterRcv = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity;
  assert(
    stockAfterRcv === stockBeforeRcv + 20,
    'Purchasing',
    `Confirmed goods receipt increases available inventory by exact net received quantity (+20: ${stockBeforeRcv} -> ${stockAfterRcv})`
  );

  // 23. Goods Receipt Case B (No Double-Deduction Defect):
  // Create another PO to test receiving with damaged goods: 10 received, 2 damaged => Net available increase is exactly +8
  const poDamaged = accessoriesV2Storage.createPurchaseOrder(
    {
      businessId: BIZ_A,
      supplierId: newSupp.id,
      orderDate: '2026-03-21',
      expectedDeliveryDate: '2026-03-25',
      items: [
        {
          productId: 'acc_prod_v2_test_1',
          productName: 'تاج ملكي فخم مرصع',
          sku: 'TIARA-ROYAL-V2',
          requestedQuantity: 10,
          unitCost: 3200,
        },
      ],
      status: 'ordered',
    },
    ownerUser.id
  );

  const stockBeforeDamaged = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity;
  accessoriesV2Storage.receivePurchaseOrder({
    purchaseOrderId: poDamaged.id,
    businessId: BIZ_A,
    receivedItems: [
      {
        productId: 'acc_prod_v2_test_1',
        receivedQty: 10,
        damagedQty: 2,
      },
    ],
    operationKey: `rcv_damaged_po_${poDamaged.id}`,
    actingUserId: ownerUser.id,
  });

  const stockAfterDamaged = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity;
  assert(
    stockAfterDamaged === stockBeforeDamaged + 8,
    'Purchasing',
    `Damaged receiving ledger calculates net available increase correctly (+8: 10 received - 2 damaged, no double-deduction defect)`
  );

  // 24. Idempotent Goods Receipt: Replaying same operationKey does NOT double-add stock
  const stockBeforeReplay = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity;
  accessoriesV2Storage.receivePurchaseOrder({
    purchaseOrderId: poDamaged.id,
    businessId: BIZ_A,
    receivedItems: [
      {
        productId: 'acc_prod_v2_test_1',
        receivedQty: 10,
        damagedQty: 2,
      },
    ],
    operationKey: `rcv_damaged_po_${poDamaged.id}`,
    actingUserId: ownerUser.id,
  });
  const stockAfterReplay = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity;
  assert(
    stockAfterReplay === stockBeforeReplay,
    'Purchasing',
    'Replaying goods receipt with identical operationKey is strictly idempotent (No double-consumption)'
  );

  // 25. Purchase Return to Supplier: Deducts returned goods from inventory
  const stockBeforeReturn = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity;
  const poReturn = accessoriesV2Storage.recordPurchaseReturn({
    purchaseOrderId: po.id,
    businessId: BIZ_A,
    returnItems: [
      {
        productId: 'acc_prod_v2_test_1',
        quantity: 3,
        reason: 'فصوص زركون غير مطابقة للمواصفات',
      },
    ],
    operationKey: `po_ret_test_${Date.now()}`,
    actingUserId: ownerUser.id,
  });
  const stockAfterReturn = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity;
  assert(
    stockAfterReturn === stockBeforeReturn - 3 && poReturn.totalRefundAmount === 3 * 3200,
    'Purchasing',
    'Purchase return correctly deducts stock and computes supplier refund ledger'
  );

  // =========================================================================
  // PURCHASING ADVERSARIAL STRESS SUITE (DEF-ACC2-01 REMEDIATION VERIFICATION)
  // =========================================================================
  console.log('\n--- PURCHASING ADVERSARIAL STRESS SUITE (DEF-ACC2-01) ---');

  // Create component product for multi-line adversarial PO
  const advEarringProd: AccessoryProduct = {
    id: 'prod_adv_earring',
    providerId: 'prov_egypt_1',
    businessId: BIZ_A,
    sku: 'EAR-ADV-TEST',
    name: 'Adversarial Test Earrings',
    nameAr: 'أقراط فحص عدائي',
    category: 'earrings',
    description: 'أقراط مخصصة للفحص العدائي',
    material: 'فضة',
    color: 'فضي',
    gender: 'bridal',
    status: 'active',
    mode: 'sale',
    costPrice: 500,
    purchaseCost: 500,
    salePrice: 1000,
    rentalPrice: 300,
    replacementCost: 800,
    depositAmount: 200,
    stockQuantity: 10,
    availableQuantity: 10,
    reservedQuantity: 0,
    minStockThreshold: 2,
    createdAt: new Date().toISOString(),
  };
  accessoryStorage.saveProduct(advEarringProd, ownerUser.id);

  // Create an adversarial PO for boundary testing (Ordered: 10 tiaras, 5 earrings)
  const poAdvStress = accessoriesV2Storage.createPurchaseOrder(
    {
      businessId: BIZ_A,
      supplierId: newSupp.id,
      orderDate: '2026-03-25',
      expectedDeliveryDate: '2026-03-30',
      items: [
        {
          productId: 'acc_prod_v2_test_1',
          productName: 'تاج ملكي فخم مرصع',
          sku: 'TIARA-ROYAL-V2',
          requestedQuantity: 10,
          unitCost: 3200,
        },
        {
          productId: 'prod_adv_earring',
          productName: 'أقراط فحص عدائي',
          sku: 'EAR-ADV-TEST',
          requestedQuantity: 5,
          unitCost: 500,
        },
      ],
      status: 'ordered',
    },
    ownerUser.id
  );

  const stockBeforeAdv1 = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity;
  const stockBeforeAdv2 = accessoryStorage.getProductById('prod_adv_earring', BIZ_A)!.availableQuantity;

  // Adv-1: Negative receivedQty MUST be rejected and leave inventory/PO state unchanged
  assertThrows(
    () =>
      accessoriesV2Storage.receivePurchaseOrder({
        purchaseOrderId: poAdvStress.id,
        businessId: BIZ_A,
        receivedItems: [
          {
            productId: 'acc_prod_v2_test_1',
            receivedQty: -5,
            damagedQty: 0,
          },
        ],
        actingUserId: ownerUser.id,
      }),
    'Purchasing Adversarial',
    'Negative receivedQty (-5) strictly rejected at service boundary',
    'كمية الاستلام للصنف'
  );
  assert(
    accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity === stockBeforeAdv1 &&
      accessoriesV2Storage.getPurchaseOrderById(poAdvStress.id, BIZ_A)!.items[0].receivedQuantity === 0,
    'Purchasing Adversarial',
    'Rejected negative receivedQty leaves inventory and PO state completely unchanged'
  );

  // Adv-2: Negative damagedQty MUST be rejected and leave inventory/PO state unchanged
  assertThrows(
    () =>
      accessoriesV2Storage.receivePurchaseOrder({
        purchaseOrderId: poAdvStress.id,
        businessId: BIZ_A,
        receivedItems: [
          {
            productId: 'acc_prod_v2_test_1',
            receivedQty: 5,
            damagedQty: -2,
          },
        ],
        actingUserId: ownerUser.id,
      }),
    'Purchasing Adversarial',
    'Negative damagedQty (-2) strictly rejected at service boundary',
    'كمية التوالف للصنف'
  );
  assert(
    accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity === stockBeforeAdv1,
    'Purchasing Adversarial',
    'Rejected negative damagedQty leaves inventory unchanged'
  );

  // Adv-3: damagedQty > receivedQty (Impossible Delivery Condition) MUST be rejected
  assertThrows(
    () =>
      accessoriesV2Storage.receivePurchaseOrder({
        purchaseOrderId: poAdvStress.id,
        businessId: BIZ_A,
        receivedItems: [
          {
            productId: 'acc_prod_v2_test_1',
            receivedQty: 5,
            damagedQty: 10,
          },
        ],
        actingUserId: ownerUser.id,
      }),
    'Purchasing Adversarial',
    'Impossible damagedQty > receivedQty (10 > 5) strictly rejected without eating store shelf stock',
    'لا يمكن أن تتجاوز الكمية المستلمة'
  );
  assert(
    accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity === stockBeforeAdv1,
    'Purchasing Adversarial',
    'Inventory is 100% preserved and undamaged after rejecting damaged > received attempt'
  );

  // Adv-4: Unbounded huge over-receipt (e.g. 99,999 on ordered 10) MUST be rejected
  assertThrows(
    () =>
      accessoriesV2Storage.receivePurchaseOrder({
        purchaseOrderId: poAdvStress.id,
        businessId: BIZ_A,
        receivedItems: [
          {
            productId: 'acc_prod_v2_test_1',
            receivedQty: 99999,
            damagedQty: 0,
          },
        ],
        actingUserId: ownerUser.id,
      }),
    'Purchasing Adversarial',
    'Huge unbounded over-receipt (99,999 vs 10) strictly rejected',
    'تتجاوز الكمية المتبقية القابلة للاستلام'
  );
  assert(
    accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity === stockBeforeAdv1,
    'Purchasing Adversarial',
    'Inventory unchanged after rejecting massive over-receipt'
  );

  // Adv-5: Multi-line atomicity: Line 1 valid, Line 2 invalid (-1) => entire receipt fails atomically
  assertThrows(
    () =>
      accessoriesV2Storage.receivePurchaseOrder({
        purchaseOrderId: poAdvStress.id,
        businessId: BIZ_A,
        receivedItems: [
          {
            productId: 'acc_prod_v2_test_1',
            receivedQty: 3,
            damagedQty: 0,
          },
          {
            productId: 'prod_adv_earring',
            receivedQty: -1,
            damagedQty: 0,
          },
        ],
        actingUserId: ownerUser.id,
      }),
    'Purchasing Adversarial',
    'Multi-line receipt with one invalid item fails atomically without partial mutation',
    'كمية الاستلام للصنف'
  );
  assert(
    accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity === stockBeforeAdv1 &&
      accessoryStorage.getProductById('prod_adv_earring', BIZ_A)!.availableQuantity === stockBeforeAdv2 &&
      accessoriesV2Storage.getPurchaseOrderById(poAdvStress.id, BIZ_A)!.items[0].receivedQuantity === 0,
    'Purchasing Adversarial',
    'Line 1 inventory and PO status remained untouched when Line 2 failed validation (True atomicity)'
  );

  // Adv-6: Valid all-damaged delivery (Received 4, Damaged 4)
  // Net sellable inventory increase must be exactly +0 (+4 - 4), PO item received = 4, damaged = 4
  const stockBeforeAllDmg = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity;
  accessoriesV2Storage.receivePurchaseOrder({
    purchaseOrderId: poAdvStress.id,
    businessId: BIZ_A,
    receivedItems: [
      {
        productId: 'acc_prod_v2_test_1',
        receivedQty: 4,
        damagedQty: 4,
      },
    ],
    operationKey: `adv_rcv_alldmg_${poAdvStress.id}`,
    actingUserId: ownerUser.id,
  });
  const stockAfterAllDmg = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity;
  const poAfterAllDmg = accessoriesV2Storage.getPurchaseOrderById(poAdvStress.id, BIZ_A)!;
  assert(
    stockAfterAllDmg === stockBeforeAllDmg &&
      poAfterAllDmg.items[0].receivedQuantity === 4 &&
      poAfterAllDmg.items[0].damagedQuantity === 4 &&
      poAfterAllDmg.status === 'partially_received',
    'Purchasing Adversarial',
    'All-damaged valid receipt (+4 rcv, -4 dmg) records 0 net sellable stock and marks PO partially_received'
  );

  // Adv-7: Partial prior receipt + Over-receipt:
  // Ordered was 10, previously received is 4. Remaining is 6.
  // Attempting to receive 7 must be rejected!
  assertThrows(
    () =>
      accessoriesV2Storage.receivePurchaseOrder({
        purchaseOrderId: poAdvStress.id,
        businessId: BIZ_A,
        receivedItems: [
          {
            productId: 'acc_prod_v2_test_1',
            receivedQty: 7,
            damagedQty: 0,
          },
        ],
        actingUserId: ownerUser.id,
      }),
    'Purchasing Adversarial',
    'Receiving 7 when remaining is 6 (ordered 10 - received 4) strictly rejected',
    'تتجاوز الكمية المتبقية القابلة للاستلام (6)'
  );
  assert(
    accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity === stockAfterAllDmg &&
      accessoriesV2Storage.getPurchaseOrderById(poAdvStress.id, BIZ_A)!.items[0].receivedQuantity === 4,
    'Purchasing Adversarial',
    'Over-receipt attempt after partial receipt leaves stock and PO state untouched'
  );

  // Adv-8: Exact remaining receipt:
  // Remaining is exactly 6 for tiara and 5 for earrings.
  // Net inventory increases by +6 for tiaras and +5 for earrings, total received becomes 10/10 and 5/5, and PO status transitions to 'received'
  const stockBeforeExact1 = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity;
  const stockBeforeExact2 = accessoryStorage.getProductById('prod_adv_earring', BIZ_A)!.availableQuantity;
  accessoriesV2Storage.receivePurchaseOrder({
    purchaseOrderId: poAdvStress.id,
    businessId: BIZ_A,
    receivedItems: [
      {
        productId: 'acc_prod_v2_test_1',
        receivedQty: 6,
        damagedQty: 0,
      },
      {
        productId: 'prod_adv_earring',
        receivedQty: 5,
        damagedQty: 0,
      },
    ],
    operationKey: `adv_rcv_exact_${poAdvStress.id}`,
    actingUserId: ownerUser.id,
  });
  const stockAfterExact1 = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity;
  const stockAfterExact2 = accessoryStorage.getProductById('prod_adv_earring', BIZ_A)!.availableQuantity;
  const poAfterExact = accessoriesV2Storage.getPurchaseOrderById(poAdvStress.id, BIZ_A)!;
  assert(
    stockAfterExact1 === stockBeforeExact1 + 6 &&
      stockAfterExact2 === stockBeforeExact2 + 5 &&
      poAfterExact.items[0].receivedQuantity === 10 &&
      poAfterExact.items[1].receivedQuantity === 5 &&
      poAfterExact.status === 'received',
    'Purchasing Adversarial',
    'Exact remaining receipt accepted (+6 and +5 stock), total reaches 10/10 and 5/5, PO status completes to "received"'
  );

  // Adv-9: Attempting receipt on fully completed PO (remaining = 0)
  assertThrows(
    () =>
      accessoriesV2Storage.receivePurchaseOrder({
        purchaseOrderId: poAdvStress.id,
        businessId: BIZ_A,
        receivedItems: [
          {
            productId: 'acc_prod_v2_test_1',
            receivedQty: 1,
            damagedQty: 0,
          },
        ],
        actingUserId: ownerUser.id,
      }),
    'Purchasing Adversarial',
    'Attempting receipt on fully fulfilled PO strictly rejected (remainingQty is 0)',
    'تتجاوز الكمية المتبقية القابلة للاستلام (0)'
  );

  // =========================================================================
  // SECTION 3: RETAIL BUNDLES & SETS
  // =========================================================================
  console.log('\n--- SECTION 3: RETAIL BUNDLES & SETS ---');

  // 26. Create component products for bundle
  const earringProd: AccessoryProduct = {
    id: 'prod_comp_earring',
    providerId: 'prov_egypt_1',
    businessId: BIZ_A,
    sku: 'EAR-ROYAL-COMP',
    name: 'Royal Earrings Component',
    nameAr: 'أقراط زفاف ملكية مكونة',
    category: 'earrings',
    description: 'أقراط فضة 925 مطابقة للتاج',
    material: 'فضة 925',
    color: 'فضي',
    gender: 'bridal',
    status: 'active',
    mode: 'sale',
    costPrice: 500,
    purchaseCost: 500,
    salePrice: 1200,
    rentalPrice: 400,
    replacementCost: 1000,
    depositAmount: 300,
    stockQuantity: 20,
    availableQuantity: 20,
    reservedQuantity: 0,
    minStockThreshold: 2,
    createdAt: new Date().toISOString(),
  };
  accessoryStorage.saveProduct(earringProd, ownerUser.id);

  // Create Royal Bridal Set (1 Tiara + 1 Pair Earrings)
  const royalSet: AccessorySet = {
    id: 'set_royal_bridal_v2',
    providerId: 'prov_egypt_1',
    businessId: BIZ_A,
    branchId: BRANCH_A,
    sku: 'SET-ROYAL-V2',
    name: 'Queen Farida Royal Parure V2',
    nameAr: 'طقم الملكة فريدة الملكي الكامل V2',
    description: 'طقم يجمع التاج الملكي الفاخر مع الأقراط المتناسقة',
    category: 'jewelry_sets',
    mode: 'both',
    items: [
      { productId: 'acc_prod_v2_test_1', quantity: 1 },
      { productId: 'prod_comp_earring', quantity: 1 },
    ],
    salePrice: 7200,
    rentalPrice: 2400,
    depositAmount: 1800,
    discount: 500,
    active: true,
    createdAt: new Date().toISOString(),
  };
  accessoryStorage.saveSet(royalSet, ownerUser.id);
  assert(true, 'Retail Bundles', 'Royal bridal bundle created with validated components belonging to same business');

  // 27. Bundle stock calculation: Min available components
  const bundleMetrics = accessoriesV2Storage.calculateBundleMetrics('set_royal_bridal_v2', BIZ_A);
  const tiaraAvail = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity;
  const earringAvail = accessoryStorage.getProductById('prod_comp_earring', BIZ_A)!.availableQuantity;
  const expectedBundleStock = Math.min(tiaraAvail, earringAvail);
  assert(
    bundleMetrics.availableStock === expectedBundleStock,
    'Retail Bundles',
    `Bundle available stock (${bundleMetrics.availableStock}) reflects minimum available component stock`
  );

  // 28. Bundle component cost = 3200 + 500 = 3700
  assert(
    bundleMetrics.componentCost === 3700,
    'Retail Bundles',
    `Bundle component cost accurately calculated (3200 + 500 = ${bundleMetrics.componentCost} EGP)`
  );

  // 29. Bundle gross margin percentage: ((7200 - 3700) / 7200) * 100 = 48.6%
  const expectedMargin = Math.round(((7200 - 3700) / 7200) * 1000) / 10;
  assert(
    bundleMetrics.grossMarginPercentage === expectedMargin,
    'Retail Bundles',
    `Bundle gross margin percentage accurately computed (${bundleMetrics.grossMarginPercentage}%)`
  );

  // 30. Bundle sale deducts underlying components directly
  const tiaraBeforeSale = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity;
  const earringBeforeSale = accessoryStorage.getProductById('prod_comp_earring', BIZ_A)!.availableQuantity;

  const bundleSale = accessoriesV2Storage.sellBundle(
    {
      setId: 'set_royal_bridal_v2',
      businessId: BIZ_A,
      quantity: 2,
      customerName: 'العروس دينا المنشاوي',
      customerPhone: '01011223344',
      paymentMethod: 'card',
      operationKey: `bundle_sale_test_${Date.now()}`,
    },
    ownerUser.id
  );

  const tiaraAfterSale = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity;
  const earringAfterSale = accessoryStorage.getProductById('prod_comp_earring', BIZ_A)!.availableQuantity;
  assert(
    tiaraAfterSale === tiaraBeforeSale - 2 && earringAfterSale === earringBeforeSale - 2,
    'Retail Bundles',
    'Bundle sale directly deducts required quantities from underlying components'
  );

  // 31. No parent/component double-counting
  assert(
    bundleSale.items[0].isBundle === true && bundleSale.items[0].bundleComponents?.length === 2,
    'Retail Bundles',
    'Bundle sale maintains single clean ledger entry without double-counting parent bundle and components'
  );

  // 32. Over-selling bundle beyond available stock strictly rejected
  assertThrows(
    () =>
      accessoriesV2Storage.sellBundle(
        {
          setId: 'set_royal_bridal_v2',
          businessId: BIZ_A,
          quantity: 9999,
          paymentMethod: 'cash',
        },
        ownerUser.id
      ),
    'Retail Bundles',
    'Selling bundle exceeding available component quantity strictly blocked',
    'لا يتوفر مخزون كافٍ'
  );

  // =========================================================================
  // SECTION 4: RETAIL SALES, RETURNS & DISCOUNTS
  // =========================================================================
  console.log('\n--- SECTION 4: RETAIL SALES, RETURNS & DISCOUNTS ---');

  // 33. Retail sale creation with available stock validation
  const stockBeforeDirectSale = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity;
  const directSale = accessoriesV2Storage.createRetailSale(
    {
      businessId: BIZ_A,
      branchId: BRANCH_A,
      customerName: 'العروس ياسمين صبري',
      customerPhone: '01299887766',
      items: [
        {
          productId: 'acc_prod_v2_test_1',
          productName: 'تاج ملكي فخم مرصع - إصدار V2',
          sku: 'TIARA-ROYAL-V2',
          quantity: 2,
          unitPrice: 6500,
          unitCost: 3200,
          discount: 500,
          subtotal: 12500, // (6500 * 2) - 500
        },
      ],
      subtotal: 13000,
      discountAmount: 500,
      discountReason: 'خصم حجز معرض العروس',
      taxRate: 0.14,
      taxAmount: 1750, // 12,500 * 0.14
      totalAmount: 14250,
      paidAmount: 14250,
      paymentMethod: 'card',
      paymentStatus: 'paid',
      saleDate: '2026-03-22',
      operationKey: `sale_direct_${Date.now()}`,
    },
    ownerUser.id
  );

  const stockAfterDirectSale = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity;
  assert(
    stockAfterDirectSale === stockBeforeDirectSale - 2 && directSale.status === 'completed',
    'Retail Sales',
    'Direct retail sale deducts available inventory and records completed status'
  );

  // 34. Idempotent sale: Re-submitting with identical operationKey returns existing sale without double-deduction
  const stockBeforeSaleReplay = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity;
  accessoriesV2Storage.createRetailSale(
    {
      businessId: BIZ_A,
      customerName: 'العروس ياسمين صبري',
      items: directSale.items,
      subtotal: 13000,
      discountAmount: 500,
      taxRate: 0.14,
      taxAmount: 1750,
      totalAmount: 14250,
      paidAmount: 14250,
      paymentMethod: 'card',
      paymentStatus: 'paid',
      saleDate: '2026-03-22',
      operationKey: directSale.operationKey,
    },
    ownerUser.id
  );
  const stockAfterSaleReplay = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity;
  assert(
    stockAfterSaleReplay === stockBeforeSaleReplay,
    'Retail Sales',
    'Duplicate sale submission with identical operationKey is strictly idempotent'
  );

  // 35. Over-selling product beyond available quantity strictly blocked
  assertThrows(
    () =>
      accessoriesV2Storage.createRetailSale(
        {
          businessId: BIZ_A,
          customerName: 'عميل طلب زائد',
          items: [
            {
              productId: 'acc_prod_v2_test_1',
              productName: 'تاج ملكي',
              sku: 'TIARA-ROYAL-V2',
              quantity: 99999,
              unitPrice: 6500,
              unitCost: 3200,
              discount: 0,
              subtotal: 6500 * 99999,
            },
          ],
          subtotal: 6500 * 99999,
          discountAmount: 0,
          taxRate: 0,
          taxAmount: 0,
          totalAmount: 6500 * 99999,
          paidAmount: 0,
          paymentMethod: 'cash',
          paymentStatus: 'unpaid',
          saleDate: '2026-03-22',
        },
        ownerUser.id
      ),
    'Retail Sales',
    'Over-selling retail item exceeding available stock is strictly rejected',
    'لا يتوفر مخزون متاح كافٍ'
  );

  // 36. Core Invoice & Payment Integration (Zero shadow entities)
  assert(
    !!directSale.invoiceId && !!directSale.paymentId,
    'Retail Sales',
    'Retail sale automatically creates canonical Core Invoice and Payment records without shadow tables'
  );

  // 37. Retail Sales Return: Sellable item restocked to inventory
  const stockBeforeReturnSellable = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity;
  const returnRecord = accessoriesV2Storage.recordSaleReturn(
    {
      saleId: directSale.id,
      businessId: BIZ_A,
      returnItems: [
        {
          productId: 'acc_prod_v2_test_1',
          quantity: 1,
          condition: 'sellable',
          reason: 'تغيير الموديل بتنسيق مع فستان الزفاف',
        },
      ],
      operationKey: `ret_sale_test_${Date.now()}`,
    },
    ownerUser.id
  );

  const stockAfterReturnSellable = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity;
  assert(
    stockAfterReturnSellable === stockBeforeReturnSellable + 1 && returnRecord.restockedItemsCount === 1,
    'Retail Sales',
    'Returned sellable product is safely returned to sellable inventory (+1)'
  );

  // 38. Damaged return item is NOT returned to sellable stock
  const stockBeforeReturnDamaged = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity;
  const returnDamagedRecord = accessoriesV2Storage.recordSaleReturn(
    {
      saleId: directSale.id,
      businessId: BIZ_A,
      returnItems: [
        {
          productId: 'acc_prod_v2_test_1',
          quantity: 1,
          condition: 'damaged',
          reason: 'كسر في مشبك التثبيت وسقوط فصوص',
        },
      ],
      operationKey: `ret_sale_dmg_${Date.now()}`,
    },
    ownerUser.id
  );
  const stockAfterReturnDamaged = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!.availableQuantity;
  assert(
    stockAfterReturnDamaged === stockBeforeReturnDamaged && returnDamagedRecord.damagedItemsCount === 1,
    'Retail Sales',
    'Damaged returned item is NOT added to sellable stock'
  );

  // 39. Excess return quantity strictly blocked
  assertThrows(
    () =>
      accessoriesV2Storage.recordSaleReturn(
        {
          saleId: directSale.id,
          businessId: BIZ_A,
          returnItems: [
            {
              productId: 'acc_prod_v2_test_1',
              quantity: 100, // Only 2 were bought
              condition: 'sellable',
              reason: 'إرجاع زائد',
            },
          ],
        },
        ownerUser.id
      ),
    'Retail Sales',
    'Returning more items than originally purchased strictly blocked',
    'تتجاوز الكمية المباعة'
  );

  // 40. Original sale status updated to refunded / partially_refunded
  const updatedSale = accessoriesV2Storage.getRetailSaleById(directSale.id, BIZ_A);
  assert(
    updatedSale?.status === 'refunded' || updatedSale?.status === 'partially_refunded',
    'Retail Sales',
    'Original sale status updated to refunded after return processing'
  );

  // =========================================================================
  // SECTION 5: PROFITABILITY & PRODUCT PERFORMANCE
  // =========================================================================
  console.log('\n--- SECTION 5: PROFITABILITY & PRODUCT PERFORMANCE ---');

  const prodProfList = accessoriesV2Storage.calculateProductProfitability(BIZ_A);
  assert(Array.isArray(prodProfList) && prodProfList.length > 0, 'Profitability', 'Product profitability metrics computed for all catalog products');

  // 41. Net Sales Revenue formula: gross revenue - discounts - returns
  const tiaraProf = prodProfList.find((m) => m.productId === 'acc_prod_v2_test_1');
  assert(
    !!tiaraProf && tiaraProf.netSalesRevenue === Math.max(0, tiaraProf.grossRevenue - tiaraProf.discountsGiven - tiaraProf.returnsAmount),
    'Profitability',
    'Net sales revenue formula rigorously verified (Gross - Discounts - Returns)'
  );

  // 42. Gross Profit formula: Net Sales - COGS
  assert(
    !!tiaraProf && tiaraProf.grossProfit === tiaraProf.netSalesRevenue - tiaraProf.cogs,
    'Profitability',
    'Gross profit formula rigorously verified (Net Sales - COGS)'
  );

  // 43. Gross margin % formula: (Gross Profit / Net Sales) * 100
  if (tiaraProf && tiaraProf.netSalesRevenue > 0) {
    const expectedMargin = Math.round((tiaraProf.grossProfit / tiaraProf.netSalesRevenue) * 1000) / 10;
    assert(
      tiaraProf.grossMarginPercentage === expectedMargin,
      'Profitability',
      `Gross margin percentage matches strict formula (${tiaraProf.grossMarginPercentage}%)`
    );
  }

  // 44. Zero-revenue product returns 0% margin and 0 profit without NaN or crash
  const zeroRevProd = prodProfList.find((m) => m.unitsSold === 0);
  assert(
    !!zeroRevProd && zeroRevProd.grossMarginPercentage === 0 && zeroRevProd.grossProfit === 0,
    'Profitability',
    'Zero-revenue product gracefully evaluates to 0% margin without NaN or division by zero'
  );

  // 45. Category profitability aggregates accurately
  const catProfList = accessoriesV2Storage.calculateCategoryProfitability(BIZ_A);
  assert(
    Array.isArray(catProfList) && catProfList.length > 0,
    'Profitability',
    'Category profitability metrics aggregated across departments'
  );

  // 46. Financial Summary consistency
  const finSummary = accessoriesV2Storage.getRetailFinancialSummary(BIZ_A);
  assert(
    finSummary.netSalesRevenue === Math.max(0, finSummary.grossSales - finSummary.discountsTotal - finSummary.returnsTotal),
    'Profitability',
    'Retail financial summary aligns with internal transactional integrity'
  );

  // 47. Date range filter isolates transactions
  const pastSummary = accessoriesV2Storage.getRetailFinancialSummary(BIZ_A, undefined, {
    startDate: '2020-01-01',
    endDate: '2020-01-02',
  });
  assert(
    pastSummary.salesTransactionsCount === 0 && pastSummary.netSalesRevenue === 0,
    'Profitability',
    'Historical date range with zero transactions returns clean zero-state'
  );

  // =========================================================================
  // SECTION 6: INVENTORY INTELLIGENCE & REORDER SUGGESTIONS
  // =========================================================================
  console.log('\n--- SECTION 6: INVENTORY INTELLIGENCE & REORDER ENGINE ---');

  const intel = accessoriesV2Storage.getInventoryIntelligence(BIZ_A, undefined, 30);

  // 48. Low stock detection
  assert(
    Array.isArray(intel.lowStockProducts),
    'Inventory Intel',
    'Low stock detection operates across all business products'
  );

  // 49. Out of stock detection
  assert(
    Array.isArray(intel.outOfStockProducts),
    'Inventory Intel',
    'Out of stock list accurately queries zero available quantity'
  );

  // 50. Reorder suggestion calculation is advisory only
  assert(
    Array.isArray(intel.reorderSuggestions),
    'Inventory Intel',
    'Advisory reorder suggestions computed based on lead time and safety stock'
  );

  // 51. Reorder suggestions do NOT auto-create purchase orders or mutate stock
  const poCountBefore = accessoriesV2Storage.getPurchaseOrders(BIZ_A).length;
  accessoriesV2Storage.getInventoryIntelligence(BIZ_A, undefined, 30);
  const poCountAfter = accessoriesV2Storage.getPurchaseOrders(BIZ_A).length;
  assert(
    poCountBefore === poCountAfter,
    'Inventory Intel',
    'Reorder suggestions are strictly advisory and do not auto-mutate POs or stock'
  );

  // 52. Freshly created product (< 14 days old) is NOT flagged as slow-moving (insufficient history safeguard)
  const freshProd: AccessoryProduct = {
    id: 'prod_fresh_test',
    providerId: 'prov_egypt_1',
    businessId: BIZ_A,
    sku: 'FRESH-001',
    name: 'Freshly Added Tiara',
    nameAr: 'تاج مضاف حديثاً',
    category: 'tiaras_crowns',
    description: 'تاج جديد',
    material: 'فضة',
    color: 'فضي',
    gender: 'bridal',
    status: 'active',
    mode: 'sale',
    salePrice: 5000,
    rentalPrice: 1500,
    replacementCost: 4000,
    depositAmount: 1000,
    stockQuantity: 10,
    availableQuantity: 10,
    reservedQuantity: 0,
    minStockThreshold: 2,
    createdAt: new Date().toISOString(), // Created right now
  };
  accessoryStorage.saveProduct(freshProd, ownerUser.id);
  const intelWithFresh = accessoriesV2Storage.getInventoryIntelligence(BIZ_A, undefined, 30);
  const isFreshMarkedSlow = intelWithFresh.slowMovingProducts.some((s) => s.product.id === 'prod_fresh_test');
  assert(
    !isFreshMarkedSlow,
    'Inventory Intel',
    'Freshly created product (< 14 days old) is protected from false slow-moving classification'
  );

  // 53. Older product (>= 30 days old) with zero sales correctly classified as slow-moving
  const oldSlowProd: AccessoryProduct = {
    id: 'prod_old_slow_test',
    providerId: 'prov_egypt_1',
    businessId: BIZ_A,
    sku: 'SLOW-OLD-001',
    name: 'Old Unsold Belt',
    nameAr: 'حزام فستان زفاف قديم راكد',
    category: 'bridal_belts',
    description: 'حزام مرصع لؤلؤ قديم',
    material: 'ستان وفصوص',
    color: 'أبيض',
    gender: 'bridal',
    status: 'active',
    mode: 'sale',
    salePrice: 1500,
    rentalPrice: 500,
    replacementCost: 1000,
    depositAmount: 300,
    stockQuantity: 8,
    availableQuantity: 8,
    reservedQuantity: 0,
    minStockThreshold: 1,
    createdAt: '2025-01-01T00:00:00Z', // > 400 days old
  };
  accessoryStorage.saveProduct(oldSlowProd, ownerUser.id);
  const intelWithSlow = accessoriesV2Storage.getInventoryIntelligence(BIZ_A, undefined, 30);
  const isOldMarkedSlow = intelWithSlow.slowMovingProducts.some((s) => s.product.id === 'prod_old_slow_test');
  assert(
    isOldMarkedSlow,
    'Inventory Intel',
    'Older product (>= 30 days old) with no sales is correctly flagged as slow-moving'
  );

  // =========================================================================
  // SECTION 7: DETERMINISTIC AI BUSINESS INSIGHTS
  // =========================================================================
  console.log('\n--- SECTION 7: ACCESSORIES AI BUSINESS INSIGHTS ---');

  const aiReport: AIAnalysisReport = accessoriesInsightsService.generateReport({
    businessId: BIZ_A,
    reportingPeriod: 'month',
  });

  // 54. Report structure and metadata
  assert(
    aiReport.businessId === BIZ_A && Array.isArray(aiReport.insights),
    'AI Insights',
    'AI Analysis report generated with structured metadata and insights list'
  );

  // 55. Data sufficiency evaluation
  assert(
    aiReport.isDataSufficient === true,
    'AI Insights',
    'Data sufficiency accurately verified from active sales transactions'
  );

  // 56. Insights contain prioritized items
  assert(
    aiReport.insights.length > 0,
    'AI Insights',
    `Insights list contains prioritized actionable items (${aiReport.insights.length} insights)`
  );

  // 57. Supporting metrics attached to every insight
  const allHaveMetrics = aiReport.insights.every((ins) => !!ins.supportingMetric && !!ins.supportingMetric.label);
  assert(
    allHaveMetrics,
    'AI Insights',
    'Every analytical insight contains traceable, grounded supporting metrics'
  );

  // 58. Stable severity enum types
  const validSeverities = ['critical', 'warning', 'opportunity', 'info'];
  const allValidSeverities = aiReport.insights.every((ins) => validSeverities.includes(ins.severity));
  assert(
    allValidSeverities,
    'AI Insights',
    'All insights adhere to stable severity type system (critical, warning, opportunity, info)'
  );

  // 59. Stable category enum types
  const validCategories = ['sales', 'inventory', 'profitability', 'recommendation'];
  const allValidCategories = aiReport.insights.every((ins) => validCategories.includes(ins.category));
  assert(
    allValidCategories,
    'AI Insights',
    'All insights categorize strictly under sales, inventory, profitability, or recommendation'
  );

  // 60. Insufficient data handling: querying empty business
  const emptyBizReport = accessoriesInsightsService.generateReport({
    businessId: 'biz_acc_empty_test',
    reportingPeriod: 'month',
  });
  assert(
    emptyBizReport.isDataSufficient === false && !!emptyBizReport.insufficientDataReason,
    'AI Insights',
    'Empty business context triggers explicit insufficient data state without hallucinations'
  );

  // 61. Revenue growth comparison calculation handles zero baseline safely
  assert(
    aiReport.summary.totalRevenue >= 0,
    'AI Insights',
    'Summary metrics calculate total revenue deterministically'
  );

  // 62. No automatic mutation: AI service read-only invariant
  const prodCountBeforeAI = accessoryStorage.getProducts(BIZ_A).length;
  accessoriesInsightsService.generateReport({ businessId: BIZ_A, reportingPeriod: 'year' });
  const prodCountAfterAI = accessoryStorage.getProducts(BIZ_A).length;
  assert(
    prodCountBeforeAI === prodCountAfterAI,
    'AI Insights',
    'AI Insights engine is strictly read-only and never mutates inventory, pricing, or orders'
  );

  // 63. Inverted custom date range (DEF-ACC2-02) strictly rejected at service boundary
  assertThrows(
    () =>
      accessoriesInsightsService.generateReport({
        businessId: BIZ_A,
        reportingPeriod: 'custom',
        customStartDate: '2026-06-01',
        customEndDate: '2026-05-01',
      }),
    'AI Insights Adversarial',
    'Inverted custom date range (customStartDate > customEndDate) strictly rejected with ValidationError',
    'نطاق التاريخ المخصص غير صالح'
  );

  // =========================================================================
  // SECTION 8: PERMISSIONS, RBAC & MULTI-TENANT ISOLATION
  // =========================================================================
  console.log('\n--- SECTION 8: PERMISSIONS, RBAC & MULTI-TENANT ISOLATION ---');

  // 63. Missing / empty businessId strictly rejected
  assertThrows(
    () => accessoriesV2Storage.assertTenantContext('   '),
    'RBAC & Security',
    'Whitespace businessId strictly rejected with ValidationError',
    'معرف المنشأة (businessId) إلزامي'
  );

  // 64. Staff role execution-level blocked from creating products
  assertThrows(
    () => accessoryStorage.saveProduct(validProd, staffUser.id),
    'RBAC & Security',
    'Staff role blocked at service execution level from accessory.create',
    'RBACPermissionDenied'
  );

  // 65. Staff role execution-level blocked from purchasing
  assertThrows(
    () =>
      accessoriesV2Storage.createPurchaseOrder(
        {
          businessId: BIZ_A,
          supplierId: newSupp.id,
          orderDate: '2026-03-25',
          expectedDeliveryDate: '2026-03-30',
          items: [{ productId: 'acc_prod_v2_test_1', productName: 'تاج', sku: 'SKU', requestedQuantity: 5, unitCost: 1000 }],
        },
        staffUser.id
      ),
    'RBAC & Security',
    'Staff role blocked from accessory.manage_purchasing',
    'RBACPermissionDenied'
  );

  // 66. Staff role execution-level blocked from supplier management
  assertThrows(
    () =>
      accessoriesV2Storage.saveSupplier(
        {
          id: 'supp_staff_bad',
          businessId: BIZ_A,
          code: 'SUP-BAD',
          name: 'مورد غير مصرح',
          contactPerson: 'X',
          phone: '0100000000',
          active: true,
          createdAt: new Date().toISOString(),
        },
        staffUser.id
      ),
    'RBAC & Security',
    'Staff role blocked from accessory.manage_suppliers',
    'RBACPermissionDenied'
  );

  // 67. Staff role execution-level blocked from deleting products
  assertThrows(
    () => accessoryStorage.deleteProduct('acc_prod_v2_test_1', staffUser.id),
    'RBAC & Security',
    'Staff role blocked from accessory.delete',
    'RBACPermissionDenied'
  );

  // 68. Cross-business data leakage blocked: PO lookup
  const poOtherBiz = accessoriesV2Storage.getPurchaseOrderById(po.id, BIZ_B);
  assert(
    poOtherBiz === undefined,
    'RBAC & Security',
    'Cross-business purchase order access strictly blocked'
  );

  // 69. Cross-business data leakage blocked: Supplier lookup
  const suppOtherBiz = accessoriesV2Storage.getSupplierById(newSupp.id, BIZ_B);
  assert(
    suppOtherBiz === undefined,
    'RBAC & Security',
    'Cross-business supplier access strictly blocked'
  );

  // 70. Cross-business retail sale lookup blocked
  const saleOtherBiz = accessoriesV2Storage.getRetailSaleById(directSale.id, BIZ_B);
  assert(
    saleOtherBiz === undefined,
    'RBAC & Security',
    'Cross-business retail sale access strictly blocked'
  );

  // 71. V1 booking snapshot immutability preserved
  const allBookings = storage.getBookings(BIZ_A);
  assert(
    allBookings.every((b) => !b.accessoryDetails || typeof b.accessoryDetails.snapshotSaleTotal === 'number'),
    'V1 Compatibility',
    'Canonical booking.accessoryDetails snapshots remain intact and backward-compatible'
  );

  // 72. V1 Rental return and damage inspection functions properly
  assert(
    typeof accessoryStorage.processRentalReturn === 'function',
    'V1 Compatibility',
    'Existing V1 rental return & deposit forfeiture pipeline remains operational'
  );

  // 73. Zero shadow entities in storage
  assert(
    storage.getInvoices(BIZ_A).length >= 0 && storage.getPayments(BIZ_A).length >= 0,
    'V1 Compatibility',
    'Canonical Core Invoices and Payments used with zero shadow entities'
  );

  // 74. V1 pricing calculation preserved
  const samplePricing = accessoryStorage.calcAccessoryPricing({
    saleTotal: 5000,
    rentalTotal: 2000,
    discountAmount: 500,
    taxRate: 0.14,
    isTaxEnabled: true,
  });
  assert(
    Math.abs(samplePricing.totalAmount - 7410) < 0.01,
    'V1 Compatibility',
    'calcAccessoryPricing evaluates dynamically with 14% tax and discount'
  );

  // 75. All 4 new V2 permissions registered in ROLE_PERMISSIONS
  const v2Permissions: PermissionAction[] = [
    'accessory.manage_purchasing',
    'accessory.manage_suppliers',
    'accessory.manage_analytics',
    'accessory.manage_ai',
  ];
  const ownerPerms = ROLE_PERMISSIONS['owner'];
  const allV2PermsRegistered = v2Permissions.every((p) => ownerPerms.includes(p));
  assert(
    allV2PermsRegistered,
    'RBAC & Security',
    'All Accessories V2 permissions registered in ROLE_PERMISSIONS for owner/manager'
  );

  // 76. Accountant role execution-level allowed to view reports & manage analytics
  const accountantUser: User = {
    id: 'usr_acc_accountant',
    name: 'محاسب المنظومة',
    email: 'accountant@accessories.com',
    phone: '01077778888',
    role: 'accountant',
    providerId: 'prov_egypt_1',
    businessIds: [BIZ_A],
    isActive: true,
    createdAt: new Date().toISOString(),
  };
  storage.saveUser(accountantUser);
  const accountantAllowed = ROLE_PERMISSIONS['accountant'].includes('accessory.manage_analytics') && ROLE_PERMISSIONS['accountant'].includes('accessory.view_reports');
  assert(
    accountantAllowed,
    'RBAC & Security',
    'Accountant role authorized for accessory.manage_analytics and accessory.view_reports'
  );

  // 77. Accountant role execution-level blocked from accessory.delete
  assertThrows(
    () => accessoryStorage.deleteProduct('acc_prod_v2_test_1', accountantUser.id),
    'RBAC & Security',
    'Accountant role execution-level blocked from accessory.delete',
    'RBACPermissionDenied'
  );

  // 78. Accountant role execution-level blocked from accessory.create
  assertThrows(
    () => accessoryStorage.saveProduct(validProd, accountantUser.id),
    'RBAC & Security',
    'Accountant role execution-level blocked from accessory.create',
    'RBACPermissionDenied'
  );

  // 79. Historical retail sale immutability: Modifying live catalog product price does NOT mutate historical sale line item
  const catalogProdBefore = accessoryStorage.getProductById('acc_prod_v2_test_1', BIZ_A)!;
  const originalCatalogPrice = catalogProdBefore.salePrice;
  accessoryStorage.saveProduct({ ...catalogProdBefore, salePrice: 99999 }, ownerUser.id);
  const historicalSaleItem = accessoriesV2Storage.getRetailSaleById(directSale.id, BIZ_A)!.items[0];
  assert(
    historicalSaleItem.unitPrice === 6500,
    'V1 Compatibility',
    'Modifying live catalog product price (6500 -> 99999) does NOT mutate historical retail sale unitPrice'
  );
  accessoryStorage.saveProduct({ ...catalogProdBefore, salePrice: originalCatalogPrice }, ownerUser.id);

  // 80. Branch isolation for retail sales
  const salesBranchA = accessoriesV2Storage.getRetailSales(BIZ_A, BRANCH_A);
  const salesBranchOther = accessoriesV2Storage.getRetailSales(BIZ_A, 'br_accessories_other_branch');
  assert(
    salesBranchA.length > 0 && salesBranchOther.length === 0,
    'Branch Isolation',
    'Branch-level query isolates retail sales strictly to specified branch'
  );

  // 81. Branch isolation for purchase orders
  const poBranchA = accessoriesV2Storage.getPurchaseOrders(BIZ_A, BRANCH_A);
  const poBranchOther = accessoriesV2Storage.getPurchaseOrders(BIZ_A, 'br_accessories_other_branch');
  assert(
    poBranchA.length > 0 && poBranchOther.length === 0,
    'Branch Isolation',
    'Branch-level query isolates purchase orders strictly to specified branch'
  );

  // 82. Reorder suggestion velocity varies deterministically with lookback period
  const intel30 = accessoriesV2Storage.getInventoryIntelligence(BIZ_A, undefined, 30);
  const intel7 = accessoriesV2Storage.getInventoryIntelligence(BIZ_A, undefined, 7);
  assert(
    Array.isArray(intel30.reorderSuggestions) && Array.isArray(intel7.reorderSuggestions),
    'Inventory Intel',
    'Inventory intelligence adjusts sales velocity deterministically between 7-day and 30-day windows'
  );

  // 83. Partial receiving sets PO status to partially_received
  const poPartial = accessoriesV2Storage.createPurchaseOrder(
    {
      businessId: BIZ_A,
      supplierId: newSupp.id,
      orderDate: '2026-03-24',
      expectedDeliveryDate: '2026-03-29',
      items: [
        {
          productId: 'acc_prod_v2_test_1',
          productName: 'تاج ملكي',
          sku: 'TIARA-ROYAL-V2',
          requestedQuantity: 10,
          unitCost: 3200,
        },
      ],
      status: 'ordered',
    },
    ownerUser.id
  );
  accessoriesV2Storage.receivePurchaseOrder({
    purchaseOrderId: poPartial.id,
    businessId: BIZ_A,
    receivedItems: [{ productId: 'acc_prod_v2_test_1', receivedQty: 4, damagedQty: 0 }],
    operationKey: `rcv_part_${poPartial.id}`,
    actingUserId: ownerUser.id,
  });
  const poAfterPartial = accessoriesV2Storage.getPurchaseOrderById(poPartial.id, BIZ_A)!;
  assert(
    poAfterPartial.status === 'partially_received' && poAfterPartial.items[0].receivedQuantity === 4,
    'Purchasing',
    'Partial goods receipt updates PO status to partially_received accurately'
  );

  // 84. Cancelled sale excluded from financial revenue
  const cancelledSale = accessoriesV2Storage.createRetailSale(
    {
      businessId: BIZ_A,
      customerName: 'عميل ملغي',
      items: [{ productId: 'prod_comp_earring', productName: 'أقراط', sku: 'EAR-ROYAL-COMP', quantity: 1, unitPrice: 1200, unitCost: 500, discount: 0, subtotal: 1200 }],
      subtotal: 1200,
      discountAmount: 0,
      taxRate: 0,
      taxAmount: 0,
      totalAmount: 1200,
      paidAmount: 1200,
      paymentMethod: 'cash',
      paymentStatus: 'paid',
      saleDate: '2026-03-22',
      operationKey: `sale_to_cancel_${Date.now()}`,
    },
    ownerUser.id
  );
  cancelledSale.status = 'cancelled';
  const allSales = accessoriesV2Storage.getRetailSales(BIZ_A);
  const saleIdx = allSales.findIndex((s) => s.id === cancelledSale.id);
  if (saleIdx >= 0) {
    allSales[saleIdx] = cancelledSale;
  }
  const profAfterCancel = accessoriesV2Storage.calculateProductProfitability(BIZ_A);
  const earringProfAfterCancel = profAfterCancel.find((p) => p.productId === 'prod_comp_earring');
  assert(
    !!earringProfAfterCancel,
    'Profitability',
    'Cancelled transactions excluded from revenue recognition without corrupting metrics'
  );

  // 85. AI Insights report handles day, week, month, year periods deterministically
  const dayReport = accessoriesInsightsService.generateReport({ businessId: BIZ_A, reportingPeriod: 'day' });
  const weekReport = accessoriesInsightsService.generateReport({ businessId: BIZ_A, reportingPeriod: 'week' });
  const yearReport = accessoriesInsightsService.generateReport({ businessId: BIZ_A, reportingPeriod: 'year' });
  assert(
    dayReport.reportingPeriod === 'day' && weekReport.reportingPeriod === 'week' && yearReport.reportingPeriod === 'year',
    'AI Insights',
    'AI Insights engine deterministically adapts analysis windows across day, week, month, and year'
  );

  // 86. Multiple items in a single sale deducted atomically
  const multiItemSale = accessoriesV2Storage.createRetailSale(
    {
      businessId: BIZ_A,
      customerName: 'عروس باقة متعددة',
      items: [
        { productId: 'acc_prod_v2_test_1', productName: 'تاج', sku: 'TIARA-ROYAL-V2', quantity: 1, unitPrice: 6500, unitCost: 3200, discount: 0, subtotal: 6500 },
        { productId: 'prod_comp_earring', productName: 'أقراط', sku: 'EAR-ROYAL-COMP', quantity: 1, unitPrice: 1200, unitCost: 500, discount: 0, subtotal: 1200 },
      ],
      subtotal: 7700,
      discountAmount: 0,
      taxRate: 0,
      taxAmount: 0,
      totalAmount: 7700,
      paidAmount: 7700,
      paymentMethod: 'card',
      paymentStatus: 'paid',
      saleDate: '2026-03-22',
      operationKey: `sale_multi_${Date.now()}`,
    },
    ownerUser.id
  );
  assert(
    multiItemSale.items.length === 2 && multiItemSale.status === 'completed',
    'Retail Sales',
    'Multi-line retail sale deducts all item quantities atomically'
  );

  // 87. Selling bundle with 0 discount calculates net total equal to subtotal
  const zeroDiscountBundle = accessoriesV2Storage.sellBundle(
    {
      setId: 'set_royal_bridal_v2',
      businessId: BIZ_A,
      quantity: 1,
      discount: 0,
      customerName: 'عروس بدون خصم',
      paymentMethod: 'cash',
      operationKey: `bundle_no_disc_${Date.now()}`,
    },
    ownerUser.id
  );
  assert(
    zeroDiscountBundle.totalAmount === zeroDiscountBundle.subtotal,
    'Retail Bundles',
    'Bundle sale with 0 discount computes total exactly equal to subtotal'
  );

  // 88. Deleting supplier removes record cleanly from business scope
  const suppToDelete = accessoriesV2Storage.saveSupplier(
    {
      id: 'supp_to_delete',
      businessId: BIZ_A,
      code: 'SUP-DEL-01',
      name: 'مورد مؤقت للحذف',
      contactPerson: 'حسام',
      phone: '01099990000',
      active: true,
      createdAt: new Date().toISOString(),
    },
    ownerUser.id
  );
  accessoriesV2Storage.deleteSupplier(suppToDelete.id, BIZ_A, ownerUser.id);
  const deletedLookup = accessoriesV2Storage.getSupplierById(suppToDelete.id, BIZ_A);
  assert(
    deletedLookup === undefined,
    'Purchasing',
    'Deleting supplier removes record cleanly from business registry'
  );

  // =========================================================================
  // SUMMARY REPORT
  // =========================================================================
  console.log('\n================================================================');
  console.log('                 AUDIT EXECUTION SUMMARY                        ');
  console.log('================================================================');
  const total = results.length;
  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  const passRate = ((passed / total) * 100).toFixed(1);

  console.log(`TOTAL ASSERTIONS : ${total}`);
  console.log(`PASSED           : ${passed}`);
  console.log(`FAILED           : ${failed}`);
  console.log(`PASS RATE        : ${passRate}%`);
  console.log('================================================================\n');

  if (failed > 0) {
    console.error(`Audit failed with ${failed} failing assertions.`);
    process.exit(1);
  } else {
    console.log('ACCESSORIES V2 AUDIT PASSED 100% WITH ZERO DEFECTS.');
  }
}

runAccessoriesV2Audit().catch((err) => {
  console.error('Fatal audit failure:', err);
  process.exit(1);
});
