/**
 * Your Day Partner ERP — Accessories AI Business Insights Service
 * Lightweight, deterministic, local rule-based analytical assistant
 * Reads module data and generates prioritized, grounded Arabic business insights.
 */

import {
  AIAnalysisReport,
  AccessoriesInsightItem,
  ProductProfitabilityMetric,
} from '../types/v2';
import { accessoriesV2Storage } from './accessoriesV2Storage';
import { accessoryStorage } from './accessoryStorage';

export class AccessoriesInsightsService {
  /**
   * Generates a comprehensive, evidence-based AI business analysis report
   */
  public generateReport(params: {
    businessId: string;
    branchId?: string;
    reportingPeriod?: 'day' | 'week' | 'month' | 'year' | 'custom';
    customStartDate?: string;
    customEndDate?: string;
  }): AIAnalysisReport {
    const validBizId = accessoriesV2Storage.assertTenantContext(params.businessId);
    const period = params.reportingPeriod || 'month';

    const { currentRange, comparisonRange, durationDays } = this.calculateDateRanges(
      period,
      params.customStartDate,
      params.customEndDate
    );

    // 1. Fetch current and comparison financial metrics
    const currentSummary = accessoriesV2Storage.getRetailFinancialSummary(validBizId, params.branchId, currentRange);
    const comparisonSummary = accessoriesV2Storage.getRetailFinancialSummary(validBizId, params.branchId, comparisonRange);

    const currentProdMetrics = accessoriesV2Storage.calculateProductProfitability(validBizId, params.branchId, currentRange);
    const currentCatMetrics = accessoriesV2Storage.calculateCategoryProfitability(validBizId, params.branchId, currentRange);
    const inventoryIntel = accessoriesV2Storage.getInventoryIntelligence(validBizId, params.branchId, durationDays);

    // 2. Data sufficiency check
    const totalSalesTransactions = currentSummary.salesTransactionsCount;
    const allProducts = accessoryStorage.getProducts(validBizId, params.branchId);

    const isDataSufficient = allProducts.length > 0 && totalSalesTransactions >= 1;
    let insufficientDataReason: string | undefined = undefined;

    if (!isDataSufficient) {
      insufficientDataReason =
        allProducts.length === 0
          ? 'لا توجد منتجات مسجلة في كتالوج الإكسسوارات حتى الآن.'
          : 'عدد المعاملات المسجلة خلال الفترة المحددة غير كافٍ لإجراء تحليل إحصائي موثوق.';
    }

    // 3. Compute revenue growth safely (avoiding NaN or division by zero)
    let revenueGrowthPct: number | undefined = undefined;
    if (comparisonSummary.netSalesRevenue > 0) {
      const diff = currentSummary.netSalesRevenue - comparisonSummary.netSalesRevenue;
      revenueGrowthPct = Math.round((diff / comparisonSummary.netSalesRevenue) * 1000) / 10;
    } else if (currentSummary.netSalesRevenue > 0 && comparisonSummary.netSalesRevenue === 0) {
      revenueGrowthPct = 100; // First recorded sales period
    }

    // 4. Generate structured, prioritized insights
    const insights: AccessoriesInsightItem[] = [];

    if (isDataSufficient) {
      // --- A. SALES INSIGHTS ---
      this.addSalesInsights(insights, currentProdMetrics, currentCatMetrics, revenueGrowthPct, comparisonSummary, currentSummary);

      // --- B. INVENTORY INSIGHTS ---
      this.addInventoryInsights(insights, inventoryIntel);

      // --- C. PROFITABILITY INSIGHTS ---
      this.addProfitabilityInsights(insights, currentProdMetrics, currentSummary);

      // --- D. ACTIONABLE RECOMMENDATIONS ---
      this.addActionableRecommendations(insights, currentProdMetrics, inventoryIntel, currentSummary);
    } else {
      // Provide guidance state
      insights.push({
        id: 'ins_insufficient_data',
        category: 'recommendation',
        severity: 'info',
        title: 'البيانات الحالية قيد التجميع',
        description: 'سيبدأ المحرك التحليلي بتقديم تقارير دقيقة ومقارنات فترة بفترة بمجرد تسجيل مبيعات إضافية في المنظومة.',
        supportingMetric: {
          label: 'عدد المعاملات في الفترة',
          value: `${totalSalesTransactions} معاملة`,
          baseline: 'الحد الأدنى المطلوب: 2 معاملة',
        },
        recommendation: 'سجل عمليات البيع والتوريد اليومية لتمكين الرادار الذكي من احتساب معدلات سرعة دوران الأصناف بدقة.',
        actionLabel: 'تسجيل بيع جديد',
        actionTargetView: 'accessory_products',
      });
    }

    return {
      businessId: validBizId,
      generatedAt: new Date().toISOString(),
      reportingPeriod: period,
      dateRange: currentRange,
      comparisonDateRange: comparisonRange,
      isDataSufficient,
      insufficientDataReason,
      summary: {
        totalRevenue: currentSummary.netSalesRevenue,
        revenueGrowthPct,
        grossProfit: currentSummary.grossProfit,
        grossMarginPct: currentSummary.grossMarginPercentage,
        lowStockItemsCount: inventoryIntel.lowStockProducts.length + inventoryIntel.outOfStockProducts.length,
        slowMovingItemsCount: inventoryIntel.slowMovingProducts.length,
      },
      insights,
    };
  }

