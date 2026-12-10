import { Language } from '../types.ts';

export const BUSINESS_INFO = {
  brandName: 'SBM FASHION',
  taglineEn: 'Your Style, Your Elegance',
  taglineUr: 'آپ کا انداز، آپ کی شان',
  phoneDisplay: '03427491618',
  phoneHref: 'tel:+923427491618',
  whatsappNumberIntl: '923427491618',
  email: 'shah.450hasasan123@gmail.com',
  emailHref: 'mailto:shah.450hasasan123@gmail.com',
  address: 'Sook Kalan, Gujrat, Pakistan',
  addressUr: 'سوک کلاں، گجرات، پاکستان',
};

export const PAKISTAN_CITIES = [
  'Gujrat',
  'Lahore',
  'Karachi',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Sialkot',
  'Multan',
  'Gujranwala',
  'Peshawar',
  'Quetta',
  'Bahawalpur',
  'Sargodha',
  'Jhelum',
  'Hyderabad',
];

const DICT = {
  en: {
    navShop: 'Shop',
    navCollections: 'Collections',
    navAbout: 'About',
    navContact: 'Contact',
    navAccount: 'Account',
    bag: 'Bag',
    shopNow: 'Shop Now',
    exploreBridal: 'Bridal Couture',
    heroKicker: 'Gujrat Atelier · Couture & Luxury Pret',
    heroTitle: 'Your Style, Your Elegance',
    heroSubtitle:
      'Handcrafted Pakistani women’s couture woven in pure raw silk, micro-velvet, and Swiss voile lawn with heirloom antique gold embroidery.',
    newArrivals: 'New Arrivals',
    bestSellers: 'Best Sellers',
    featuredCollections: 'Featured Collections',
    specialOffers: 'Special Offers',
    customerReviews: 'Client Reflections',
    newsletterTitle: 'Join the Private Preview List',
    newsletterSubtitle:
      'Receive early access to bridal editions, seasonal lawn launches, and atelier appointments from Gujrat.',
    subscribe: 'Subscribe',
    addToCart: 'Add to Cart',
    buyNow: 'Buy Now',
    outOfStock: 'Sold Out',
    inStock: 'In Stock',
    lowStock: 'Limited Pieces',
    selectSize: 'Select Size',
    selectColor: 'Select Colour',
    viewDetails: 'View Details',
    orderViaWhatsapp: 'Order on WhatsApp',
    checkout: 'Proceed to Checkout',
    searchPlaceholder: 'Search dresses, fabrics, or categories...',
    allCategories: 'All Collections',
    freeShippingNote: 'Complimentary nationwide shipping across Pakistan on orders above',
  },
  ur: {
    navShop: 'شاپ',
    navCollections: 'کلیکشنز',
    navAbout: 'ہمارے بارے میں',
    navContact: 'رابطہ',
    navAccount: 'اکاؤنٹ',
    bag: 'بیگ',
    shopNow: 'ابھی خریدیں',
    exploreBridal: 'برائیڈل کلیکشن',
    heroKicker: 'گجرات ایٹیلیئر · لگژری کوٹیور اور پریٹ',
    heroTitle: 'آپ کا انداز، آپ کی شان',
    heroSubtitle:
      'خالص را سلک، مائیکرو ویلوٹ اور سوئس لان پر قدیم سنہری کڑھائی سے تیار کردہ پاکستانی خواتین کے شاہکار ملبوسات۔',
    newArrivals: 'نئی آمد',
    bestSellers: 'زیادہ فروخت ہونے والے',
    featuredCollections: 'نمایاں کلیکشنز',
    specialOffers: 'خصوصی آفرز',
    customerReviews: 'صارفین کی آراء',
    newsletterTitle: 'پرائیویٹ پری ویو لسٹ میں شامل ہوں',
    newsletterSubtitle:
      'گجرات سے نئے برائیڈل، فارمل اور لان کلیکشنز کی بروقت اطلاع حاصل کریں۔',
    subscribe: 'سبسکرائب کریں',
    addToCart: 'کارٹ میں شامل کریں',
    buyNow: 'ابھی خریدیں',
    outOfStock: 'اسٹاک ختم',
    inStock: 'دستیاب ہے',
    lowStock: 'محدود اسٹاک',
    selectSize: 'سائز منتخب کریں',
    selectColor: 'رنگ منتخب کریں',
    viewDetails: 'تفصیلات دیکھیں',
    orderViaWhatsapp: 'واٹس ایپ پر آرڈر کریں',
    checkout: 'چیک آؤٹ کریں',
    searchPlaceholder: 'لباس، کپڑا یا کلیکشن تلاش کریں...',
    allCategories: 'تمام کلیکشنز',
    freeShippingNote: 'پاکستان بھر میں مفت ڈلیوری، آرڈرز پر از',
  },
} as const;

export function t(lang: Language, key: keyof typeof DICT['en']): string {
  return DICT[lang][key] || DICT.en[key];
}

export function formatPKR(amount: number): string {
  return `PKR ${Math.round(amount).toLocaleString('en-PK')}`;
}
