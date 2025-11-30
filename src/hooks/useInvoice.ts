import { useState, useEffect, useCallback } from 'react';
import type { Invoice, InvoiceSettings, BusinessInfo, ClientInfo, InvoiceItem } from '../types';
import { 
  saveInvoice, 
  getInvoice, 
  getAllInvoices,
  deleteInvoice,
  duplicateInvoice,
  saveDraft,
  deleteDraft
} from '../lib/storage';
import { 
  generateInvoiceNumber,
  calculateItemTotal,
  calculateSubtotal,
  calculateTax,
  calculateDiscount,
  calculateTotal,
  createDefaultBusinessInfo,
  createDefaultClientInfo,
  createDefaultInvoiceItem,
  generateId,
  addDays
} from '../lib/invoiceUtils';
import { getSettings } from '../lib/storage';
import { debounce } from '../lib/utils';

export function useInvoice(invoiceId?: string) {
  const [invoice, setInvoice] = useState<Partial<Invoice> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  // Initialize invoice
  useEffect(() => {
    const initInvoice = async () => {
      setIsLoading(true);
      
      try {
        if (invoiceId) {
          const existingInvoice = await getInvoice(invoiceId);
          if (existingInvoice) {
            setInvoice(existingInvoice);
          } else {
            // Create new invoice with defaults
            const newInvoice = await createNewInvoice();
            setInvoice(newInvoice);
          }
        } else {
          const newInvoice = await createNewInvoice();
          setInvoice(newInvoice);
        }
      } catch (error) {
        console.error('Error initializing invoice:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initInvoice();
  }, [invoiceId]);

  const createNewInvoice = async (): Promise<Partial<Invoice>> => {
    const settings = await getSettings();
    const now = new Date();
    
    return {
      id: generateId(),
      invoiceNumber: generateInvoiceNumber(settings.invoiceNumberPrefix, settings.invoiceNumberCounter),
      status: 'draft',
      issueDate: now,
      dueDate: addDays(now, settings.defaultDueDays),
      currency: settings.defaultCurrency,
      businessInfo: { ...createDefaultBusinessInfo(), ...settings.businessInfo },
      clientInfo: createDefaultClientInfo(),
      items: [createDefaultInvoiceItem()],
      subtotal: 0,
      taxRate: settings.defaultTaxRate,
      taxAmount: 0,
      discountType: undefined,
      discountValue: undefined,
      discountAmount: 0,
      total: 0,
      notes: '',
      terms: settings.defaultPaymentTerms,
      paymentMethod: '',
      paymentInstructions: '',
      template: 'modern',
      createdAt: now,
      updatedAt: now
    };
  };

  // Update invoice state and trigger auto-save
  const updateInvoice = useCallback((updates: Partial<Invoice>) => {
    setInvoice(prev => {
      if (!prev) return prev;
      
      const updated = { ...prev, ...updates, updatedAt: new Date() };
      
      // Auto-save draft
      debouncedSave(updated);
      
      return updated;
    });
  }, []);

  // Debounced save function
  const debouncedSave = useCallback(
    debounce(async (invoiceData: Partial<Invoice>) => {
      try {
        setIsSaving(true);
        await saveDraft(invoiceData);
        setLastSaved(new Date());
      } catch (error) {
        console.error('Auto-save failed:', error);
      } finally {
        setIsSaving(false);
      }
    }, 1000),
    []
  );

  // Save invoice
  const save = useCallback(async (): Promise<boolean> => {
    if (!invoice) return false;

    try {
      setIsSaving(true);
      
      // Recalculate totals
      const calculatedInvoice = calculateInvoiceTotals(invoice);
      
      await saveInvoice(calculatedInvoice as Invoice);
      setInvoice(calculatedInvoice);
      setLastSaved(new Date());
      
      return true;
    } catch (error) {
      console.error('Failed to save invoice:', error);
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [invoice]);

  // Delete invoice
  const deleteInvoice = useCallback(async (): Promise<boolean> => {
    if (!invoice?.id) return false;

    try {
      await deleteInvoice(invoice.id);
      setInvoice(null);
      return true;
    } catch (error) {
      console.error('Failed to delete invoice:', error);
      return false;
    }
  }, [invoice]);

  // Duplicate invoice
  const duplicate = useCallback(async (): Promise<Invoice | null> => {
    if (!invoice?.id) return null;

    try {
      const duplicate = await duplicateInvoice(invoice.id);
      return duplicate;
    } catch (error) {
      console.error('Failed to duplicate invoice:', error);
      return null;
    }
  }, [invoice]);

  // Update business info
  const updateBusinessInfo = useCallback((businessInfo: Partial<BusinessInfo>) => {
    updateInvoice({ businessInfo: { ...invoice?.businessInfo, ...businessInfo } });
  }, [invoice, updateInvoice]);

  // Update client info
  const updateClientInfo = useCallback((clientInfo: Partial<ClientInfo>) => {
    updateInvoice({ clientInfo: { ...invoice?.clientInfo, ...clientInfo } });
  }, [invoice, updateInvoice]);

  // Add or update item
  const updateItem = useCallback((itemId: string, updates: Partial<InvoiceItem>) => {
    if (!invoice?.items) return;

    const updatedItems = invoice.items.map(item =>
      item.id === itemId ? { ...item, ...updates } : item
    );
    
    updateInvoice({ items: updatedItems });
  }, [invoice, updateInvoice]);

  // Add new item
  const addItem = useCallback(() => {
    if (!invoice?.items) return;

    const newItem = createDefaultInvoiceItem();
    const updatedItems = [...invoice.items, newItem];
    updateInvoice({ items: updatedItems });
  }, [invoice, updateInvoice]);

  // Remove item
  const removeItem = useCallback((itemId: string) => {
    if (!invoice?.items || invoice.items.length <= 1) return;

    const updatedItems = invoice.items.filter(item => item.id !== itemId);
    updateInvoice({ items: updatedItems });
  }, [invoice, updateInvoice]);

  // Calculate invoice totals
  const calculateInvoiceTotals = useCallback((invoiceData: Partial<Invoice>): Partial<Invoice> => {
    if (!invoiceData.items) return invoiceData;

    const subtotal = calculateSubtotal(invoiceData.items);
    const taxAmount = calculateTax(subtotal, invoiceData.taxRate || 0);
    const discountAmount = invoiceData.discountType && invoiceData.discountValue
      ? calculateDiscount(subtotal, { type: invoiceData.discountType, value: invoiceData.discountValue })
      : 0;
    const total = calculateTotal(subtotal, taxAmount, discountAmount);

    return {
      ...invoiceData,
      subtotal,
      taxAmount,
      discountAmount,
      total,
      items: invoiceData.items.map(item => ({
        ...item,
        total: calculateItemTotal(item)
      }))
    };
  }, []);

  // Recalculate totals whenever items or financial fields change
  useEffect(() => {
    if (!invoice) return;

    const calculated = calculateInvoiceTotals(invoice);
    
    // Only update if there are differences
    if (
      calculated.subtotal !== invoice.subtotal ||
      calculated.taxAmount !== invoice.taxAmount ||
      calculated.discountAmount !== invoice.discountAmount ||
      calculated.total !== invoice.total
    ) {
      setInvoice(calculated);
    }
  }, [invoice?.items, invoice?.taxRate, invoice?.discountType, invoice?.discountValue, calculateInvoiceTotals]);

  // Export to PDF
  const exportToPDF = useCallback(async () => {
    if (!invoice) return null;

    // This will be implemented when we create the PDF component
    console.log('Export to PDF:', invoice);
    return null;
  }, [invoice]);

  return {
    invoice,
    isLoading,
    isSaving,
    lastSaved,
    updateInvoice,
    save,
    deleteInvoice,
    duplicate,
    updateBusinessInfo,
    updateClientInfo,
    updateItem,
    addItem,
    removeItem,
    exportToPDF
  };
}

export function useInvoiceList() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadInvoices = async () => {
      try {
        const allInvoices = await getAllInvoices();
        setInvoices(allInvoices.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()));
      } catch (error) {
        console.error('Failed to load invoices:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadInvoices();
  }, []);

  const refreshInvoices = useCallback(async () => {
    setIsLoading(true);
    try {
      const allInvoices = await getAllInvoices();
      setInvoices(allInvoices.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()));
    } catch (error) {
      console.error('Failed to refresh invoices:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const deleteInvoice = useCallback(async (id: string) => {
    try {
      await deleteInvoice(id);
      setInvoices(prev => prev.filter(inv => inv.id !== id));
      return true;
    } catch (error) {
      console.error('Failed to delete invoice:', error);
      return false;
    }
  }, []);

  const duplicateInvoice = useCallback(async (id: string) => {
    try {
      const duplicate = await duplicateInvoice(id);
      if (duplicate) {
        setInvoices(prev => [duplicate, ...prev]);
      }
      return duplicate;
    } catch (error) {
      console.error('Failed to duplicate invoice:', error);
      return null;
    }
  }, []);

  return {
    invoices,
    isLoading,
    refreshInvoices,
    deleteInvoice,
    duplicateInvoice
  };
}
