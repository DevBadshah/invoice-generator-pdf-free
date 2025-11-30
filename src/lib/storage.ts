import type { Invoice, Client, InvoiceSettings } from '../types';
import { generateId } from './invoiceUtils';

// Constants for localStorage keys
const STORAGE_KEYS = {
  INVOICES: 'invoice_generator_invoices',
  CLIENTS: 'invoice_generator_clients',
  SETTINGS: 'invoice_generator_settings',
  DRAFTS: 'invoice_generator_drafts'
} as const;

// Error handling wrapper
const safeStorageOperation = <T>(operation: () => T, fallback: T): T => {
  try {
    return operation();
  } catch (error) {
    console.error('Storage operation failed:', error);
    return fallback;
  }
};

// Invoice storage functions
export const saveInvoice = (invoice: Invoice): void => {
  safeStorageOperation(() => {
    const invoices = getAllInvoices();
    const existingIndex = invoices.findIndex(inv => inv.id === invoice.id);

    if (existingIndex >= 0) {
      invoices[existingIndex] = { ...invoice, updatedAt: new Date() };
    } else {
      invoices.push({ 
        ...invoice, 
        id: invoice.id || generateId(),
        createdAt: invoice.createdAt || new Date(), 
        updatedAt: new Date() 
      });
    }

    localStorage.setItem(STORAGE_KEYS.INVOICES, JSON.stringify(invoices));
  }, null);
};

export const getInvoice = (id: string): Invoice | null => {
  return safeStorageOperation(() => {
    const invoices = getAllInvoices();
    return invoices.find(invoice => invoice.id === id) || null;
  }, null);
};

export const getAllInvoices = (): Invoice[] => {
  return safeStorageOperation(() => {
    const stored = localStorage.getItem(STORAGE_KEYS.INVOICES);
    if (!stored) return [];
    
    const parsed = JSON.parse(stored);
    // Convert date strings back to Date objects
    return parsed.map((invoice: any) => ({
      ...invoice,
      issueDate: new Date(invoice.issueDate),
      dueDate: new Date(invoice.dueDate),
      createdAt: new Date(invoice.createdAt),
      updatedAt: new Date(invoice.updatedAt)
    }));
  }, []);
};

export const deleteInvoice = (id: string): void => {
  safeStorageOperation(() => {
    const invoices = getAllInvoices();
    const filtered = invoices.filter(invoice => invoice.id !== id);
    localStorage.setItem(STORAGE_KEYS.INVOICES, JSON.stringify(filtered));
  }, null);
};

export const duplicateInvoice = (id: string): Invoice | null => {
  return safeStorageOperation(() => {
    const original = getInvoice(id);
    if (!original) return null;

    const duplicate: Invoice = {
      ...original,
      id: generateId(),
      invoiceNumber: original.invoiceNumber + '-COPY',
      status: 'draft',
      issueDate: new Date(),
      dueDate: new Date(),
      createdAt: new Date(),
      updatedAt: new Date()
    };

    saveInvoice(duplicate);
    return duplicate;
  }, null);
};

// Client management functions
export const saveClient = (client: Client): void => {
  safeStorageOperation(() => {
    const clients = getAllClients();
    const existingIndex = clients.findIndex(c => c.id === client.id);

    if (existingIndex >= 0) {
      clients[existingIndex] = { ...client, updatedAt: new Date() };
    } else {
      clients.push({ 
        ...client, 
        id: client.id || generateId(),
        createdAt: client.createdAt || new Date(), 
        updatedAt: new Date() 
      });
    }

    localStorage.setItem(STORAGE_KEYS.CLIENTS, JSON.stringify(clients));
  }, null);
};

export const getAllClients = (): Client[] => {
  return safeStorageOperation(() => {
    const stored = localStorage.getItem(STORAGE_KEYS.CLIENTS);
    if (!stored) return [];
    
    const parsed = JSON.parse(stored);
    return parsed.map((client: any) => ({
      ...client,
      createdAt: new Date(client.createdAt),
      updatedAt: new Date(client.updatedAt)
    }));
  }, []);
};

export const getClient = (id: string): Client | null => {
  return safeStorageOperation(() => {
    const clients = getAllClients();
    return clients.find(client => client.id === id) || null;
  }, null);
};

export const deleteClient = (id: string): void => {
  safeStorageOperation(() => {
    const clients = getAllClients();
    const filtered = clients.filter(client => client.id !== id);
    localStorage.setItem(STORAGE_KEYS.CLIENTS, JSON.stringify(filtered));
  }, null);
};

