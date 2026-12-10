import { BUSINESS_INFO, formatPKR } from './i18n.ts';
import type { CartItem, Order, Product } from '../types.ts';

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${BUSINESS_INFO.whatsappNumberIntl}?text=${encodeURIComponent(message)}`;
}

export function buildOrderWhatsAppMessage(order: Order): string {
  const lines = [
    `*SBM FASHION — Order Details*`,
    `Order Reference: ${order.orderNumber}`,
    `Status: ${order.status}`,
    ``,
    `*Customer Information*`,
    `Name: ${order.customerName}`,
    `Phone: ${order.customerPhone}`,
    `Email: ${order.customerEmail}`,
    `Delivery Address: ${order.deliveryAddress}, ${order.city}${order.postalCode ? ` (${order.postalCode})` : ''}`,
    ``,
    `*Ordered Items*`,
    ...order.items.map(
      (item, idx) =>
        `${idx + 1}. ${item.productName} (${item.size} / ${item.color}) x ${item.quantity} — ${formatPKR(item.price * item.quantity)}`
    ),
    ``,
    `Subtotal: ${formatPKR(order.subtotal)}`,
    `Delivery: ${order.shippingFee === 0 ? 'Complimentary' : formatPKR(order.shippingFee)}`,
    `*Total Amount: ${formatPKR(order.totalAmount)}*`,
    `Payment Method: ${order.paymentMethod.toUpperCase()}${order.paymentReference ? ` (TID: ${order.paymentReference})` : ''}`,
  ];
  if (order.notes) {
    lines.push(`Notes: ${order.notes}`);
  }
  return lines.join('\n');
}

export function buildCartWhatsAppMessage(params: {
  items: CartItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  city?: string;
}): string {
  const lines = [
    `*SBM FASHION — WhatsApp Order Request*`,
    ``,
    params.customerName ? `Name: ${params.customerName}` : `Name: (Please enter)`,
    params.customerPhone ? `Phone: ${params.customerPhone}` : `Phone: (Please enter)`,
    params.deliveryAddress
      ? `Address: ${params.deliveryAddress}${params.city ? `, ${params.city}` : ''}`
      : `Delivery Address: (Please enter)`,
    ``,
    `*Items*`,
    ...params.items.map(
      (item, idx) =>
        `${idx + 1}. ${item.name} (${item.size} / ${item.color}) x ${item.quantity} — ${formatPKR(item.price * item.quantity)}`
    ),
    ``,
    `Subtotal: ${formatPKR(params.subtotal)}`,
    `Delivery: ${params.shippingFee === 0 ? 'Complimentary' : formatPKR(params.shippingFee)}`,
    `*Total Amount: ${formatPKR(params.total)}*`,
  ];
  return lines.join('\n');
}

export function buildProductInquiryWhatsAppMessage(
  product: Product,
  size?: string,
  color?: string
): string {
  return [
    `Assalam-o-Alaikum SBM FASHION,`,
    `I would like to inquire/order:`,
    `Dress: ${product.name} (${product.sku})`,
    `Price: ${formatPKR(product.price)}`,
    size ? `Preferred Size: ${size}` : '',
    color ? `Preferred Colour: ${color}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}
