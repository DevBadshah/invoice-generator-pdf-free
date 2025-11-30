'use client';

import React, { useState, useEffect } from 'react';
import { PDFDownloadLink, PDFViewer } from '@react-pdf/renderer';
import type { Invoice, InvoiceItem } from '../types';
import { InvoicePDF } from '../components/invoice/InvoicePDF';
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
  formatCurrency,
  formatDate,
  generateId,
  addDays
} from '../lib/invoiceUtils';
import { INVOICE_TEMPLATES } from '../types/templates';
import { 
  saveInvoice, 
  getAllInvoices,
  getSettings
} from '../lib/storage';

const InvoiceGenerator: React.FC = () => {
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [savedInvoices, setSavedInvoices] = useState<Invoice[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  const [formData, setFormData] = useState<Partial<Invoice>>(() => {
    const now = new Date();
    return {
      id: generateId(),
      invoiceNumber: generateInvoiceNumber(),
      status: 'draft',
      issueDate: now,
      dueDate: addDays(now, 30),
      currency: 'USD',
      businessInfo: createDefaultBusinessInfo(),
      clientInfo: createDefaultClientInfo(),
      items: [createDefaultInvoiceItem()],
      subtotal: 0,
      taxRate: 0,
      taxAmount: 0,
      discountType: 'percentage',
      discountValue: 0,
      discountAmount: 0,
      total: 0,
      notes: '',
      terms: 'Payment due within 30 days',
      paymentMethod: '',
      paymentInstructions: '',
      template: 'modern',
      createdAt: now,
      updatedAt: now
    };
  });

  // Load existing data
  useEffect(() => {
    const loadData = async () => {
      try {
        const [invoicesData, settings] = await Promise.all([
          getAllInvoices(),
          getSettings()
        ]);
        
        setSavedInvoices(invoicesData);
        
        if (settings) {
          setFormData(prev => ({
            ...prev,
            businessInfo: { ...prev.businessInfo, ...settings.businessInfo },
            taxRate: settings.defaultTaxRate,
            currency: settings.defaultCurrency,
            terms: settings.defaultPaymentTerms,
            dueDate: addDays(new Date(), settings.defaultDueDays)
          }));
        }
      } catch (error) {
        console.error('Failed to load data:', error);
      }
    };

    loadData();
  }, []);

  // Calculate totals whenever items or financial values change
  useEffect(() => {
    const subtotal = calculateSubtotal(formData.items || []);
    const taxAmount = calculateTax(subtotal, formData.taxRate || 0);
    const discountAmount = formData.discountType && formData.discountValue
      ? calculateDiscount(subtotal, { type: formData.discountType, value: formData.discountValue })
      : 0;
    const total = calculateTotal(subtotal, taxAmount, discountAmount);

    setFormData(prev => ({
      ...prev,
      subtotal,
      taxAmount,
      discountAmount,
      total,
      items: prev.items?.map(item => ({
        ...item,
        total: calculateItemTotal(item)
      }))
    }));
  }, [formData.items?.map(item => `${item.description}-${item.quantity}-${item.unitPrice}`).join(','), formData.taxRate, formData.discountType, formData.discountValue]);

  const updateFormData = (updates: Partial<Invoice>) => {
    setFormData(prev => ({ ...prev, ...updates, updatedAt: new Date() }));
  };

  const updateItem = (index: number, field: keyof InvoiceItem, value: string | number) => {
    const items = [...(formData.items || [])];
    items[index] = { ...items[index], [field]: value };
    updateFormData({ items });
  };

  const addItem = () => {
    const items = [...(formData.items || []), createDefaultInvoiceItem()];
    updateFormData({ items });
  };

  const removeItem = (index: number) => {
    if ((formData.items || []).length > 1) {
      const items = formData.items?.filter((_, i) => i !== index) || [];
      updateFormData({ items });
    }
  };

  const handleSave = async () => {
    if (!formData.businessInfo?.name || !formData.clientInfo?.name) {
      alert('Please fill in business and client information');
      return;
    }

    if (!formData.items?.length || formData.items.every(item => !item.description)) {
      alert('Please add at least one invoice item');
      return;
    }

    setIsLoading(true);
    try {
      const invoiceToSave: Invoice = {
        id: formData.id || generateId(),
        invoiceNumber: formData.invoiceNumber || generateInvoiceNumber(),
        status: 'draft',
        issueDate: formData.issueDate || new Date(),
        dueDate: formData.dueDate || addDays(new Date(), 30),
        currency: formData.currency || 'USD',
        businessInfo: formData.businessInfo!,
        clientInfo: formData.clientInfo!,
        items: formData.items || [],
        subtotal: formData.subtotal || 0,
        taxRate: formData.taxRate || 0,
        taxAmount: formData.taxAmount || 0,
        discountType: formData.discountType,
        discountValue: formData.discountValue,
        discountAmount: formData.discountAmount || 0,
        total: formData.total || 0,
        notes: formData.notes,
        terms: formData.terms,
        paymentMethod: formData.paymentMethod,
        paymentInstructions: formData.paymentInstructions,
        template: formData.template || 'modern',
        createdAt: formData.createdAt || new Date(),
        updatedAt: new Date()
      };

      await saveInvoice(invoiceToSave);
      const updatedInvoices = await getAllInvoices();
      setSavedInvoices(updatedInvoices);
      alert('Invoice saved successfully!');
    } catch (error) {
      console.error('Failed to save invoice:', error);
      alert('Failed to save invoice');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <header className="bg-white shadow-sm border-b border-gray-200 mb-6">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Invoice Generator
              </h1>
              <p className="text-sm text-gray-600">
                Create professional invoices in seconds
              </p>
            </div>
            <div className="flex space-x-4">
              <button
                onClick={() => setIsPreviewMode(!isPreviewMode)}
                className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
              >
                {isPreviewMode ? 'Edit' : 'Preview'}
              </button>
              <button 
                onClick={handleSave} 
                disabled={isLoading}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {isLoading ? 'Saving...' : 'Save Invoice'}
              </button>
            </div>
          </div>
        </div>
      </header>

      {!isPreviewMode ? (
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <div className="bg-white rounded-lg shadow-sm p-6">
                <div className="space-y-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Business Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Business Name</label>
                      <input
                        type="text"
                        value={formData.businessInfo?.name || ''}
                        onChange={(e) => updateFormData({
                          businessInfo: { ...formData.businessInfo!, name: e.target.value }
                        })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Your company name"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                      <input
                        type="email"
                        value={formData.businessInfo?.email || ''}
                        onChange={(e) => updateFormData({
                          businessInfo: { ...formData.businessInfo!, email: e.target.value }
                        })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                        placeholder="business@example.com"
                      />
                    </div>
                  </div>

                  <h3 className="text-lg font-medium text-gray-900 mb-4">Client Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Client Name</label>
                      <input
                        type="text"
                        value={formData.clientInfo?.name || ''}
                        onChange={(e) => updateFormData({
                          clientInfo: { ...formData.clientInfo!, name: e.target.value }
                        })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Client company or name"
                      />
                    </div>
                  </div>

                  <h3 className="text-lg font-medium text-gray-900 mb-4">Invoice Items</h3>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center mb-4">
                      <h4 className="text-md font-medium text-gray-900">
                        Invoice Items
                      </h4>
                      <button
                        onClick={addItem}
                        className="px-3 py-1 border border-gray-300 rounded-md hover:bg-gray-50 text-sm"
                      >
                        + Add Item
                      </button>
                    </div>
                    
                    {formData.items?.map((item, index) => (
                      <div key={index} className="grid grid-cols-12 gap-4 p-4 border border-gray-200 rounded-lg">
                        <div className="col-span-6">
                          <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                          <input
                            type="text"
                            value={item.description || ''}
                            onChange={(e) => updateItem(index, 'description', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                            placeholder="Item description or service name"
                          />
                        </div>
                        <div className="col-span-2">
                          <label className="block text-sm font-medium text-gray-700 mb-2">Quantity</label>
                          <input
                            type="number"
                            min="1"
                            value={item.quantity || 1}
                            onChange={(e) => updateItem(index, 'quantity', parseFloat(e.target.value) || 1)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                          />
                        </div>
                        <div className="col-span-2">
                          <label className="block text-sm font-medium text-gray-700 mb-2">Unit Price</label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.unitPrice || 0}
                            onChange={(e) => updateItem(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                          />
                        </div>
                        <div className="col-span-1">
                          <label className="block text-sm font-medium text-gray-700 mb-2">Total</label>
                          <div className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-md">
                            {formatCurrency(item.total || 0, formData.currency || 'USD')}
                          </div>
                        </div>
                        <div className="col-span-1">
                          <div className="pt-6">
                            <button
                              onClick={() => removeItem(index)}
                              className="text-red-600 hover:text-red-800 text-sm"
                              disabled={formData.items?.length <= 1}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <h3 className="text-lg font-medium text-gray-900 mb-4">Settings</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Invoice Number</label>
                      <input
                        type="text"
                        value={formData.invoiceNumber || ''}
                        onChange={(e) => updateFormData({ invoiceNumber: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                        placeholder="INV-001"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Template</label>
                      <select
                        value={formData.template || 'modern'}
                        onChange={(e) => updateFormData({ template: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      >
                        {INVOICE_TEMPLATES.map(template => (
                          <option key={template.id} value={template.id}>
                            {template.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Currency</label>
                      <select
                        value={formData.currency || 'USD'}
                        onChange={(e) => updateFormData({ currency: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="USD">USD - US Dollar</option>
                        <option value="EUR">EUR - Euro</option>
                        <option value="GBP">GBP - British Pound</option>
                        <option value="CAD">CAD - Canadian Dollar</option>
                        <option value="AUD">AUD - Australian Dollar</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Tax Rate (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        value={formData.taxRate || 0}
                        onChange={(e) => updateFormData({ taxRate: parseFloat(e.target.value) || 0 })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">
                  Invoice Summary
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Subtotal:</span>
                    <span className="font-medium">
                      {formatCurrency(formData.subtotal || 0, formData.currency || 'USD')}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">
                      Tax ({formData.taxRate || 0}%):
                    </span>
                    <span className="font-medium">
                      {formatCurrency(formData.taxAmount || 0, formData.currency || 'USD')}
                    </span>
                  </div>
                  {formData.discountAmount > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Discount:</span>
                      <span className="font-medium text-red-600">
                        -{formatCurrency(formData.discountAmount, formData.currency || 'USD')}
                      </span>
                    </div>
                  )}
                  <div className="border-t border-gray-200 pt-3">
                    <div className="flex justify-between text-lg font-bold">
                      <span>Total:</span>
                      <span className="text-blue-600">
                        {formatCurrency(formData.total || 0, formData.currency || 'USD')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {savedInvoices.length > 0 && (
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">
                    Recent Invoices ({savedInvoices.length})
                  </h3>
                  <div className="space-y-2">
                    {savedInvoices.slice(0, 5).map((invoice) => (
                      <div key={invoice.id} className="p-3 border border-gray-200 rounded-md">
                        <div className="flex justify-between">
                          <div>
                            <div className="font-medium text-sm">
                              {invoice.invoiceNumber}
                            </div>
                            <div className="text-xs text-gray-600">
                              {invoice.clientInfo.name}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-medium text-sm">
                              {formatCurrency(invoice.total, invoice.currency)}
                            </div>
                            <div className="text-xs text-gray-600">
                              {formatDate(invoice.issueDate)}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="max-w-7xl mx-auto">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="mb-6 flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-900">
                Invoice Preview
              </h2>
              <div className="flex space-x-4">
                <PDFDownloadLink
                  document={<InvoicePDF invoice={formData as Invoice} template={formData.template} />}
                  fileName={`invoice-${formData.invoiceNumber}.pdf`}
                >
                  {({ loading }) => (
                    <button disabled={loading} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50">
                      {loading ? 'Generating...' : 'Download PDF'}
                    </button>
                  )}
                </PDFDownloadLink>
                <button
                  onClick={() => setIsPreviewMode(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  Back to Edit
                </button>
              </div>
            </div>
            
            <div className="border border-gray-200 rounded-lg" style={{ height: '800px' }}>
              <PDFViewer width="100%" height="100%">
                <InvoicePDF invoice={formData as Invoice} template={formData.template} />
              </PDFViewer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InvoiceGenerator;
