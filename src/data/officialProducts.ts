import { ProductCategory } from '@/types';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  { id: 'cat-01', name: 'Mobile Chargers', description: 'Fast chargers, GaN adapters & wall chargers', sortOrder: 1, status: 'Active' },
  { id: 'cat-02', name: 'USB & Data Cables', description: 'Type-C, Micro USB, Lightning & braided cables', sortOrder: 2, status: 'Active' },
  { id: 'cat-03', name: 'Power Banks', description: 'High-capacity 10000mAh–20000mAh PD power banks', sortOrder: 3, status: 'Active' },
  { id: 'cat-04', name: 'Wired Earphones', description: 'In-ear Hi-Fi wired earphones with mic', sortOrder: 4, status: 'Active' },
  { id: 'cat-05', name: 'Wireless Earbuds & TWS', description: 'Bluetooth TWS earbuds & ANC neckbands', sortOrder: 5, status: 'Active' },
  { id: 'cat-06', name: 'Bluetooth Speakers', description: 'Portable wireless party & mini speakers', sortOrder: 6, status: 'Active' },
  { id: 'cat-07', name: 'Mobile Handsets', description: 'Halima Mobile feature & smart handsets', sortOrder: 7, status: 'Active' },
  { id: 'cat-08', name: 'Car Chargers & Mounts', description: 'Dual-port fast car chargers & holders', sortOrder: 8, status: 'Active' },
  { id: 'cat-09', name: 'Mobile Batteries', description: 'Original replacement & exclusive gold batteries', sortOrder: 9, status: 'Active' },
  { id: 'cat-10', name: 'LED & Lighting', description: 'Energy-saving LED bulbs, DC bulbs & panel lights', sortOrder: 10, status: 'Active' },
  { id: 'cat-11', name: 'Switches & Sockets', description: 'Gang Mirror series, modular switches & multi-plugs', sortOrder: 11, status: 'Active' },
  { id: 'cat-12', name: 'Circuit Breakers & Safety', description: 'SP, DP MCB circuit breakers & surge protectors', sortOrder: 12, status: 'Active' },
  { id: 'cat-13', name: 'Computer & Desk Gadgets', description: 'Wireless mice, keyboards & laptop stands', sortOrder: 13, status: 'Active' },
  { id: 'cat-14', name: 'Home & Kitchen Appliances', description: 'Electric kettles, irons & mini home appliances', sortOrder: 14, status: 'Active' },
  { id: 'cat-15', name: 'Screen & Device Protection', description: 'Tempered glass, protective cases & cleaning kits', sortOrder: 15, status: 'Active' },
];

export interface OfficialSeedProduct {
  name: string;
  sku: string;
  categoryId: string;
  brand: 'Halima Telecom' | 'HTE' | 'HG Electrical' | 'Halima Mobile' | 'TIP Accessories' | 'Halima Home';
  sellingPrice: number;
  purchasePrice: number;
  isVerifiedOfficial: boolean;
  warrantyMonths: number;
}

