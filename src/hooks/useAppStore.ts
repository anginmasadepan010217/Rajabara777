import { useCallback, useEffect, useState } from 'react';
import { createSeedData } from '../data/seed';
import {
  AppData,
  BusinessProfile,
  CartItem,
  DebtPayment,
  DebtRecord,
  Expense,
  PaymentMethod,
  Product,
  Purchase,
  PurchaseItem,
  Sale,
} from '../types';
import { daysFromNowISO, generateId, generateInvoiceNo, todayISO } from '../utils/format';

const STORAGE_KEY = 'raja_bara_factory_data_v1';

function loadInitialData(): AppData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedData();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<AppData>;
    if (
      parsed &&
      parsed.profile &&
      Array.isArray(parsed.products) &&
      Array.isArray(parsed.sales) &&
      Array.isArray(parsed.purchases) &&
      Array.isArray(parsed.debts) &&
      Array.isArray(parsed.expenses)
    ) {
      return {
        version: parsed.version ?? 1,
        updatedAt: parsed.updatedAt ?? new Date().toISOString(),
        profile: parsed.profile,
        products: parsed.products,
        sales: parsed.sales,
        purchases: parsed.purchases,
        debts: parsed.debts,
        expenses: parsed.expenses,
      };
    }
  } catch {
    // Fallback to clean seed if storage is corrupted
  }
  return createSeedData();
}

