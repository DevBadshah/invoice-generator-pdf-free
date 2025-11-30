export interface InvoiceTemplate {
  id: string;
  name: string;
  description: string;
  previewImage?: string;
  features: string[];
}

export const INVOICE_TEMPLATES: InvoiceTemplate[] = [
  {
    id: 'modern',
    name: 'Modern Professional',
    description: 'Clean, contemporary design with emphasis on typography',
    features: ['Header logo', 'Table layout', 'Footer with totals']
  },
  {
    id: 'minimal',
    name: 'Minimal Clean',
    description: 'Simple, minimalist design with essential elements only',
    features: ['Compact layout', 'Essential info only', 'Clean spacing']
  },
  {
    id: 'detailed',
    name: 'Detailed Business',
    description: 'Comprehensive layout with all business details',
    features: ['Full contact info', 'Payment details', 'Terms section']
  }
];

export type TemplateId = InvoiceTemplate['id'];
