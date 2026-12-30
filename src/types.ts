export type NavPage =
  | 'beranda'
  | 'kasir'
  | 'stok'
  | 'pembelian'
  | 'utang'
  | 'biaya'
  | 'laporan'
  | 'backup';

export type PaymentMethod = 'Tunai' | 'Transfer' | 'QRIS' | 'Tempo';

export type ProductCategory =
  | 'Briket Shisha'
  | 'Briket BBQ'
  | 'Arang Kayu'
  | 'Arang Batok'
  | 'Bahan Baku'
  | 'Kemasan';

export type ExpenseCategory =
  | 'Gaji & Upah'
  | 'Listrik & Air'
  | 'Transport & BBM'
  | 'Bahan Penolong'
  | 'Perawatan Mesin'
  | 'Lainnya';

export interface BusinessProfile {
  businessName: string;
  ownerName: string;
  shortLabel: string;
  address: string;
  phone: string;
  email: string;
  receiptNote: string;
  pinCode: string;
  themeId?: 'oranye' | 'hijau' | 'biru' | 'merah' | 'ungu' | 'emas';
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  unit: string;
  costPrice: number;
  sellPrice: number;
  stock: number;
  minStock: number;
  image?: string;
}

export interface CartItem {
  productId: string;
  name: string;
  unit: string;
  qty: number;
  price: number;
  costPrice: number;
}

export interface Sale {
  id: string;
  invoiceNo: string;
  date: string; // ISO string or YYYY-MM-DD
  createdAt: string; // full ISO timestamp
  customerName: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  total: number;
  paidAmount: number;
  changeAmount: number;
  paymentMethod: PaymentMethod;
  status: 'Lunas' | 'Tempo';
  notes: string;
}

export interface PurchaseItem {
  productId: string;
  name: string;
  unit: string;
  qty: number;
  costPrice: number;
}

export interface Purchase {
  id: string;
  poNumber: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
  supplierName: string;
  items: PurchaseItem[];
  total: number;
  paidAmount: number;
  paymentMethod: PaymentMethod;
  status: 'Lunas' | 'Tempo';
  notes: string;
}

export interface DebtPayment {
  id: string;
  date: string;
  amount: number;
  method: Exclude<PaymentMethod, 'Tempo'>;
  note: string;
}

export interface DebtRecord {
  id: string;
  type: 'piutang' | 'utang'; // piutang = customer owes us; utang = we owe supplier
  partyName: string;
  referenceNo: string;
  date: string;
  dueDate: string;
  totalAmount: number;
  paidAmount: number;
  description: string;
  payments: DebtPayment[];
}

export interface Expense {
  id: string;
  date: string; // YYYY-MM-DD
  category: ExpenseCategory;
  title: string;
  amount: number;
  paymentMethod: Exclude<PaymentMethod, 'Tempo'>;
  notes: string;
}

export interface AppData {
  version: number;
  updatedAt: string;
  profile: BusinessProfile;
  products: Product[];
  sales: Sale[];
  purchases: Purchase[];
  debts: DebtRecord[];
  expenses: Expense[];
}

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}