  private addSalesInsights(
    insights: AccessoriesInsightItem[],
    prodMetrics: ProductProfitabilityMetric[],
    catMetrics: any[],
    growthPct: number | undefined,
    compSummary: any,
    currSummary: any
  ): void {
    // Top selling product by revenue
    const sortedByRevenue = [...prodMetrics].sort((a, b) => b.netSalesRevenue - a.netSalesRevenue);
    const topRevenue = sortedByRevenue[0];

    if (topRevenue && topRevenue.netSalesRevenue > 0) {
      const shareOfTotal =
        currSummary.netSalesRevenue > 0
          ? Math.round((topRevenue.netSalesRevenue / currSummary.netSalesRevenue) * 100)
          : 0;

      insights.push({
        id: 'ins_top_seller_rev',
        category: 'sales',
        severity: 'opportunity',
        title: `الصنف الأكثر مساهمة في الإيرادات: ${topRevenue.productName}`,
        description: `حقق الصنف إيرادات صافية بقيمة ${topRevenue.netSalesRevenue.toLocaleString()} ج.م من بيع ${topRevenue.unitsSold} قطعة، مستحوذاً على ${shareOfTotal}% من إجمالي مبيعات الفترة.`,
        supportingMetric: {
          label: 'صافي مبيعات الصنف',
          value: `${topRevenue.netSalesRevenue.toLocaleString()} ج.م`,
          changePercentage: shareOfTotal,
          baseline: `إجمالي المبيعات: ${currSummary.netSalesRevenue.toLocaleString()} ج.م`,
        },
        recommendation: 'احرص على تأمين رصيد احتياطي دائم من هذا الصنف مع المورد لتجنب نفاد المخزون في عطلات نهاية الأسبوع.',
        actionLabel: 'عرض المخزون',
        actionTargetView: 'accessory_inventory',
      });
    }

    // Revenue Growth / Trend insight
    if (growthPct !== undefined) {
      const isPositive = growthPct >= 0;
      insights.push({
        id: 'ins_period_growth',
        category: 'sales',
        severity: isPositive ? 'opportunity' : 'warning',
        title: isPositive ? `نمو في المبيعات بنسبة +${growthPct}%` : `تراجع في المبيعات بنسبة ${growthPct}%`,
        description: isPositive
          ? `ارتفع صافي المبيعات إلى ${currSummary.netSalesRevenue.toLocaleString()} ج.م مقارنة بـ ${compSummary.netSalesRevenue.toLocaleString()} ج.م في الفترة المماثلة السابقة.`
          : `انخفض صافي المبيعات إلى ${currSummary.netSalesRevenue.toLocaleString()} ج.م مقارنة بـ ${compSummary.netSalesRevenue.toLocaleString()} ج.م في الفترة السابقة.`,
        supportingMetric: {
          label: 'نسبة التغير مقارنة بالفترة السابقة',
          value: `${isPositive ? '+' : ''}${growthPct}%`,
          changePercentage: growthPct,
          baseline: `${compSummary.netSalesRevenue.toLocaleString()} ج.م`,
        },
        recommendation: isPositive
          ? 'استمر في تعزيز العروض الترويجية للأطقم الأكثر طلباً واستثمر السيولة في توسيع تشكيلة التيجان الرائجة.'
          : 'راجع باقات الأسعار ونشط قنوات التواصل وعروض الحزم لتعويض انخفاض الإقبال.',
      });
    }

    // Top Category
    const sortedCats = [...catMetrics].sort((a, b) => b.netRevenue - a.netRevenue);
    if (sortedCats.length > 0 && sortedCats[0].netRevenue > 0) {
      const topCat = sortedCats[0];
      insights.push({
        id: 'ins_top_category',
        category: 'sales',
        severity: 'info',
        title: `القسم الأكثر نشاطاً: ${topCat.categoryNameAr}`,
        description: `تصدر قسم (${topCat.categoryNameAr}) قائمة الأقسام بمبيعات بلغت ${topCat.netRevenue.toLocaleString()} ج.م وهوامش ربح إجمالية بلغت ${topCat.grossMarginPercentage}%.`,
        supportingMetric: {
          label: 'إيراد القسم',
          value: `${topCat.netRevenue.toLocaleString()} ج.م`,
          baseline: `عدد القطع: ${topCat.unitsSold}`,
        },
      });
    }
  }