// Verified Halima Group catalog entries from halimagroup.com + representative consumer electronics
export const OFFICIAL_SEED_PRODUCTS: OfficialSeedProduct[] = [
  { name: 'GaN65 Fast Wall Charger 65W', sku: 'HT-GAN65', categoryId: 'cat-01', brand: 'Halima Telecom', sellingPrice: 1450, purchasePrice: 980, isVerifiedOfficial: true, warrantyMonths: 12 },
  { name: 'HT-19 Turbo Charger 2.4A', sku: 'HT-19', categoryId: 'cat-01', brand: 'Halima Telecom', sellingPrice: 380, purchasePrice: 240, isVerifiedOfficial: true, warrantyMonths: 6 },
  { name: 'HT-14 Compact Charger', sku: 'HT-14', categoryId: 'cat-01', brand: 'Halima Telecom', sellingPrice: 320, purchasePrice: 205, isVerifiedOfficial: true, warrantyMonths: 6 },
  { name: 'HT-20 Roar Fast Charger', sku: 'HT-20', categoryId: 'cat-01', brand: 'Halima Telecom', sellingPrice: 460, purchasePrice: 295, isVerifiedOfficial: true, warrantyMonths: 12 },
  { name: 'HT-QC-1 Quick Charge 3.0 Adapter', sku: 'HT-QC-1', categoryId: 'cat-01', brand: 'Halima Telecom', sellingPrice: 550, purchasePrice: 360, isVerifiedOfficial: true, warrantyMonths: 12 },
  { name: 'HTE LED Travel Charger Q31', sku: 'HTE-Q31', categoryId: 'cat-01', brand: 'HTE', sellingPrice: 420, purchasePrice: 270, isVerifiedOfficial: true, warrantyMonths: 6 },
  { name: 'HTE 2-USB 3.1A Fast Adapter Q42', sku: 'HTE-Q42', categoryId: 'cat-01', brand: 'HTE', sellingPrice: 490, purchasePrice: 315, isVerifiedOfficial: true, warrantyMonths: 12 },
  { name: 'PD-10 Type-C Power Delivery Charger', sku: 'HT-PD10', categoryId: 'cat-01', brand: 'Halima Telecom', sellingPrice: 780, purchasePrice: 510, isVerifiedOfficial: true, warrantyMonths: 12 },
  { name: 'QC-42-PRO Dual Port Charger', sku: 'HT-QC42P', categoryId: 'cat-01', brand: 'Halima Telecom', sellingPrice: 640, purchasePrice: 420, isVerifiedOfficial: true, warrantyMonths: 12 },
  { name: 'HT-C1 Braided Data Cable', sku: 'HT-C1', categoryId: 'cat-02', brand: 'Halima Telecom', sellingPrice: 210, purchasePrice: 125, isVerifiedOfficial: true, warrantyMonths: 6 },
  { name: 'HTE Metal USB Fast Cable', sku: 'HTE-MC01', categoryId: 'cat-02', brand: 'HTE', sellingPrice: 260, purchasePrice: 155, isVerifiedOfficial: true, warrantyMonths: 6 },
  { name: 'Q-102 High-Speed Data Cable', sku: 'HT-Q102C', categoryId: 'cat-02', brand: 'Halima Telecom', sellingPrice: 190, purchasePrice: 110, isVerifiedOfficial: true, warrantyMonths: 6 },
  { name: 'T-102 Type-C Sync Cable', sku: 'HT-T102C', categoryId: 'cat-02', brand: 'Halima Telecom', sellingPrice: 230, purchasePrice: 138, isVerifiedOfficial: true, warrantyMonths: 6 },
  { name: 'HT-5 Power Bank 10000mAh', sku: 'HT-PB5', categoryId: 'cat-03', brand: 'Halima Telecom', sellingPrice: 1350, purchasePrice: 920, isVerifiedOfficial: true, warrantyMonths: 12 },
  { name: 'HTE Exclusive 10000mAh Power Bank', sku: 'HTE-PB10', categoryId: 'cat-03', brand: 'HTE', sellingPrice: 1480, purchasePrice: 990, isVerifiedOfficial: true, warrantyMonths: 12 },
  { name: 'HG-E1 Hi-Fi Wired Earphone', sku: 'HG-E1', categoryId: 'cat-04', brand: 'Halima Telecom', sellingPrice: 280, purchasePrice: 165, isVerifiedOfficial: true, warrantyMonths: 6 },
  { name: 'HG-E3 Bass Boost Earphone', sku: 'HG-E3', categoryId: 'cat-04', brand: 'Halima Telecom', sellingPrice: 340, purchasePrice: 205, isVerifiedOfficial: true, warrantyMonths: 6 },
  { name: 'HG-E4 Metal Shell Earphone', sku: 'HG-E4', categoryId: 'cat-04', brand: 'Halima Telecom', sellingPrice: 390, purchasePrice: 235, isVerifiedOfficial: true, warrantyMonths: 6 },
  { name: 'HG-E6 Studio Stereo Earphone', sku: 'HG-E6', categoryId: 'cat-04', brand: 'Halima Telecom', sellingPrice: 440, purchasePrice: 270, isVerifiedOfficial: true, warrantyMonths: 6 },
  { name: 'HG-A6-Pro Wireless TWS Earbuds', sku: 'HG-A6P', categoryId: 'cat-05', brand: 'TIP Accessories', sellingPrice: 1650, purchasePrice: 1120, isVerifiedOfficial: true, warrantyMonths: 12 },
  { name: 'HG-A3 True Wireless Earbuds', sku: 'HG-A3', categoryId: 'cat-05', brand: 'TIP Accessories', sellingPrice: 1250, purchasePrice: 840, isVerifiedOfficial: true, warrantyMonths: 12 },
  { name: 'HG-A5 Sports Neckband Bluetooth', sku: 'HG-A5', categoryId: 'cat-05', brand: 'TIP Accessories', sellingPrice: 980, purchasePrice: 650, isVerifiedOfficial: true, warrantyMonths: 12 },
  { name: 'HG-A7 ANC Wireless Earbuds', sku: 'HG-A7', categoryId: 'cat-05', brand: 'TIP Accessories', sellingPrice: 1950, purchasePrice: 1320, isVerifiedOfficial: true, warrantyMonths: 12 },
  { name: 'HG-N1 Magnetic Bluetooth Neckband', sku: 'HG-N1', categoryId: 'cat-05', brand: 'Halima Telecom', sellingPrice: 890, purchasePrice: 590, isVerifiedOfficial: true, warrantyMonths: 6 },
  { name: 'HG-N5 Pro Endurance Neckband', sku: 'HG-N5', categoryId: 'cat-05', brand: 'Halima Telecom', sellingPrice: 1150, purchasePrice: 770, isVerifiedOfficial: true, warrantyMonths: 12 },
  { name: 'HG-H2 Portable Bluetooth Speaker', sku: 'HG-H2', categoryId: 'cat-06', brand: 'TIP Accessories', sellingPrice: 1550, purchasePrice: 1050, isVerifiedOfficial: true, warrantyMonths: 12 },
  { name: 'HG-H4 Bass Boom Wireless Speaker', sku: 'HG-H4', categoryId: 'cat-06', brand: 'TIP Accessories', sellingPrice: 2250, purchasePrice: 1520, isVerifiedOfficial: true, warrantyMonths: 12 },
  { name: 'T1 Spark Dual-SIM Feature Phone', sku: 'HM-T1S', categoryId: 'cat-07', brand: 'Halima Mobile', sellingPrice: 1650, purchasePrice: 1280, isVerifiedOfficial: true, warrantyMonths: 12 },
  { name: 'T3 Big Battery Mobile Handset', sku: 'HM-T3', categoryId: 'cat-07', brand: 'Halima Mobile', sellingPrice: 1890, purchasePrice: 1470, isVerifiedOfficial: true, warrantyMonths: 12 },
  { name: 'HM01 Classic Feature Phone', sku: 'HM-01', categoryId: 'cat-07', brand: 'Halima Mobile', sellingPrice: 1490, purchasePrice: 1150, isVerifiedOfficial: true, warrantyMonths: 12 },
  { name: 'H-2 Mini Pocket Mobile', sku: 'HM-H2M', categoryId: 'cat-07', brand: 'Halima Mobile', sellingPrice: 1390, purchasePrice: 1080, isVerifiedOfficial: true, warrantyMonths: 12 },
  { name: 'H-1 Fire Rugged Mobile', sku: 'HM-H1F', categoryId: 'cat-07', brand: 'Halima Mobile', sellingPrice: 2150, purchasePrice: 1680, isVerifiedOfficial: true, warrantyMonths: 12 },
  { name: 'HT-42 Dual USB Car Charger', sku: 'HT-42', categoryId: 'cat-08', brand: 'Halima Telecom', sellingPrice: 410, purchasePrice: 260, isVerifiedOfficial: true, warrantyMonths: 6 },
  { name: 'HT-43 Fast PD Car Charger', sku: 'HT-43', categoryId: 'cat-08', brand: 'Halima Telecom', sellingPrice: 520, purchasePrice: 340, isVerifiedOfficial: true, warrantyMonths: 12 },
  { name: 'HTE Exclusive Series Gold Battery', sku: 'HTE-BAT-G', categoryId: 'cat-09', brand: 'HTE', sellingPrice: 320, purchasePrice: 195, isVerifiedOfficial: true, warrantyMonths: 6 },
  { name: 'HG-P1+ Power Lithium Cell', sku: 'HG-P1P', categoryId: 'cat-09', brand: 'Halima Telecom', sellingPrice: 350, purchasePrice: 215, isVerifiedOfficial: true, warrantyMonths: 6 },
  { name: 'HG LED 55W High-Lumen Bulb', sku: 'HG-LED55', categoryId: 'cat-10', brand: 'HG Electrical', sellingPrice: 480, purchasePrice: 310, isVerifiedOfficial: true, warrantyMonths: 24 },
  { name: 'HG LED 12W Daylight Bulb', sku: 'HG-LED12', categoryId: 'cat-10', brand: 'HG Electrical', sellingPrice: 165, purchasePrice: 105, isVerifiedOfficial: true, warrantyMonths: 24 },
  { name: 'HG LED DC Solar Emergency Bulb', sku: 'HG-DC12', categoryId: 'cat-10', brand: 'HG Electrical', sellingPrice: 210, purchasePrice: 135, isVerifiedOfficial: true, warrantyMonths: 12 },
  { name: 'HG LED Concealed Panel Light 18W', sku: 'HG-PNL18', categoryId: 'cat-10', brand: 'HG Electrical', sellingPrice: 390, purchasePrice: 250, isVerifiedOfficial: true, warrantyMonths: 24 },
  { name: 'HG Gang Mirror Series 4-Gang Switch', sku: 'HG-GM4', categoryId: 'cat-11', brand: 'HG Electrical', sellingPrice: 420, purchasePrice: 270, isVerifiedOfficial: true, warrantyMonths: 60 },
  { name: 'HG Gang 3-Color Modular Switch', sku: 'HG-G3C', categoryId: 'cat-11', brand: 'HG Electrical', sellingPrice: 350, purchasePrice: 225, isVerifiedOfficial: true, warrantyMonths: 60 },
  { name: 'HG Circuit Breaker DP 32A 6kA', sku: 'HG-CB-DP32', categoryId: 'cat-12', brand: 'HG Electrical', sellingPrice: 490, purchasePrice: 320, isVerifiedOfficial: true, warrantyMonths: 36 },
  { name: 'HG Circuit Breaker SP 16A 6kA', sku: 'HG-CB-SP16', categoryId: 'cat-12', brand: 'HG Electrical', sellingPrice: 240, purchasePrice: 155, isVerifiedOfficial: true, warrantyMonths: 36 },
];
