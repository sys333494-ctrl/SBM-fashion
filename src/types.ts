export type Language = 'en' | 'ur';

export interface Category {
  id: string;
  slug: string;
  name: string;
  nameUr: string;
  description: string;
  descriptionUr: string;
  active: boolean;
  sortOrder: number;
}

export interface ProductImage {
  url: string;
  alt: string;
  variantLabel?: string;
}

export interface ProductColor {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  slug: string;
  sku: string;
  name: string;
  nameUr: string;
  categorySlug: string;
  categoryName: string;
  description: string;
  descriptionUr: string;
  fabric: string;
  embroidery: string;
  pieces: string;
  price: number;
  compareAtPrice?: number;
  sizes: string[];
  colors: ProductColor[];
  stock: number;
  images: ProductImage[];
  isNewArrival: boolean;
  isBestSeller: boolean;
  isFeatured: boolean;
  isSpecialOffer: boolean;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  slug: string;
  sku: string;
  name: string;
  nameUr: string;
  price: number;
  size: string;
  color: string;
  quantity: number;
  imageUrl: string;
  maxStock: number;
}

export type PaymentMethod =
  | 'cod'
  | 'bank_transfer'
  | 'jazzcash'
  | 'easypaisa'
  | 'card_gateway';

export type PaymentStatus =
  | 'cod_pending'
  | 'awaiting_verification'
  | 'gateway_pending'
  | 'verified_paid'
  | 'failed';

export type OrderStatus =
  | 'Pending Verification'
  | 'Confirmed'
  | 'Stitching & Finishing'
  | 'Dispatched'
  | 'Delivered'
  | 'Cancelled';

export interface OrderItem {
  productId: string;
  productName: string;
  sku: string;
  price: number;
  quantity: number;
  size: string;
  color: string;
  imageUrl: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  deliveryAddress: string;
  city: string;
  postalCode?: string;
  notes?: string;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentReference?: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  wishlist: string[];
  createdAt: string;
}

export interface PaymentGatewayConfig {
  codEnabled: boolean;
  freeShippingThreshold: number;
  standardShippingFee: number;
  bankTransferEnabled: boolean;
  bankName: string;
  accountTitle: string;
  iban: string;
  raastId: string;
  jazzcashTillNumber: string;
  easypaisaNumber: string;
  jazzcashMerchantConfigured: boolean;
  easypaisaMerchantConfigured: boolean;
  cardGatewayConfigured: boolean;
}

export interface CustomerReview {
  id: string;
  customerName: string;
  city: string;
  productPurchased: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  date: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  createdAt: string;
}

export interface StoreBootstrapResponse {
  categories: Category[];
  products: Product[];
  paymentConfig: PaymentGatewayConfig;
  reviews: CustomerReview[];
}
