/**
 * Your Day Partner — Money & Currency Utilities
 * Invariant: All internal monetary math uses INTEGER PIASTRES (قرش).
 * 1 EGP = 100 Piastres. No floating-point arithmetic for currency.
 */

export interface MoneyBreakdown {
  netPiastres: number;
  vatPiastres: number;
  grossPiastres: number;
  depositPiastres: number;
  remainderPiastres: number;
  commissionPiastres: number; // 3% of gross, applicable only to marketplace
}

export const Money = {
  /**
   * Convert EGP (decimal or integer number/string) to Integer Piastres
   * 120.50 EGP -> 12050 Piastres
   */
  toPiastres(egp: number | string | null | undefined): number {
    if (egp === null || egp === undefined) return 0;
    const num = typeof egp === 'string' ? parseFloat(egp.replace(/[^0-9.-]/g, '')) : egp;
    if (isNaN(num)) return 0;
    return Math.round(num * 100);
  },

  /**
   * Convert Integer Piastres to decimal EGP
   * 12050 Piastres -> 120.50 EGP
   */
  toEgp(piastres: number | null | undefined): number {
    if (piastres === null || piastres === undefined || isNaN(piastres)) return 0;
    return piastres / 100;
  },

  /**
   * Format Piastres as localized Egyptian currency string
   * e.g., "120,500.00 ج.م"
   */
  formatEgp(
    piastres: number | null | undefined,
    options?: { showCurrency?: boolean; includeDecimals?: boolean }
  ): string {
    const amount = this.toEgp(piastres);
    const showCurrency = options?.showCurrency ?? true;
    const includeDecimals = options?.includeDecimals ?? true;

    const formattedNum = new Intl.NumberFormat('ar-EG', {
      minimumFractionDigits: includeDecimals ? 2 : 0,
      maximumFractionDigits: includeDecimals ? 2 : 0,
    }).format(amount);

    return showCurrency ? `${formattedNum} ج.م` : formattedNum;
  },

  /**
   * Calculate VAT-inclusive pricing breakdown
   * Egyptian standard VAT: Gross is VAT-inclusive.
   * Net = Round(Gross / (1 + TaxRate/100))
   * VAT = Gross - Net
   */
  calculateVatInclusive(
    grossPiastres: number,
    isTaxEnabled: boolean = true,
    taxRatePercent: number = 14
  ): { netPiastres: number; vatPiastres: number; grossPiastres: number } {
    if (!isTaxEnabled || taxRatePercent <= 0) {
      return {
        netPiastres: Math.round(grossPiastres),
        vatPiastres: 0,
        grossPiastres: Math.round(grossPiastres),
      };
    }

    const rateMultiplier = 1 + taxRatePercent / 100;
    const netPiastres = Math.round(grossPiastres / rateMultiplier);
    const vatPiastres = grossPiastres - netPiastres;

    return {
      netPiastres,
      vatPiastres,
      grossPiastres,
    };
  },

  /**
   * Deposit is fixed 20.00% of the VAT-inclusive (Gross) amount
   */
  calculateDeposit(grossPiastres: number, ratePercent: number = 20): number {
    return Math.round(grossPiastres * (ratePercent / 100));
  },

  /**
   * Marketplace platform commission: fixed 3.00% of Gross (VAT-inclusive)
   */
  calculateCommission(grossPiastres: number, ratePercent: number = 3): number {
    return Math.round(grossPiastres * (ratePercent / 100));
  },

  /**
   * Full standard breakdown for an order
   */
  computeBreakdown(
    grossPiastres: number,
    isMarketplace: boolean = true,
    isTaxEnabled: boolean = true,
    taxRatePercent: number = 14
  ): MoneyBreakdown {
    const { netPiastres, vatPiastres } = this.calculateVatInclusive(
      grossPiastres,
      isTaxEnabled,
      taxRatePercent
    );
    const depositPiastres = this.calculateDeposit(grossPiastres, 20);
    const remainderPiastres = grossPiastres - depositPiastres;
    const commissionPiastres = isMarketplace ? this.calculateCommission(grossPiastres, 3) : 0;

    return {
      netPiastres,
      vatPiastres,
      grossPiastres,
      depositPiastres,
      remainderPiastres,
      commissionPiastres,
    };
  },
};