  private addInventoryInsights(
    insights: AccessoriesInsightItem[],
    intel: {
      lowStockProducts: any[];
      outOfStockProducts: any[];
      slowMovingProducts: any[];
      reorderSuggestions: any[];
    }
  ): void {
    // Out of stock critical alert
    if (intel.outOfStockProducts.length > 0) {
      const count = intel.outOfStockProducts.length;
      const names = intel.outOfStockProducts.slice(0, 3).map((p) => p.nameAr || p.name).join('، ');
      insights.push({
        id: 'ins_out_of_stock_critical',
        category: 'inventory',
        severity: 'critical',
        title: `تنبيه عاجل: ${count} أصناف نفدت بالكامل من المخزون`,
        description: `هناك أصناف نفدت كمياتها المتاحة بالكامل (${names}${count > 3 ? ` و${count - 3} أصناف أخرى` : ''})، مما يعرض النشاط لفقدان مبيعات مباشرة.`,
        supportingMetric: {
          label: 'الأصناف المنتهية',
          value: `${count} أصناف`,
          baseline: 'الهدف: 0 أصناف',
        },
        recommendation: 'قم بإنشاء أمر شراء عاجل من خلال شاشة المشتريات لتوريد الدفعات الجديدة وتغطية طلبات العرائس.',
        actionLabel: 'إنشاء أمر شراء',
        actionTargetView: 'accessory_purchasing',
      });
    }

    // Low stock warning
    if (intel.lowStockProducts.length > 0) {
      const count = intel.lowStockProducts.length;
      insights.push({
        id: 'ins_low_stock_warning',
        category: 'inventory',
        severity: 'warning',
        title: `${count} أصناف اقتربت من حد الأمان وإعادة الطلب`,
        description: `الرصيد المتاح لهذه الأصناف يوشك على النفاد ولم يتبق سوى كميات الحد الأدنى المحددة في النظام.`,
        supportingMetric: {
          label: 'أصناف تحت حد الأمان',
          value: `${count} صنف`,
        },
        recommendation: 'راجع مقترحات إعادة الطلب الآلية لتفادي نفاد المخزون قبل حلول مواسم ذروة الزفاف.',
        actionLabel: 'مراجعة مقترحات الطلب',
        actionTargetView: 'accessory_inventory',
      });
    }

    // Slow moving alert
    if (intel.slowMovingProducts.length > 0) {
      const count = intel.slowMovingProducts.length;
      const names = intel.slowMovingProducts.slice(0, 2).map((s) => s.product.nameAr || s.product.name).join('، ');
      insights.push({
        id: 'ins_slow_moving',
        category: 'inventory',
        severity: 'warning',
        title: `${count} أصناف راكدة تتطلب مراجعة تنشيطية`,
        description: `تم رصد أصناف (${names}${count > 2 ? ` وغيرها` : ''}) مسجلة منذ أكثر من 30 يوماً مع تدني واضح في المبيعات، مما يؤدي إلى تجميد السيولة في المخزن.`,
        supportingMetric: {
          label: 'الأصناف الراكدة',
          value: `${count} صنف`,
        },
        recommendation: 'لا تقم بطلب كميات إضافية من هذه الأصناف واقترح إدراجها ضمن باقات مخفضة أو حزم هدايا لتسريع تسييلها.',
        actionLabel: 'فحص المخزون الراكد',
        actionTargetView: 'accessory_inventory',
      });
    }
  }

