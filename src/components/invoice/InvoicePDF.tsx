import React from 'react';
import { 
  Document, 
  Page, 
  Text, 
  View, 
  StyleSheet,
  Image
} from '@react-pdf/renderer';
import type { Invoice } from '../../types';
import { formatCurrency, formatDate } from '../../lib/invoiceUtils';

// Base styles for all templates
const baseStyles = StyleSheet.create({
  page: {
    flexDirection: 'column',
    backgroundColor: '#FFFFFF',
    padding: 40,
    fontFamily: 'Helvetica',
    fontSize: 10,
    lineHeight: 1.5,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  logo: {
    width: 120,
    height: 60,
    marginBottom: 10,
  },
  businessInfo: {
    width: '45%',
  },
  invoiceDetails: {
    width: '45%',
    alignItems: 'flex-end',
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#1F2937',
  },
  text: {
    marginBottom: 5,
    color: '#374151',
  },
  textBold: {
    fontWeight: 'bold',
    color: '#1F2937',
  },
  divider: {
    borderBottom: '1 solid #E5E7EB',
    marginVertical: 20,
  },
  table: {
    width: '100%',
  },
  tableHeader: {
    flexDirection: 'row',
    borderBottom: '2 solid #1F2937',
    paddingBottom: 10,
    marginBottom: 10,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottom: '1 solid #E5E7EB',
    paddingVertical: 8,
  },
  tableCell: {
    paddingHorizontal: 5,
  },
  totals: {
    marginTop: 20,
    alignItems: 'flex-end',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
    width: '40%',
    alignSelf: 'flex-end',
  },
  grandTotal: {
    backgroundColor: '#F3F4F6',
    padding: 10,
    borderRadius: 4,
  },
  footer: {
    position: 'absolute',
    bottom: 40,
    left: 40,
    right: 40,
    fontSize: 9,
    color: '#6B7280',
  },
});

// Modern Template Component
const ModernTemplate: React.FC<{ invoice: Invoice }> = ({ invoice }) => (
  <Document>
    <Page size="A4" style={baseStyles.page}>
      {/* Header */}
      <View style={baseStyles.header}>
        <View style={baseStyles.businessInfo}>
          {invoice.businessInfo.logo && (
            <Image src={invoice.businessInfo.logo} style={baseStyles.logo} />
          )}
          <Text style={baseStyles.textBold}>{invoice.businessInfo.name}</Text>
          <Text style={baseStyles.text}>{invoice.businessInfo.address}</Text>
          <Text style={baseStyles.text}>
            {invoice.businessInfo.city}, {invoice.businessInfo.state} {invoice.businessInfo.postalCode}
          </Text>
          <Text style={baseStyles.text}>{invoice.businessInfo.country}</Text>
          <Text style={baseStyles.text}>{invoice.businessInfo.email}</Text>
          <Text style={baseStyles.text}>{invoice.businessInfo.phone}</Text>
          {invoice.businessInfo.website && (
            <Text style={baseStyles.text}>{invoice.businessInfo.website}</Text>
          )}
        </View>
        <View style={baseStyles.invoiceDetails}>
          <Text style={{ fontSize: 24, fontWeight: 'bold', color: '#3B82F6', marginBottom: 5 }}>
            Invoice #{invoice.invoiceNumber}
          </Text>
          <Text style={baseStyles.text}>Status: {invoice.status.toUpperCase()}</Text>
          <Text style={baseStyles.text}>Date: {formatDate(invoice.issueDate)}</Text>
          <Text style={baseStyles.text}>Due: {formatDate(invoice.dueDate)}</Text>
          <Text style={baseStyles.text}>Currency: {invoice.currency}</Text>
        </View>
      </View>

      {/* Client Information */}
      <View style={{ marginBottom: 30 }}>
        <Text style={baseStyles.sectionTitle}>Bill To:</Text>
        <Text style={baseStyles.textBold}>{invoice.clientInfo.name}</Text>
        <Text style={baseStyles.text}>{invoice.clientInfo.address}</Text>
        <Text style={baseStyles.text}>
          {invoice.clientInfo.city}, {invoice.clientInfo.state} {invoice.clientInfo.postalCode}
        </Text>
        <Text style={baseStyles.text}>{invoice.clientInfo.country}</Text>
        <Text style={baseStyles.text}>{invoice.clientInfo.email}</Text>
        {invoice.clientInfo.phone && (
          <Text style={baseStyles.text}>{invoice.clientInfo.phone}</Text>
        )}
      </View>

      {/* Line Items Table */}
      <View style={baseStyles.table}>
        <View style={baseStyles.tableHeader}>
          <Text style={[baseStyles.tableCell, { flex: 3, fontWeight: 'bold' }]}>Description</Text>
          <Text style={[baseStyles.tableCell, { flex: 1, fontWeight: 'bold' }]}>Qty</Text>
          <Text style={[baseStyles.tableCell, { flex: 1, fontWeight: 'bold' }]}>Price</Text>
          <Text style={[baseStyles.tableCell, { flex: 1, fontWeight: 'bold', textAlign: 'right' }]}>Total</Text>
        </View>
        {invoice.items.map((item) => (
          <View key={item.id} style={baseStyles.tableRow}>
            <Text style={[baseStyles.tableCell, { flex: 3 }]}>{item.description}</Text>
            <Text style={[baseStyles.tableCell, { flex: 1 }]}>{item.quantity}</Text>
            <Text style={[baseStyles.tableCell, { flex: 1 }]}>
              {formatCurrency(item.unitPrice, invoice.currency)}
            </Text>
            <Text style={[baseStyles.tableCell, { flex: 1, textAlign: 'right' }]}>
              {formatCurrency(item.total, invoice.currency)}
            </Text>
          </View>
        ))}
      </View>

      {/* Totals */}
      <View style={baseStyles.totals}>
        <View style={baseStyles.totalRow}>
          <Text style={baseStyles.textBold}>Subtotal:</Text>
          <Text>{formatCurrency(invoice.subtotal, invoice.currency)}</Text>
        </View>
        <View style={baseStyles.totalRow}>
          <Text style={baseStyles.textBold}>Tax ({invoice.taxRate}%):</Text>
          <Text>{formatCurrency(invoice.taxAmount, invoice.currency)}</Text>
        </View>
        {invoice.discountAmount > 0 && (
          <View style={baseStyles.totalRow}>
            <Text style={baseStyles.textBold}>Discount:</Text>
            <Text>-{formatCurrency(invoice.discountAmount, invoice.currency)}</Text>
          </View>
        )}
        <View style={[baseStyles.totalRow, baseStyles.grandTotal]}>
          <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#3B82F6' }}>Total:</Text>
          <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#3B82F6' }}>
            {formatCurrency(invoice.total, invoice.currency)}
          </Text>
        </View>
      </View>

      {/* Notes and Terms */}
      {invoice.notes && (
        <View style={{ marginTop: 30 }}>
          <Text style={baseStyles.sectionTitle}>Notes:</Text>
          <Text style={baseStyles.text}>{invoice.notes}</Text>
        </View>
      )}

      {invoice.terms && (
        <View style={{ marginTop: 20 }}>
          <Text style={baseStyles.sectionTitle}>Terms:</Text>
          <Text style={baseStyles.text}>{invoice.terms}</Text>
        </View>
      )}

      {/* Footer */}
      <Text style={baseStyles.footer}>
        Thank you for your business! | Page 1 of 1
      </Text>
    </Page>
  </Document>
);

// Minimal Template Component
const MinimalTemplate: React.FC<{ invoice: Invoice }> = ({ invoice }) => (
  <Document>
    <Page size="A4" style={{
      ...baseStyles.page,
      padding: 60,
    }}>
      {/* Header */}
      <View style={{
        ...baseStyles.header,
        marginBottom: 50,
      }}>
        <View style={baseStyles.businessInfo}>
          <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#000000', marginBottom: 20 }}>
            {invoice.businessInfo.name}
          </Text>
          <Text style={baseStyles.text}>{invoice.businessInfo.email}</Text>
          <Text style={baseStyles.text}>{invoice.businessInfo.phone}</Text>
        </View>
        <View style={baseStyles.invoiceDetails}>
          <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#000000', marginBottom: 20 }}>
            INVOICE #{invoice.invoiceNumber}
          </Text>
          <Text style={baseStyles.text}>{formatDate(invoice.issueDate)}</Text>
        </View>
      </View>

      <View style={baseStyles.divider} />

      {/* Client Information */}
      <View style={{ marginBottom: 30 }}>
        <Text style={baseStyles.sectionTitle}>Client Information</Text>
        <Text style={baseStyles.textBold}>{invoice.clientInfo.name}</Text>
        <Text style={baseStyles.text}>{invoice.clientInfo.email}</Text>
        <Text style={baseStyles.text}>{invoice.clientInfo.address}</Text>
      </View>

      {/* Line Items */}
      <View style={baseStyles.table}>
        <View style={{
          ...baseStyles.tableHeader,
          borderBottomWidth: 3,
          borderBottomColor: '#000000',
        }}>
          <Text style={[baseStyles.tableCell, { flex: 3, fontWeight: 'bold' }]}>Description</Text>
          <Text style={[baseStyles.tableCell, { flex: 1, fontWeight: 'bold' }]}>Qty</Text>
          <Text style={[baseStyles.tableCell, { flex: 1, fontWeight: 'bold' }]}>Price</Text>
          <Text style={[baseStyles.tableCell, { flex: 1, fontWeight: 'bold', textAlign: 'right' }]}>
            Total
          </Text>
        </View>
        {invoice.items.map((item) => (
          <View key={item.id} style={baseStyles.tableRow}>
            <Text style={[baseStyles.tableCell, { flex: 3 }]}>{item.description}</Text>
            <Text style={[baseStyles.tableCell, { flex: 1 }]}>{item.quantity}</Text>
            <Text style={[baseStyles.tableCell, { flex: 1 }]}>
              {formatCurrency(item.unitPrice, invoice.currency)}
            </Text>
            <Text style={[baseStyles.tableCell, { flex: 1, textAlign: 'right' }]}>
              {formatCurrency(item.total, invoice.currency)}
            </Text>
          </View>
        ))}
      </View>

      {/* Totals */}
      <View style={baseStyles.totals}>
        <View style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginBottom: 5,
          width: '50%',
          alignSelf: 'flex-end',
        }}>
          <Text>Subtotal:</Text>
          <Text>{formatCurrency(invoice.subtotal, invoice.currency)}</Text>
        </View>
        <View style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginBottom: 5,
          width: '50%',
          alignSelf: 'flex-end',
        }}>
          <Text>Tax:</Text>
          <Text>{formatCurrency(invoice.taxAmount, invoice.currency)}</Text>
        </View>
        <View style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          width: '50%',
          alignSelf: 'flex-end',
          borderTop: '2 solid #000000',
          paddingTop: 10,
        }}>
          <Text style={{ fontWeight: 'bold' }}>Total:</Text>
          <Text style={{ fontWeight: 'bold' }}>
            {formatCurrency(invoice.total, invoice.currency)}
          </Text>
        </View>
      </View>
    </Page>
  </Document>
);

