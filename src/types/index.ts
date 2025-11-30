export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate?: number;
  taxAmount?: number;
  discount?: number;
  total: number;
}

export interface BusinessInfo {
  name: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
  email: string;
  website?: string;
  taxId?: string;
  logo?: string; // Base64 image or URL
}

export interface ClientInfo {
  name: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  email: string;
  phone?: string;
  taxId?: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue';
  issueDate: Date;
  dueDate: Date;
  currency: string;

  // Business Information
  businessInfo: BusinessInfo;

  // Client Information
  clientInfo: ClientInfo;

  // Invoice Items
  items: InvoiceItem[];

  // Financial Details
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discountType?: 'percentage' | 'fixed';
  discountValue?: number;
  discountAmount: number;
  total: number;

  // Additional Information
  notes?: string;
  terms?: string;
  paymentMethod?: string;
  paymentInstructions?: string;

  // Metadata
  createdAt: Date;
  updatedAt: Date;
  template: string; // Template identifier
}

export interface Client {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  email: string;
  phone?: string;
  taxId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface InvoiceSettings {
  defaultCurrency: string;
  defaultTaxRate: number;
  defaultPaymentTerms: string;
  defaultDueDays: number;
  businessInfo: Partial<BusinessInfo>;
  autoSaveEnabled: boolean;
  invoiceNumberPrefix: string;
  invoiceNumberCounter: number;
}

export interface InvoiceTemplate {
  id: string;
  name: string;
  description: string;
  previewImage?: string;
  features: string[];
}

export interface InvoiceFormData {
  invoiceNumber: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue';
  issueDate: Date;
  dueDate: Date;
  currency: string;
  businessInfo: Partial<BusinessInfo>;
  clientInfo: Partial<ClientInfo>;
  items: Partial<InvoiceItem>[];
  taxRate: number;
  discountType?: 'percentage' | 'fixed';
  discountValue?: number;
  notes?: string;
  terms?: string;
  paymentMethod?: string;
  paymentInstructions?: string;
  template: string;
}

export type InvoiceStatus = Invoice['status'];
export type DiscountType = Invoice['discountType'];
export type Currency = string;