export const searchClients = (query: string): Client[] => {
  const clients = getAllClients();
  const lowerQuery = query.toLowerCase();
  
  return clients.filter(client =>
    client.name.toLowerCase().includes(lowerQuery) ||
    client.email.toLowerCase().includes(lowerQuery) ||
    client.city.toLowerCase().includes(lowerQuery)
  );
};

// Settings management functions
const getDefaultSettings = (): InvoiceSettings => ({
  defaultCurrency: 'USD',
  defaultTaxRate: 0,
  defaultPaymentTerms: 'Net 30',
  defaultDueDays: 30,
  businessInfo: {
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
  },
  autoSaveEnabled: true,
  invoiceNumberPrefix: 'INV',
  invoiceNumberCounter: 1
});

export const getSettings = (): InvoiceSettings => {
  return safeStorageOperation(() => {
    const stored = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!stored) {
      const defaultSettings = getDefaultSettings();
      saveSettings(defaultSettings);
      return defaultSettings;
    }
    
    return { ...getDefaultSettings(), ...JSON.parse(stored) };
  }, getDefaultSettings());
};

export const saveSettings = (settings: InvoiceSettings): void => {
  safeStorageOperation(() => {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  }, null);
};

export const updateSettings = (updates: Partial<InvoiceSettings>): InvoiceSettings => {
  const currentSettings = getSettings();
  const newSettings = { ...currentSettings, ...updates };
  saveSettings(newSettings);
  return newSettings;
};

// Draft management functions
export const saveDraft = (invoice: Partial<Invoice>): void => {
  safeStorageOperation(() => {
    const drafts = getAllDrafts();
    const existingIndex = drafts.findIndex(draft => draft.id === invoice.id);

    if (existingIndex >= 0) {
      drafts[existingIndex] = { ...invoice, updatedAt: new Date() } as any;
    } else {
      drafts.push({ 
        ...invoice, 
        id: invoice.id || generateId(),
        updatedAt: new Date() 
      } as any);
    }

    localStorage.setItem(STORAGE_KEYS.DRAFTS, JSON.stringify(drafts));
  }, null);
};

export const getAllDrafts = (): Partial<Invoice>[] => {
  return safeStorageOperation(() => {
    const stored = localStorage.getItem(STORAGE_KEYS.DRAFTS);
    if (!stored) return [];
    
    const parsed = JSON.parse(stored);
    return parsed.map((draft: any) => ({
      ...draft,
      issueDate: draft.issueDate ? new Date(draft.issueDate) : new Date(),
      dueDate: draft.dueDate ? new Date(draft.dueDate) : new Date(),
      createdAt: draft.createdAt ? new Date(draft.createdAt) : new Date(),
      updatedAt: new Date(draft.updatedAt)
    }));
  }, []);
};

export const deleteDraft = (id: string): void => {
  safeStorageOperation(() => {
    const drafts = getAllDrafts();
    const filtered = drafts.filter(draft => draft.id !== id);
    localStorage.setItem(STORAGE_KEYS.DRAFTS, JSON.stringify(filtered));
  }, null);
};

// Utility functions
export const clearAllData = (): void => {
  safeStorageOperation(() => {
    Object.values(STORAGE_KEYS).forEach(key => {
      localStorage.removeItem(key);
    });
  }, null);
};

export const exportData = (): string => {
  return safeStorageOperation(() => {
    const data = {
      invoices: getAllInvoices(),
      clients: getAllClients(),
      settings: getSettings(),
      drafts: getAllDrafts(),
      exportDate: new Date().toISOString()
    };
    return JSON.stringify(data, null, 2);
  }, '{}');
};

export const importData = (jsonData: string): boolean => {
  return safeStorageOperation(() => {
    try {
      const data = JSON.parse(jsonData);
      
      if (data.invoices) {
        localStorage.setItem(STORAGE_KEYS.INVOICES, JSON.stringify(data.invoices));
      }
      if (data.clients) {
        localStorage.setItem(STORAGE_KEYS.CLIENTS, JSON.stringify(data.clients));
      }
      if (data.settings) {
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(data.settings));
      }
      if (data.drafts) {
        localStorage.setItem(STORAGE_KEYS.DRAFTS, JSON.stringify(data.drafts));
      }
      
      return true;
    } catch (error) {
      console.error('Import failed:', error);
      return false;
    }
  }, false);
};

// Check localStorage availability
export const isLocalStorageAvailable = (): boolean => {
  try {
    const test = '__test__';
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
};