// Detailed Template Component
const DetailedTemplate: React.FC<{ invoice: Invoice }> = ({ invoice }) => (
  <Document>
    <Page size="A4" style={{
      ...baseStyles.page,
    }}>
      {/* Header */}
      <View style={{
        ...baseStyles.header,
        borderBottom: '3 solid #1F2937',
        paddingBottom: 20,
        marginBottom: 30,
      }}>
        <View style={baseStyles.businessInfo}>
          <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#1F2937', marginBottom: 10 }}>
            {invoice.businessInfo.name}
          </Text>
          <Text style={baseStyles.text}>{invoice.businessInfo.address}</Text>
          <Text style={baseStyles.text}>
            {invoice.businessInfo.city}, {invoice.businessInfo.state} {invoice.businessInfo.postalCode}
          </Text>
          <Text style={baseStyles.text}>{invoice.businessInfo.country}</Text>
          <Text style={baseStyles.text}>Email: {invoice.businessInfo.email}</Text>
          <Text style={baseStyles.text}>Phone: {invoice.businessInfo.phone}</Text>
          {invoice.businessInfo.taxId && (
            <Text style={baseStyles.text}>Tax ID: {invoice.businessInfo.taxId}</Text>
          )}
          {invoice.businessInfo.website && (
            <Text style={baseStyles.text}>Website: {invoice.businessInfo.website}</Text>
          )}
        </View>
        <View style={baseStyles.invoiceDetails}>
          <Text style={{ fontSize: 22, fontWeight: 'bold', color: '#DC2626', marginBottom: 10 }}>
            INVOICE #{invoice.invoiceNumber}
          </Text>
          <Text style={baseStyles.text}>Date: {formatDate(invoice.issueDate)}</Text>
          <Text style={baseStyles.text}>Due: {formatDate(invoice.dueDate)}</Text>
          <Text style={baseStyles.text}>Status: {invoice.status.toUpperCase()}</Text>
          <Text style={baseStyles.text}>Currency: {invoice.currency}</Text>
        </View>
      </View>

      {/* Client Information */}
      <View style={{
        backgroundColor: '#F9FAFB',
        padding: 15,
        borderRadius: 4,
        marginBottom: 20,
      }}>
        <Text style={baseStyles.sectionTitle}>Client Information</Text>
        <Text style={baseStyles.textBold}>{invoice.clientInfo.name}</Text>
        <Text style={baseStyles.text}>{invoice.clientInfo.address}</Text>
        <Text style={baseStyles.text}>
          {invoice.clientInfo.city}, {invoice.clientInfo.state} {invoice.clientInfo.postalCode}
        </Text>
        <Text style={baseStyles.text}>{invoice.clientInfo.country}</Text>
        <Text style={baseStyles.text}>Email: {invoice.clientInfo.email}</Text>
        {invoice.clientInfo.phone && (
          <Text style={baseStyles.text}>Phone: {invoice.clientInfo.phone}</Text>
        )}
        {invoice.clientInfo.taxId && (
          <Text style={baseStyles.text}>Tax ID: {invoice.clientInfo.taxId}</Text>
        )}
      </View>

      {/* Line Items */}
      <View style={baseStyles.table}>
        <View style={{
          ...baseStyles.tableHeader,
          backgroundColor: '#1F2937',
          paddingHorizontal: 10,
          borderRadius: 4,
        }}>
          <Text style={[baseStyles.tableCell, { flex: 3, fontWeight: 'bold', color: '#FFFFFF' }]}>
            Description
          </Text>
          <Text style={[baseStyles.tableCell, { flex: 1, fontWeight: 'bold', color: '#FFFFFF' }]}>Qty</Text>
          <Text style={[baseStyles.tableCell, { flex: 1, fontWeight: 'bold', color: '#FFFFFF' }]}>
            Unit Price
          </Text>
          <Text style={[baseStyles.tableCell, { flex: 1, fontWeight: 'bold', color: '#FFFFFF', textAlign: 'right' }]}>
            Total
          </Text>
        </View>
        {invoice.items.map((item) => (
          <View key={item.id} style={baseStyles.tableRow}>
            <Text style={[baseStyles.tableCell, { flex: 3 }]}>{item.description}</Text>
            <Text style={[baseStyles.tableCell, { flex: 1 }]}>{item.quantity}</Text>
            <Text style={[baseStyles.tableCell, { flex: 1 }]}>
              {formatCurrency(item.unitPrice, invoice.currency)}
            </Text>
            <Text style={[baseStyles.tableCell, { flex: 1, textAlign: 'right' }]}>
              {formatCurrency(item.total, invoice.currency)}
            </Text>
          </View>
        ))}
      </View>

      {/* Totals */}
      <View style={baseStyles.totals}>
        <View style={baseStyles.totalRow}>
          <Text style={baseStyles.textBold}>Subtotal:</Text>
          <Text>{formatCurrency(invoice.subtotal, invoice.currency)}</Text>
        </View>
        <View style={baseStyles.totalRow}>
          <Text style={baseStyles.textBold}>
            Tax ({invoice.taxRate}%):
          </Text>
          <Text>{formatCurrency(invoice.taxAmount, invoice.currency)}</Text>
        </View>
        {invoice.discountAmount > 0 && (
          <View style={baseStyles.totalRow}>
            <Text style={baseStyles.textBold}>Discount:</Text>
            <Text>-{formatCurrency(invoice.discountAmount, invoice.currency)}</Text>
          </View>
        )}
        <View style={baseStyles.totalRow}>
          <Text style={baseStyles.textBold}>Total:</Text>
          <Text>{formatCurrency(invoice.total, invoice.currency)}</Text>
        </View>
      </View>

      {/* Payment Information */}
      {invoice.paymentInstructions && (
        <View style={{
          backgroundColor: '#FEF3C7',
          padding: 15,
          borderRadius: 4,
          marginTop: 20,
        }}>
          <Text style={baseStyles.sectionTitle}>Payment Instructions</Text>
          <Text style={baseStyles.text}>{invoice.paymentInstructions}</Text>
        </View>
      )}

      {/* Notes and Terms */}
      {invoice.notes && (
        <View style={{ marginTop: 20 }}>
          <Text style={baseStyles.sectionTitle}>Notes</Text>
          <Text style={baseStyles.text}>{invoice.notes}</Text>
        </View>
      )}

      {invoice.terms && (
        <View style={{ marginTop: 20 }}>
          <Text style={baseStyles.sectionTitle}>Terms and Conditions</Text>
          <Text style={baseStyles.text}>{invoice.terms}</Text>
        </View>
      )}

      {/* Footer */}
      <View style={{
        position: 'absolute',
        bottom: 40,
        left: 40,
        right: 40,
        fontSize: 9,
        color: '#6B7280',
        borderTop: '1 solid #E5E7EB',
        paddingTop: 20,
        marginTop: 40,
      }}>
        <Text>Thank you for your business!</Text>
        <Text>This is a computer-generated invoice and requires no signature.</Text>
        <Text>Page 1 of 1</Text>
      </View>
    </Page>
  </Document>
);

// Main InvoicePDF Component
interface InvoicePDFProps {
  invoice: Invoice;
  template?: string;
}

const InvoicePDF: React.FC<InvoicePDFProps> = ({ invoice, template = 'modern' }) => {
  switch (template) {
    case 'minimal':
      return <MinimalTemplate invoice={invoice} />;
    case 'detailed':
      return <DetailedTemplate invoice={invoice} />;
    case 'modern':
    default:
      return <ModernTemplate invoice={invoice} />;
  }
};

export default InvoicePDF;

// Export template components for direct use
export { ModernTemplate, MinimalTemplate, DetailedTemplate };
