import type { Invoice, InvoiceItem, BusinessInfo, ClientInfo } from '../types';

// Invoice calculation functions
export const calculateItemTotal = (item: Partial<InvoiceItem>): number => {
  const quantity = item.quantity || 0;
  const unitPrice = item.unitPrice || 0;
  const discount = item.discount || 0;
  return quantity * unitPrice * (1 - discount / 100);
};

export const calculateSubtotal = (items: Partial<InvoiceItem>[]): number => {
  return items.reduce((sum, item) => sum + calculateItemTotal(item), 0);
};

export const calculateTax = (subtotal: number, taxRate: number): number => {
  return subtotal * (taxRate / 100);
};

export const calculateDiscount = (subtotal: number, discount: { type: 'percentage' | 'fixed'; value: number }): number => {
  if (discount.type === 'percentage') {
    return subtotal * (discount.value / 100);
  }
  return Math.min(discount.value, subtotal);
};

export const calculateTotal = (subtotal: number, taxAmount: number, discountAmount: number): number => {
  return subtotal + taxAmount - discountAmount;
};

// Invoice number generation
export const generateInvoiceNumber = (prefix: string = 'INV', counter: number = 1): string => {
  const year = new Date().getFullYear();
  const paddedCounter = counter.toString().padStart(4, '0');
  return `${prefix}-${year}-${paddedCounter}`;
};

// Date formatting utilities
export const formatDate = (date: Date): string => {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }).format(date);
};

export const formatShortDate = (date: Date): string => {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  }).format(date);
};

export const addDays = (date: Date, days: number): Date => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

// Currency formatting
export const formatCurrency = (amount: number, currency: string = 'USD'): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency
  }).format(amount);
};

// Validation utilities
export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePhone = (phone: string): boolean => {
  const phoneRegex = /^[+]?[\d\s\-\(\)]+$/;
  return phoneRegex.test(phone) && phone.replace(/\D/g, '').length >= 10;
};

// Generate unique ID
export const generateId = (): string => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

// Create default business info
export const createDefaultBusinessInfo = (): BusinessInfo => ({
  name: '',
  address: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'United States',
  phone: '',
  email: '',
  website: '',
  taxId: '',
  logo: ''
});

// Create default client info
export const createDefaultClientInfo = (): ClientInfo => ({
  name: '',
  address: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'United States',
  email: '',
  phone: '',
  taxId: ''
});

// Create default invoice item
export const createDefaultInvoiceItem = (): Partial<InvoiceItem> => ({
  id: generateId(),
  description: '',
  quantity: 1,
  unitPrice: 0,
  taxRate: 0,
  discount: 0,
  total: 0
});

// Calculate item tax amount
export const calculateItemTax = (item: Partial<InvoiceItem>): number => {
  const itemTotal = calculateItemTotal(item);
  const taxRate = item.taxRate || 0;
  return itemTotal * (taxRate / 100);
};

// Calculate total with tax per item
export const calculateItemTotalWithTax = (item: Partial<InvoiceItem>): number => {
  const itemTotal = calculateItemTotal(item);
  const itemTax = calculateItemTax(item);
  return itemTotal + itemTax;
};

// Deep clone function for invoice data
export const deepClone = <T>(obj: T): T => {
  return JSON.parse(JSON.stringify(obj));
};

// Check if invoice is overdue
export const isInvoiceOverdue = (invoice: Invoice): boolean => {
  return invoice.status !== 'paid' && new Date() > invoice.dueDate;
};

// Get status color
export const getStatusColor = (status: Invoice['status']): string => {
  switch (status) {
    case 'paid':
      return 'text-green-600 bg-green-100';
    case 'sent':
      return 'text-blue-600 bg-blue-100';
    case 'overdue':
      return 'text-red-600 bg-red-100';
    case 'draft':
    default:
      return 'text-gray-600 bg-gray-100';
  }
};
