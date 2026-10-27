/**
 * Your Day Partner ERP — Accessories V2 Types
 * Bridal Accessories Retail ERP Expansion + Lightweight AI Business Insights
 */

export interface AccessorySupplier {
  id: string;
  businessId: string;
  branchId?: string;
  name: string;
  nameAr?: string;
  code: string;
  contactPerson: string;
  phone: string;
  email?: string;
  address?: string;
  taxNumber?: string;
  paymentTerms?: string;
  rating?: number; // 1-5 scale
  notes?: string;
  active: boolean;
  createdAt: string;
  updatedAt?: string;
}

export type AccessoryPOStatus =
  | 'draft'
  | 'ordered'
  | 'partially_received'
  | 'received'
  | 'cancelled';

export interface AccessoryPOItem {
  id: string;
  productId: string;
  variantId?: string;
  productName: string;
  sku: string;
  requestedQuantity: number;
  receivedQuantity: number;
  damagedQuantity: number;
  unitCost: number;
  subtotal: number;
}

export interface AccessoryPurchaseOrder {
  id: string;
  businessId: string;
  branchId?: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  status: AccessoryPOStatus;
  orderDate: string; // YYYY-MM-DD
  expectedDeliveryDate: string; // YYYY-MM-DD
  actualDeliveryDate?: string; // YYYY-MM-DD
  items: AccessoryPOItem[];
  subtotal: number;
  taxRate: number; // e.g. 0.14
  taxAmount: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  paymentStatus: 'unpaid' | 'partial' | 'paid';
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AccessoryPurchaseReturn {
  id: string;
  businessId: string;
  branchId?: string;
  returnNumber: string;
  purchaseOrderId: string;
  supplierId: string;
  returnDate: string;
  items: Array<{
    productId: string;
    productName: string;
    quantity: number;
    unitCost: number;
    reason: string;
  }>;
  totalRefundAmount: number;
  status: 'completed' | 'cancelled';
  operationKey?: string;
  createdAt: string;
}

export interface AccessorySaleItem {
  productId: string;
  variantId?: string;
  productName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  unitCost: number;
  discount: number;
  subtotal: number;
  isBundle?: boolean;
  bundleId?: string;
  bundleComponents?: Array<{
    productId: string;
    quantity: number;
  }>;
}

export interface AccessoryRetailSale {
  id: string;
  businessId: string;
  branchId?: string;
  saleNumber: string;
  customerId?: string;
  customerName: string;
  customerPhone?: string;
  items: AccessorySaleItem[];
  subtotal: number;
  discountAmount: number;
  discountReason?: string;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  paymentMethod: 'cash' | 'card' | 'transfer';
  paymentStatus: 'paid' | 'partial' | 'unpaid';
  status: 'completed' | 'refunded' | 'partially_refunded' | 'cancelled';
  saleDate: string; // YYYY-MM-DD
  invoiceId?: string;
  paymentId?: string;
  notes?: string;
  operationKey?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AccessorySaleReturnItem {
  productId: string;
  productName: string;
  quantity: number;
  refundUnitPrice: number;
  condition: 'sellable' | 'damaged' | 'unsellable';
  refundSubtotal: number;
}

export interface AccessorySaleReturn {
  id: string;
  businessId: string;
  branchId?: string;
  returnNumber: string;
  saleId: string;
  saleNumber: string;
  returnDate: string;
  items: AccessorySaleReturnItem[];
  totalRefundAmount: number;
  reason: string;
  restockedItemsCount: number;
  damagedItemsCount: number;
  status: 'completed' | 'cancelled';
  operationKey?: string;
  createdAt: string;
}

export interface ProductProfitabilityMetric {
  productId: string;
  productName: string;
  category: string;
  sku: string;
  unitsSold: number;
  grossRevenue: number;
  discountsGiven: number;
  returnsAmount: number;
  netSalesRevenue: number;
  cogs: number;
  grossProfit: number;
  grossMarginPercentage: number;
  isCostEstimated: boolean;
}

export interface CategoryProfitabilityMetric {
  category: string;
  categoryNameAr: string;
  unitsSold: number;
  netRevenue: number;
  cogs: number;
  grossProfit: number;
  grossMarginPercentage: number;
}

export interface RetailFinancialSummary {
  dateRange: {
    startDate: string;
    endDate: string;
  };
  grossSales: number;
  discountsTotal: number;
  returnsTotal: number;
  netSalesRevenue: number;
  totalCogs: number;
  grossProfit: number;
  grossMarginPercentage: number;
  salesTransactionsCount: number;
  unitsSoldCount: number;
}

export interface ReorderSuggestion {
  productId: string;
  productName: string;
  sku: string;
  category: string;
  currentStock: number;
  availableStock: number;
  minStockThreshold: number;
  suggestedReorderQuantity: number;
  safetyStock: number;
  salesVelocityPerDay: number;
  supplierLeadTimeDays: number;
  preferredSupplierId?: string;
  preferredSupplierName?: string;
  urgency: 'critical' | 'warning' | 'normal';
  reason: string;
  isDataSufficient: boolean;
}

export type InsightCategory =
  | 'sales'
  | 'inventory'
  | 'profitability'
  | 'recommendation';

export type InsightSeverity = 'critical' | 'warning' | 'opportunity' | 'info';

export interface AccessoriesInsightItem {
  id: string;
  category: InsightCategory;
  severity: InsightSeverity;
  title: string;
  description: string;
  supportingMetric: {
    label: string;
    value: string | number;
    changePercentage?: number;
    baseline?: string | number;
  };
  recommendation?: string;
  actionLabel?: string;
  actionTargetView?: string;
}

export interface AIAnalysisReport {
  businessId: string;
  generatedAt: string;
  reportingPeriod: 'day' | 'week' | 'month' | 'year' | 'custom';
  dateRange: {
    startDate: string;
    endDate: string;
  };
  comparisonDateRange: {
    startDate: string;
    endDate: string;
  };
  isDataSufficient: boolean;
  insufficientDataReason?: string;
  summary: {
    totalRevenue: number;
    revenueGrowthPct?: number;
    grossProfit: number;
    grossMarginPct: number;
    lowStockItemsCount: number;
    slowMovingItemsCount: number;
  };
  insights: AccessoriesInsightItem[];
}