  private addProfitabilityInsights(
    insights: AccessoriesInsightItem[],
    prodMetrics: ProductProfitabilityMetric[],
    summary: any
  ): void {
    // Highest profit product
    const sortedByProfit = [...prodMetrics].sort((a, b) => b.grossProfit - a.grossProfit);
    const topProfit = sortedByProfit[0];

    if (topProfit && topProfit.grossProfit > 0) {
      insights.push({
        id: 'ins_highest_gross_profit',
        category: 'profitability',
        severity: 'opportunity',
        title: `الأعلى ربحية: ${topProfit.productName}`,
        description: `حقق هذا الصنف إجمالي ربح قدره ${topProfit.grossProfit.toLocaleString()} ج.م بهامش ربح مرتفع بلغ ${topProfit.grossMarginPercentage}%.`,
        supportingMetric: {
          label: 'مجمل الربح',
          value: `${topProfit.grossProfit.toLocaleString()} ج.م`,
          baseline: `هامش الربح: ${topProfit.grossMarginPercentage}%`,
        },
      });
    }

    // Low margin warnings (< 25%)
    const lowMarginItems = prodMetrics.filter((m) => m.unitsSold > 0 && m.grossMarginPercentage < 25 && m.grossMarginPercentage >= 0);
    if (lowMarginItems.length > 0) {
      const worst = lowMarginItems.sort((a, b) => a.grossMarginPercentage - b.grossMarginPercentage)[0];
      insights.push({
        id: 'ins_low_margin_warning',
        category: 'profitability',
        severity: 'warning',
        title: `تنبيه هامش ربح منخفض: ${worst.productName}`,
        description: `هامش الربح للصنف هو ${worst.grossMarginPercentage}% فقط، وهو أقل من المتوسط المستهدف لمعروضات التجزئة في مصر (35%-50%).`,
        supportingMetric: {
          label: 'هامش الربح الحالي',
          value: `${worst.grossMarginPercentage}%`,
          baseline: 'المتوسط المستهدف: 35%',
        },
        recommendation: 'راجع تكلفة الشراء من المورد أو ارفع سعر البيع بما يتماشى مع ارتفاع أسعار الفضة والزركون المستورد.',
      });
    }

    // Excessive discount check
    if (summary.discountsTotal > 0 && summary.grossSales > 0) {
      const discountRatio = Math.round((summary.discountsTotal / summary.grossSales) * 100);
      if (discountRatio > 15) {
        insights.push({
          id: 'ins_high_discount_ratio',
          category: 'profitability',
          severity: 'warning',
          title: `نسبة الخصومات مرتفعة (${discountRatio}% من إجمالي المبيعات)`,
          description: `بلغت الخصومات الممنوحة للعملاء ${summary.discountsTotal.toLocaleString()} ج.م، مما أثر بشكل ملحوظ على هوامش الأرباح النهائية.`,
          supportingMetric: {
            label: 'إجمالي الخصومات',
            value: `${summary.discountsTotal.toLocaleString()} ج.م`,
            baseline: `نسبة الخصم: ${discountRatio}%`,
          },
          recommendation: 'حدد سقفاً لصلاحيات الخصم المباشر لموظفي الصالة ولا تتجاوز 10% إلا بموافقة المدير.',
        });
      }
    }
  }

