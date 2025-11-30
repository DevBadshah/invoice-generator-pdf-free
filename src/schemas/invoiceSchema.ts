import { z } from 'zod';
import type { Invoice, InvoiceItem, BusinessInfo, ClientInfo } from '../types';

export const businessInfoSchema = z.object({
  name: z.string().min(1, "Business name is required").max(100, "Name too long"),
  email: z.string().email("Valid email required"),
  phone: z.string().min(1, "Phone number is required").regex(/^[+]?[\d\s\-\(\)]+$/, "Invalid phone format"),
  address: z.string().min(1, "Address is required"),
  city: z.string().min(1, "City is required"),
  state: z.string().min(1, "State is required"),
  postalCode: z.string().min(1, "Postal code is required"),
  country: z.string().min(1, "Country is required"),
  website: z.string().url("Valid URL required").optional().or(z.literal("")),
  taxId: z.string().optional(),
  logo: z.string().optional() // Base64 string
});

export const clientInfoSchema = z.object({
  name: z.string().min(1, "Client name is required").max(100, "Name too long"),
  email: z.string().email("Valid email required"),
  phone: z.string().regex(/^[+]?[\d\s\-\(\)]+$/, "Invalid phone format").optional(),
  address: z.string().min(1, "Address is required"),
  city: z.string().min(1, "City is required"),
  state: z.string().min(1, "State is required"),
  postalCode: z.string().min(1, "Postal code is required"),
  country: z.string().min(1, "Country is required"),
  taxId: z.string().optional()
});

export const invoiceItemSchema = z.object({
  id: z.string(),
  description: z.string().min(1, "Description is required").max(500, "Description too long"),
  quantity: z.number().min(1, "Quantity must be at least 1").max(999999, "Quantity too large"),
  unitPrice: z.number().min(0, "Price must be positive").max(999999, "Price too large"),
  taxRate: z.number().min(0, "Tax rate must be positive").max(100, "Tax rate too high").optional(),
  discount: z.number().min(0, "Discount must be positive").max(100, "Discount too high").optional(),
  total: z.number()
}).refine(
  (item) => item.total === item.quantity * item.unitPrice * (1 - (item.discount || 0) / 100),
  {
    message: "Total calculation is incorrect",
    path: ["total"]
  }
);

export const invoiceSchema = z.object({
  id: z.string().optional(),
  invoiceNumber: z.string().min(1, "Invoice number is required"),
  status: z.enum(["draft", "sent", "paid", "overdue"]),
  issueDate: z.date(),
  dueDate: z.date().refine(
    (date) => date >= new Date(),
    { message: "Due date cannot be in past" }
  ),
  currency: z.string().length(3, "Invalid currency code"),
  businessInfo: businessInfoSchema,
  clientInfo: clientInfoSchema,
  items: z.array(invoiceItemSchema).min(1, "At least one item is required"),
  subtotal: z.number().min(0),
  taxRate: z.number().min(0).max(100),
  taxAmount: z.number().min(0),
  discountType: z.enum(["percentage", "fixed"]).optional(),
  discountValue: z.number().min(0).optional(),
  discountAmount: z.number().min(0),
  total: z.number().min(0),
  notes: z.string().max(1000, "Notes too long").optional(),
  terms: z.string().max(1000, "Terms too long").optional(),
  template: z.string(),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional()
}).refine(
  (invoice) => {
    const calculatedSubtotal = invoice.items.reduce((sum, item) => sum + item.total, 0);
    return Math.abs(calculatedSubtotal - invoice.subtotal) < 0.01;
  },
  {
    message: "Subtotal calculation is incorrect",
    path: ["subtotal"]
  }
).refine(
  (invoice) => {
    const calculatedTax = invoice.subtotal * (invoice.taxRate / 100);
    return Math.abs(calculatedTax - invoice.taxAmount) < 0.01;
  },
  {
    message: "Tax calculation is incorrect",
    path: ["taxAmount"]
  }
).refine(
  (invoice) => {
    const calculatedTotal = invoice.subtotal + invoice.taxAmount - invoice.discountAmount;
    return Math.abs(calculatedTotal - invoice.total) < 0.01;
  },
  {
    message: "Total calculation is incorrect",
    path: ["total"]
  }
);

export type BusinessInfoFormData = z.infer<typeof businessInfoSchema>;
export type ClientInfoFormData = z.infer<typeof clientInfoSchema>;
export type InvoiceItemFormData = z.infer<typeof invoiceItemSchema>;
export type InvoiceFormData = z.infer<typeof invoiceSchema>;