export function useAppStore() {
  const [data, setData] = useState<AppData>(loadInitialData);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Storage full or disabled
    }
  }, [data]);

  const updateProfile = useCallback((profile: BusinessProfile) => {
    setData((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      profile,
    }));
  }, []);

  // Products
  const saveProduct = useCallback((product: Omit<Product, 'id'> & { id?: string }) => {
    setData((prev) => {
      const exists = product.id ? prev.products.some((p) => p.id === product.id) : false;
      const nextProducts = exists
        ? prev.products.map((p) => (p.id === product.id ? { ...p, ...product, id: p.id } : p))
        : [{ ...product, id: generateId('prd') }, ...prev.products];
      return { ...prev, updatedAt: new Date().toISOString(), products: nextProducts };
    });
  }, []);

  const deleteProduct = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      products: prev.products.filter((p) => p.id !== id),
    }));
  }, []);

  const adjustStock = useCallback((id: string, delta: number) => {
    setData((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      products: prev.products.map((p) =>
        p.id === id ? { ...p, stock: Math.max(0, p.stock + delta) } : p
      ),
    }));
  }, []);

  // Sales (Kasir POS)
  const createSale = useCallback(
    (payload: {
      customerName: string;
      items: CartItem[];
      discount: number;
      paidAmount: number;
      paymentMethod: PaymentMethod;
      notes: string;
      date?: string;
    }): Sale => {
      const date = payload.date || todayISO();
      const subtotal = payload.items.reduce((sum, item) => sum + item.price * item.qty, 0);
      const total = Math.max(0, subtotal - payload.discount);
      const isTempo = payload.paymentMethod === 'Tempo' || payload.paidAmount < total;
      const paidAmount = payload.paymentMethod === 'Tempo' ? Math.min(payload.paidAmount, total) : payload.paidAmount;
      const changeAmount = !isTempo ? Math.max(0, paidAmount - total) : 0;
      const invoiceNo = generateInvoiceNo('RB-INV', data.sales.length);

      const newSale: Sale = {
        id: generateId('sl'),
        invoiceNo,
        date,
        createdAt: new Date().toISOString(),
        customerName: payload.customerName.trim() || 'Pelanggan Umum',
        items: payload.items,
        subtotal,
        discount: payload.discount,
        total,
        paidAmount,
        changeAmount,
        paymentMethod: isTempo && payload.paymentMethod !== 'Tempo' ? 'Tempo' : payload.paymentMethod,
        status: isTempo ? 'Tempo' : 'Lunas',
        notes: payload.notes.trim(),
      };

      setData((prev) => {
        const nextProducts = prev.products.map((p) => {
          const sold = payload.items.find((i) => i.productId === p.id);
          if (!sold) return p;
          return { ...p, stock: Math.max(0, p.stock - sold.qty) };
        });

        let nextDebts = prev.debts;
        if (isTempo && total > paidAmount) {
          const debt: DebtRecord = {
            id: generateId('dbt'),
            type: 'piutang',
            partyName: newSale.customerName,
            referenceNo: newSale.invoiceNo,
            date,
            dueDate: daysFromNowISO(14),
            totalAmount: total,
            paidAmount,
            description: payload.items.map((i) => `${i.name} (${i.qty} ${i.unit})`).join(', '),
            payments:
              paidAmount > 0
                ? [
                    {
                      id: generateId('pay'),
                      date,
                      amount: paidAmount,
                      method: payload.paymentMethod === 'Tempo' ? 'Tunai' : payload.paymentMethod,
                      note: 'DP saat transaksi kasir',
                    },
                  ]
                : [],
          };
          nextDebts = [debt, ...prev.debts];
        }

        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          products: nextProducts,
          sales: [newSale, ...prev.sales],
          debts: nextDebts,
        };
      });

      return newSale;
    },
    [data.sales.length]
  );

  const deleteSale = useCallback((id: string) => {
    setData((prev) => {
      const target = prev.sales.find((s) => s.id === id);
      if (!target) return prev;
      const nextProducts = prev.products.map((p) => {
        const sold = target.items.find((i) => i.productId === p.id);
        return sold ? { ...p, stock: p.stock + sold.qty } : p;
      });
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        products: nextProducts,
        sales: prev.sales.filter((s) => s.id !== id),
        debts: prev.debts.filter((d) => d.referenceNo !== target.invoiceNo),
      };
    });
  }, []);

  // Purchases (Pembelian Pabrik)
  const createPurchase = useCallback(
    (payload: {
      supplierName: string;
      date: string;
      items: PurchaseItem[];
      paidAmount: number;
      paymentMethod: PaymentMethod;
      notes: string;
      updateCostPrice: boolean;
    }): Purchase => {
      const total = payload.items.reduce((sum, item) => sum + item.costPrice * item.qty, 0);
      const isTempo = payload.paymentMethod === 'Tempo' || payload.paidAmount < total;
      const paidAmount = Math.min(total, Math.max(0, payload.paidAmount));
      const poNumber = generateInvoiceNo('PO-RB', data.purchases.length);

      const newPurchase: Purchase = {
        id: generateId('po'),
        poNumber,
        date: payload.date || todayISO(),
        createdAt: new Date().toISOString(),
        supplierName: payload.supplierName.trim() || 'Supplier Umum',
        items: payload.items,
        total,
        paidAmount,
        paymentMethod: isTempo ? 'Tempo' : payload.paymentMethod,
        status: isTempo ? 'Tempo' : 'Lunas',
        notes: payload.notes.trim(),
      };

      setData((prev) => {
        const nextProducts = prev.products.map((p) => {
          const bought = payload.items.find((i) => i.productId === p.id);
          if (!bought) return p;
          return {
            ...p,
            stock: p.stock + bought.qty,
            costPrice: payload.updateCostPrice ? bought.costPrice : p.costPrice,
          };
        });

        let nextDebts = prev.debts;
        if (isTempo && total > paidAmount) {
          const debt: DebtRecord = {
            id: generateId('dbt'),
            type: 'utang',
            partyName: newPurchase.supplierName,
            referenceNo: newPurchase.poNumber,
            date: newPurchase.date,
            dueDate: daysFromNowISO(14),
            totalAmount: total,
            paidAmount,
            description: payload.items.map((i) => `${i.name} (${i.qty} ${i.unit})`).join(', '),
            payments:
              paidAmount > 0
                ? [
                    {
                      id: generateId('pay'),
                      date: newPurchase.date,
                      amount: paidAmount,
                      method: payload.paymentMethod === 'Tempo' ? 'Transfer' : payload.paymentMethod,
                      note: 'Pembayaran awal PO',
                    },
                  ]
                : [],
          };
          nextDebts = [debt, ...prev.debts];
        }

        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          products: nextProducts,
          purchases: [newPurchase, ...prev.purchases],
          debts: nextDebts,
        };
      });

      return newPurchase;
    },
    [data.purchases.length]
  );

  const deletePurchase = useCallback((id: string) => {
    setData((prev) => {
      const target = prev.purchases.find((po) => po.id === id);
      if (!target) return prev;
      const nextProducts = prev.products.map((p) => {
        const bought = target.items.find((i) => i.productId === p.id);
        return bought ? { ...p, stock: Math.max(0, p.stock - bought.qty) } : p;
      });
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        products: nextProducts,
        purchases: prev.purchases.filter((po) => po.id !== id),
        debts: prev.debts.filter((d) => d.referenceNo !== target.poNumber),
      };
    });
  }, []);

  // Debts & Receivables
  const addDebtRecord = useCallback(
    (payload: {
      type: 'piutang' | 'utang';
      partyName: string;
      referenceNo: string;
      date: string;
      dueDate: string;
      totalAmount: number;
      paidAmount: number;
      description: string;
    }) => {
      const newDebt: DebtRecord = {
        id: generateId('dbt'),
        ...payload,
        payments:
          payload.paidAmount > 0
            ? [
                {
                  id: generateId('pay'),
                  date: payload.date,
                  amount: payload.paidAmount,
                  method: 'Transfer',
                  note: 'Pembayaran awal',
                },
              ]
            : [],
      };
      setData((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        debts: [newDebt, ...prev.debts],
      }));
    },
    []
  );

  const addDebtPayment = useCallback(
    (debtId: string, payment: Omit<DebtPayment, 'id'>) => {
      setData((prev) => {
        const nextDebts = prev.debts.map((d) => {
          if (d.id !== debtId) return d;
          const remaining = Math.max(0, d.totalAmount - d.paidAmount);
          const applied = Math.min(remaining, payment.amount);
          const newPaid = d.paidAmount + applied;
          return {
            ...d,
            paidAmount: newPaid,
            payments: [{ ...payment, amount: applied, id: generateId('pay') }, ...d.payments],
          };
        });

        const updatedDebt = nextDebts.find((d) => d.id === debtId);
        let nextSales = prev.sales;
        let nextPurchases = prev.purchases;

        if (updatedDebt && updatedDebt.paidAmount >= updatedDebt.totalAmount) {
          nextSales = prev.sales.map((s) =>
            s.invoiceNo === updatedDebt.referenceNo
              ? { ...s, paidAmount: s.total, status: 'Lunas' }
              : s
          );
          nextPurchases = prev.purchases.map((po) =>
            po.poNumber === updatedDebt.referenceNo
              ? { ...po, paidAmount: po.total, status: 'Lunas' }
              : po
          );
        }

        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          debts: nextDebts,
          sales: nextSales,
          purchases: nextPurchases,
        };
      });
    },
    []
  );

  const deleteDebt = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      debts: prev.debts.filter((d) => d.id !== id),
    }));
  }, []);

  // Expenses
  const saveExpense = useCallback((expense: Omit<Expense, 'id'> & { id?: string }) => {
    setData((prev) => {
      const exists = expense.id ? prev.expenses.some((e) => e.id === expense.id) : false;
      const nextExpenses = exists
        ? prev.expenses.map((e) => (e.id === expense.id ? { ...e, ...expense, id: e.id } : e))
        : [{ ...expense, id: generateId('exp') }, ...prev.expenses];
      return { ...prev, updatedAt: new Date().toISOString(), expenses: nextExpenses };
    });
  }, []);

  const deleteExpense = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
  }, []);

  // Restore / Reset
  const restoreData = useCallback((incoming: AppData) => {
    setData({
      ...incoming,
      version: incoming.version ?? 1,
      updatedAt: new Date().toISOString(),
    });
  }, []);

  const resetAllData = useCallback(() => {
    setData((prev) => ({
      version: 1,
      updatedAt: new Date().toISOString(),
      profile: prev.profile,
      products: [],
      sales: [],
      purchases: [],
      debts: [],
      expenses: [],
    }));
  }, []);

  const loadSampleData = useCallback(() => {
    const fresh = createSeedData();
    setData(fresh);
  }, []);

  const clearTransactionsOnly = useCallback(() => {
    setData((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      sales: [],
      purchases: [],
      debts: [],
      expenses: [],
    }));
  }, []);

  const unpaidDebtCount = data.debts.filter((d) => d.totalAmount - d.paidAmount > 0).length;

  return {
    data,
    unpaidDebtCount,
    updateProfile,
    saveProduct,
    deleteProduct,
    adjustStock,
    createSale,
    deleteSale,
    createPurchase,
    deletePurchase,
    addDebtRecord,
    addDebtPayment,
    deleteDebt,
    saveExpense,
    deleteExpense,
    restoreData,
    resetAllData,
    loadSampleData,
    clearTransactionsOnly,
  };
}