  private addActionableRecommendations(
    insights: AccessoriesInsightItem[],
    prodMetrics: ProductProfitabilityMetric[],
    intel: any,
    summary: any
  ): void {
    // Strategic recommendation based on reorder quantity
    if (intel.reorderSuggestions.length > 0) {
      const totalSuggestedUnits = intel.reorderSuggestions.reduce((acc: number, r: any) => acc + r.suggestedReorderQuantity, 0);
      insights.push({
        id: 'ins_reorder_recommendation',
        category: 'recommendation',
        severity: 'info',
        title: `توصية توريد: مراجعة طلب ${totalSuggestedUnits} قطعة للأصناف المطلوبة`,
        description: `يقترح النظام إصدار أوامر شراء مجدولة لتغطية احتياجات ${intel.reorderSuggestions.length} أصناف أساسية قبل ذروة نهاية الأسبوع.`,
        supportingMetric: {
          label: 'إجمالي القطع المقترحة',
          value: `${totalSuggestedUnits} قطعة`,
        },
        recommendation: 'افتح شاشة إدارة المشتريات لاختيار المورد الأنسب بناء على سجلات الأسعار السابقة.',
        actionLabel: 'الانتقال إلى المشتريات',
        actionTargetView: 'accessory_purchasing',
      });
    }
  }

  /**
   * Safe date range and comparison range helper
   */
  private calculateDateRanges(
    period: 'day' | 'week' | 'month' | 'year' | 'custom',
    customStart?: string,
    customEnd?: string
  ): {
    currentRange: { startDate: string; endDate: string };
    comparisonRange: { startDate: string; endDate: string };
    durationDays: number;
  } {
    const today = new Date();
    let currentStart = new Date();
    let durationDays = 30;

    if (period === 'day') {
      durationDays = 1;
      currentStart = new Date(today);
    } else if (period === 'week') {
      durationDays = 7;
      currentStart.setDate(today.getDate() - 7);
    } else if (period === 'month') {
      durationDays = 30;
      currentStart.setDate(today.getDate() - 30);
    } else if (period === 'year') {
      durationDays = 365;
      currentStart.setDate(today.getDate() - 365);
    } else if (period === 'custom' && customStart && customEnd) {
      if (customStart > customEnd) {
        throw new Error(
          `[ValidationError] نطاق التاريخ المخصص غير صالح: تاريخ البداية (${customStart}) يجب أن يكون سابقاً أو مساوياً لتاريخ النهاية (${customEnd}).`
        );
      }
      const s = new Date(customStart);
      const e = new Date(customEnd);
      durationDays = Math.max(1, Math.floor((e.getTime() - s.getTime()) / (1000 * 3600 * 24)));
      currentStart = s;
    }

    const currentStartStr = currentStart.toISOString().split('T')[0];
    const currentEndStr = (period === 'custom' && customEnd) ? customEnd : today.toISOString().split('T')[0];

    // Compute previous period of identical duration
    const compEnd = new Date(currentStart);
    compEnd.setDate(compEnd.getDate() - 1);
    const compStart = new Date(compEnd);
    compStart.setDate(compStart.getDate() - durationDays);

    return {
      currentRange: { startDate: currentStartStr, endDate: currentEndStr },
      comparisonRange: {
        startDate: compStart.toISOString().split('T')[0],
        endDate: compEnd.toISOString().split('T')[0],
      },
      durationDays,
    };
  }
}

export const accessoriesInsightsService = new AccessoriesInsightsService();
