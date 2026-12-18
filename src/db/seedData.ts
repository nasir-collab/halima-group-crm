import { db } from './database';
import {
  BD_DIVISIONS,
  BD_DISTRICTS,
  BD_TERRITORIES,
  BD_BRANCHES,
  BD_WAREHOUSES,
  BD_ROUTES,
} from '@/data/bdLocations';
import { DEMO_USERS } from '@/data/demoAccounts';
import { PRODUCT_CATEGORIES, OFFICIAL_SEED_PRODUCTS } from '@/data/officialProducts';
import {
  Lead,
  Customer,
  Distributor,
  DistributorStage,
  Retailer,
  RetailerStage,
  Supplier,
  Product,
  ProductBatch,
  StockMovement,
  StockAdjustment,
  Quotation,
  SalesOrder,
  Invoice,
  PurchaseOrder,
  CustomerPayment,
  SupplierPayment,
  SalesReturn,
  PurchaseReturn,
  Driver,
  Vehicle,
  Delivery,
  ExpenseCategory,
  Expense,
  Salesperson,
  CommissionPayout,
  FanClubMember,
  FanClubTier,
  RewardItem,
  RewardRedemption,
  WhatsAppConversation,
  WhatsAppCampaign,
  PromotionalOffer,
  SupportTicket,
  ApprovalRequest,
  AppNotification,
  AuditLog,
  AppSettings,
  PaymentMethod,
} from '@/types';

// Deterministic Mulberry32 PRNG
function createRng(seed: number) {
  let a = seed;
  return () => {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST_NAMES = [
  'Rahim', 'Karim', 'Tariq', 'Hasan', 'Mahmud', 'Kamrul', 'Sajjad', 'Imran', 'Tanvir', 'Nayeem',
  'Farhan', 'Shafiq', 'Anis', 'Mizan', 'Rafiq', 'Sohel', 'Rakib', 'Mehedi', 'Ashraf', 'Zakir',
  'Nusrat', 'Farhana', 'Tasnim', 'Sadia', 'Sumaiya', 'Sabina', 'Jannat', 'Maliha', 'Fariha', 'Tania',
];
const LAST_NAMES = [
  'Uddin', 'Ahmed', 'Hossain', 'Rahman', 'Islam', 'Chowdhury', 'Bhuiyan', 'Sikder', 'Khan', 'Mia',
  'Sarker', 'Talukder', 'Patwary', 'Majumder', 'Barua', 'Das', 'Alam', 'Karim', 'Molla', 'Biswas',
];
const BIZ_PREFIXES = [
  'Dhaka Mobile', 'Eastern Telecom', 'Cumilla Digital', 'Sylhet Mobile', 'Smart Gadget', 'Prime Electronics',
  'City Mobile', 'Star Telecom', 'Rahman Electronics', 'Metro Mobile', 'Bengal Tech', 'Padma Telecom',
  'Jamuna Electronics', 'Meghna Gadget', 'Surma Mobile', 'Sundarban Tech', 'Chattogram Hub', 'Rajshahi Digital',
  'Bogura Telecom', 'Khulna Power', 'Barishal Gadget', 'Rangpur Mobile', 'Mymensingh Telecom', 'Gazipur Electronics',
];
const BIZ_SUFFIXES = [
  'Distribution', 'Traders', 'Enterprise', 'Point', 'House', 'Corner', 'Hub', 'Solutions', 'Mart', 'Syndicate',
];

function pad(n: number, len = 3) {
  return String(n).padStart(len, '0');
}

function isoDateDaysAgo(now: Date, daysAgo: number): string {
  const d = new Date(now.getTime() - daysAgo * 86400000);
  return d.toISOString().slice(0, 10);
}

function isoTimestampDaysAgo(now: Date, daysAgo: number, hour = 11): string {
  const d = new Date(now.getTime() - daysAgo * 86400000);
  d.setHours(hour, Math.floor((daysAgo * 17) % 59), 0, 0);
  return d.toISOString();
}

function docCode(prefix: string, dateStr: string, seq: number): string {
  return `${prefix}-${dateStr.replace(/-/g, '')}-${pad(seq, 3)}`;
}

export async function ensureSeeded(forceReset = false): Promise<void> {
  if (!forceReset) {
    const count = await db.products.count();
    if (count > 0) return;
  }

  const rand = createRng(20261218);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
  const randInt = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min;
  const fullName = () => `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
  const maskedPhone = (prefix: string, idx: number) => `+880 ${prefix}XX-${String(100000 + (idx * 7919) % 899999).slice(0, 6)}`;
  const now = new Date();

  // 1. Settings
  const settings: AppSettings = {
    id: 'default',
    companyName: 'Halima Group',
    tagline: 'Leading Handheld Device Accessories & Electrical Manufacturer in Bangladesh',
    address: 'Halima Siraj Tower, Block-C, Holding-1261, Ward-09, Chandpur, Adorsho Sadar, Cumilla-3500, Bangladesh',
    phone: '+880 1700-001000',
    email: 'info@halimagroup.com',
    website: 'https://halimagroup.com',
    currencySymbol: '৳',
    taxRateDefault: 5,
    financialYear: 'FY 2026-2027',
    defaultPaymentTermsDays: 15,
    invoicePrefix: 'INV',
    quotationPrefix: 'QT',
    poPrefix: 'PO',
    autoApproveAdminExpenses: true,
    joiningBonusPoints: 100,
    pointsPer100Bdt: 2,
    referralBonusPoints: 150,
    birthdayBonusPoints: 200,
    whatsappConnectedMock: true,
    emailSmtpMock: 'smtp.halimagroup.com (Simulated)',
    smsGatewayMock: 'SSLWireless BD Gateway (Simulated)',
  };

  // 2. Salespersons (50)
  const salespersons: Salesperson[] = Array.from({ length: 50 }, (_, i) => {
    const branch = BD_BRANCHES[i % BD_BRANCHES.length];
    const territory = BD_TERRITORIES[i % BD_TERRITORIES.length];
    const designation: Salesperson['designation'] =
      i < 5 ? 'Regional Sales Manager' : i < 15 ? 'Area Sales Manager' : 'Sales Representative';
    const name = i === 0 ? 'Rakibul Islam' : fullName();
    return {
      id: `sp-${pad(i + 1)}`,
      empCode: `EMP-${pad(101 + i, 4)}`,
      name,
      designation,
      phone: maskedPhone('171', i + 10),
      email: `sp${i + 1}@halimademo.bd`,
      branchId: branch.id,
      territoryId: territory.id,
      monthlyTarget: designation === 'Regional Sales Manager' ? 3500000 : designation === 'Area Sales Manager' ? 1800000 : 850000,
      commissionRate: designation === 'Sales Representative' ? 2.5 : 1.5,
      attendanceToday: i % 7 === 0 ? 'Leave' : i % 3 === 0 ? 'Present' : 'Field Visit',
      status: 'Active',
    };
  });

  // 3. Suppliers (50)
  const supplierCategories = ['Raw Lithium & Cells', 'PCB & IC Components', 'Molded Plastic Casings', 'Packaging & Print', 'Copper & Wiring', 'Finished OEM Electronics'];
  const suppliers: Supplier[] = Array.from({ length: 50 }, (_, i) => {
    const dist = BD_DISTRICTS[i % BD_DISTRICTS.length];
    const compName = i < 6
      ? ['Shenzhen GaN Tech Co. (Demo)', 'Dhaka Polymer Packaging Ltd.', 'Cumilla Copper Wire Ind.', 'Bengal Precision PCB Ltd.', 'Chattogram Logistics Import', 'Apex Battery Cells Co.'][i]
      : `${pick(BIZ_PREFIXES)} Supply ${pad(i + 1, 2)}`;
    return {
      id: `sup-${pad(i + 1)}`,
      supplierCode: `SUP-${pad(i + 1, 3)}`,
      companyName: compName,
      contactPerson: fullName(),
      phone: maskedPhone('181', i + 20),
      whatsapp: maskedPhone('181', i + 20),
      email: `supplier${i + 1}@halimademo.bd`,
      category: supplierCategories[i % supplierCategories.length],
      address: `Industrial Plot ${10 + i}, ${dist.name}`,
      city: dist.name,
      taxId: `BIN-00${120000 + i}-0402`,
      paymentTermsDays: [15, 30, 45][i % 3],
      bankDetails: `Dutch-Bangla Bank • A/C ****${1200 + i}`,
      openingBalance: 0,
      currentBalance: 0,
      status: i === 48 ? 'Inactive' : 'Active',
      createdAt: isoDateDaysAgo(now, 320),
    };
  });

  // 4. Products (200)
  const brands: Product['brand'][] = ['Halima Telecom', 'HTE', 'HG Electrical', 'Halima Mobile', 'TIP Accessories', 'Halima Home'];
  const products: Product[] = Array.from({ length: 200 }, (_, i) => {
    if (i < OFFICIAL_SEED_PRODUCTS.length) {
      const o = OFFICIAL_SEED_PRODUCTS[i];
      const cat = PRODUCT_CATEGORIES.find((c) => c.id === o.categoryId) || PRODUCT_CATEGORIES[0];
      return {
        id: `prd-${pad(i + 1)}`,
        sku: o.sku,
        productCode: `PRD-${pad(i + 1, 4)}`,
        name: o.name,
        categoryId: cat.id,
        categoryName: cat.name,
        brand: o.brand,
        unit: o.categoryId === 'cat-07' ? 'Box' : 'Pcs',
        purchasePrice: o.purchasePrice,
        sellingPrice: o.sellingPrice,
        distributorPrice: Math.round(o.sellingPrice * 0.78),
        retailerPrice: Math.round(o.sellingPrice * 0.88),
        currentStock: 0,
        quarantineStock: i % 12 === 0 ? 15 : 0,
        minStockLevel: 80,
        taxRate: 5,
        hasExpiry: o.categoryId === 'cat-09' || o.categoryId === 'cat-03',
        barcode: `8941100${String(100000 + i).slice(0, 6)}`,
        imageUrl: '',
        weightGrams: 85 + (i % 6) * 40,
        warrantyMonths: o.warrantyMonths,
        isVerifiedOfficial: true,
        description: `Official Halima Group ${o.name} engineered for durability and surge safety across Bangladesh.`,
        status: 'Active',
      };
    }
    const cat = PRODUCT_CATEGORIES[i % PRODUCT_CATEGORIES.length];
    const brand = brands[i % brands.length];
    const baseCost = 90 + ((i * 37) % 1400);
    const sellPrice = Math.round(baseCost * 1.42);
    return {
      id: `prd-${pad(i + 1)}`,
      sku: `HGD-${cat.id.replace('cat-', 'C')}-${pad(i + 1, 3)}`,
      productCode: `PRD-${pad(i + 1, 4)}`,
      name: `${brand} ${cat.name.split(' ')[0]} Series-${i + 1} (Demo Catalogue)`,
      categoryId: cat.id,
      categoryName: cat.name,
      brand,
      unit: i % 5 === 0 ? 'Box' : 'Pcs',
      purchasePrice: baseCost,
      sellingPrice: sellPrice,
      distributorPrice: Math.round(sellPrice * 0.78),
      retailerPrice: Math.round(sellPrice * 0.88),
      currentStock: 0,
      quarantineStock: i % 25 === 0 ? 8 : 0,
      minStockLevel: 60 + (i % 4) * 20,
      taxRate: 5,
      hasExpiry: cat.id === 'cat-09' || cat.id === 'cat-03',
      barcode: `8941200${String(200000 + i).slice(0, 6)}`,
      imageUrl: '',
      weightGrams: 65 + (i % 8) * 35,
      warrantyMonths: [6, 12, 24][i % 3],
      isVerifiedOfficial: false,
      description: `Demo catalogue item for ${cat.name} distributed under Halima Group network.`,
      status: i === 198 ? 'Inactive' : 'Active',
    };
  });

  // 5. Product Batches (500) -> Reconciles directly to product.currentStock!
  const batches: ProductBatch[] = Array.from({ length: 500 }, (_, i) => {
    const product = products[i % products.length];
    const wh = BD_WAREHOUSES[i % BD_WAREHOUSES.length];
    const sup = suppliers[i % suppliers.length];
    const qtyReceived = 150 + (i % 7) * 60;
    // Make ~15 products intentionally low stock by setting low remaining qty on their batches
    const isLowStockTarget = i % 200 >= 185;
    const isExpiredBatch = product.hasExpiry && i % 29 === 0;
    const isExpiringSoon = product.hasExpiry && !isExpiredBatch && i % 17 === 0;
    const qtyRemaining = isLowStockTarget ? 12 + (i % 18) : 60 + (i % 6) * 45;
    const mfgDate = isoDateDaysAgo(now, 180 - (i % 90));
    let expiryDate: string | undefined = undefined;
    if (product.hasExpiry) {
      if (isExpiredBatch) expiryDate = isoDateDaysAgo(now, 12);
      else if (isExpiringSoon) expiryDate = isoDateDaysAgo(now, -(5 + (i % 20)));
      else expiryDate = isoDateDaysAgo(now, -(120 + (i % 240)));
    }
    const status: ProductBatch['status'] = isExpiredBatch
      ? 'Expired'
      : qtyRemaining === 0
      ? 'Depleted'
      : 'Active';
    if (status === 'Active') {
      product.currentStock += qtyRemaining;
    }
    return {
      id: `bat-${pad(i + 1, 4)}`,
      batchNo: `BCH-${2026}-${pad(i + 1, 4)}`,
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      warehouseId: wh.id,
      poNumber: `PO-20260901-${pad((i % 90) + 1)}`,
      supplierId: sup.id,
      mfgDate,
      expiryDate,
      qtyReceived,
      qtyRemaining,
      costPrice: product.purchasePrice,
      status,
    };
  });

  // 6. Distributors (100)
  const pendingStages: DistributorStage[] = [
    'New Application',
    'Document Pending',
    'Under Verification',
    'Field Verification',
    'Finance Review',
    'Management Approval',
    'Agreement Pending',
  ];
  const distributors: Distributor[] = Array.from({ length: 100 }, (_, i) => {
    const dist = BD_DISTRICTS[i % BD_DISTRICTS.length];
    const territory = BD_TERRITORIES[i % BD_TERRITORIES.length];
    const sp = salespersons[i % salespersons.length];
    const isPending = i >= 80 && i < 96;
    const isSuspended = i >= 96;
    const stage: DistributorStage = isPending
      ? pendingStages[i % pendingStages.length]
      : isSuspended
      ? 'Suspended'
      : 'Active Distributor';
    const bizName =
      i === 0
        ? 'Dhaka Mobile Distribution'
        : i === 1
        ? 'Eastern Telecom Traders'
        : i === 2
        ? 'Cumilla Digital Enterprise'
        : `${BIZ_PREFIXES[i % BIZ_PREFIXES.length]} ${BIZ_SUFFIXES[(i + 3) % BIZ_SUFFIXES.length]}`;
    const latOffset = (rand() - 0.5) * 0.14;
    const lngOffset = (rand() - 0.5) * 0.14;
    const createdDaysAgo = isPending ? randInt(1, 20) : randInt(40, 340);
    return {
      id: `dist-${pad(i + 1)}`,
      distributorCode: `DIST-${pad(i + 1, 4)}`,
      applicationNo: `DAPP-${pad(i + 1, 4)}`,
      businessName: bizName,
      ownerName: fullName(),
      mobile: maskedPhone('171', 100 + i),
      whatsapp: maskedPhone('171', 100 + i),
      email: `dist${i + 1}@halimademo.bd`,
      businessType: ['Sole Proprietorship', 'Partnership', 'Private Limited'][i % 3] as Distributor['businessType'],
      yearsInBusiness: 3 + (i % 14),
      currentBrands: 'Halima Telecom, HG Electrical, HTE',
      monthlyTurnover: 1200000 + (i % 8) * 350000,
      employeeCount: 6 + (i % 18),
      divisionId: dist.divisionId,
      districtId: dist.id,
      upazila: `${dist.name} Sadar`,
      postalCode: `${1000 + (i % 80) * 10}`,
      address: `Plot ${12 + i}, Electronics Market, ${dist.name}`,
      warehouseAddress: `Godown ${3 + (i % 9)}, Station Road, ${dist.name}`,
      lat: Number((dist.lat + latOffset).toFixed(4)),
      lng: Number((dist.lng + lngOffset).toFixed(4)),
      requestedCreditLimit: 1500000 + (i % 5) * 500000,
      approvedCreditLimit: isPending ? 0 : 1200000 + (i % 5) * 400000,
      securityDeposit: 300000 + (i % 4) * 100000,
      paymentTermsDays: [15, 21, 30][i % 3],
      bankReference: `Islami Bank Bangladesh • ${dist.name} Br.`,
      expectedMonthlySales: 1800000 + (i % 6) * 300000,
      warehouseCapacitySqFt: 1800 + (i % 7) * 400,
      territoryId: territory.id,
      salesManagerId: salespersons[i % 5].id,
      salesRepId: sp.id,
      productCategories: ['Mobile Chargers', 'Power Banks', 'LED & Lighting', 'Halima Mobile'],
      priceListTier: i < 25 ? 'Tier A (National)' : i < 65 ? 'Tier B (Regional)' : 'Tier C (Standard)',
      monthlyTarget: 1500000 + (i % 6) * 250000,
      achievedSales: isPending ? 0 : 950000 + (i % 7) * 220000,
      currentBalance: 0,
      stage,
      kycStatus: isPending ? (i % 2 === 0 ? 'In Review' : 'Pending') : 'Verified',
      agreementSigned: !isPending,
      documents: [
        { id: `doc-${i}-1`, docType: 'National ID', fileName: `nid_${i + 1}.pdf`, maskedNumber: `NID-****-${4000 + i}`, status: isPending && i % 3 === 0 ? 'Pending' : 'Verified', uploadedAt: isoDateDaysAgo(now, createdDaysAgo) },
        { id: `doc-${i}-2`, docType: 'Trade Licence', fileName: `trade_${i + 1}.pdf`, maskedNumber: `TL-${dist.name.slice(0, 3).toUpperCase()}-****${100 + i}`, status: isPending && i % 2 === 0 ? 'Pending' : 'Verified', uploadedAt: isoDateDaysAgo(now, createdDaysAgo) },
        { id: `doc-${i}-3`, docType: 'TIN Certificate', fileName: `tin_${i + 1}.pdf`, maskedNumber: `TIN-****-${7000 + i}`, status: isPending ? 'Pending' : 'Verified', uploadedAt: isoDateDaysAgo(now, createdDaysAgo) },
      ],
      retailerCount: 0,
      status: isPending ? 'Pending' : isSuspended ? 'Suspended' : 'Active',
      createdAt: isoDateDaysAgo(now, createdDaysAgo),
      timeline: [
        { id: `tl-${i}-1`, stage: 'New Application', action: 'Application submitted online', by: 'System', at: isoTimestampDaysAgo(now, createdDaysAgo) },
        ...(!isPending ? [{ id: `tl-${i}-2`, stage: 'Active Distributor', action: 'KYC verified & activated by Management', by: 'Md. Arifur Rahman', at: isoTimestampDaysAgo(now, Math.max(1, createdDaysAgo - 5)) }] : []),
      ],
    };
  });

  const activeDistributors = distributors.filter((d) => d.status === 'Active');

  // 7. Retailers (1,500)
  const retailerStages: RetailerStage[] = ['Registration', 'Mobile Verification', 'Distributor Mapping', 'Document Verification', 'Field Verification', 'Approval'];
  const retailers: Retailer[] = Array.from({ length: 1500 }, (_, i) => {
    const parentDist = activeDistributors[i % activeDistributors.length];
    const distObj = BD_DISTRICTS.find((d) => d.id === parentDist.districtId) || BD_DISTRICTS[0];
    const isPending = i >= 1440 && i < 1475;
    const isInactive = i >= 1475 && i < 1490;
    const isBlocked = i >= 1490;
    if (!isPending && !isInactive && !isBlocked) {
      parentDist.retailerCount += 1;
    }
    const shopName =
      i === 0
        ? 'Smart Gadget House'
        : i === 1
        ? 'Sylhet Mobile Point'
        : i === 2
        ? 'Prime Electronics'
        : `${BIZ_PREFIXES[(i + 5) % BIZ_PREFIXES.length]} ${BIZ_SUFFIXES[(i + 1) % BIZ_SUFFIXES.length]} #${i + 1}`;
    return {
      id: `ret-${pad(i + 1, 4)}`,
      retailerCode: `RET-${pad(i + 1, 5)}`,
      shopName,
      ownerName: fullName(),
      phone: maskedPhone('181', 1000 + i),
      whatsapp: maskedPhone('181', 1000 + i),
      email: `retailer${i + 1}@halimademo.bd`,
      shopCategory: ['Mobile & Gadgets', 'Electrical & Lighting', 'Electronics Showroom', 'General Telecom'][i % 4] as Retailer['shopCategory'],
      registrationSource: ['Distributor Invitation', 'Salesperson Registration', 'WhatsApp Registration', 'QR Code Registration', 'Admin Registration', 'Public Link'][i % 6] as Retailer['registrationSource'],
      nidMasked: `NID-****-${1000 + (i % 8999)}`,
      tradeLicenceMasked: `TL-****-${2000 + (i % 7999)}`,
      divisionId: distObj.divisionId,
      districtId: distObj.id,
      upazila: `${distObj.name} Sadar`,
      address: `Shop ${10 + (i % 90)}, Main Bazar, ${distObj.name}`,
      lat: Number((distObj.lat + (rand() - 0.5) * 0.16).toFixed(4)),
      lng: Number((distObj.lng + (rand() - 0.5) * 0.16).toFixed(4)),
      distributorId: parentDist.id,
      salespersonId: parentDist.salesRepId,
      monthlyPurchaseEstimate: 120000 + (i % 9) * 35000,
      preferredCategories: ['Mobile Chargers', 'USB & Data Cables', 'LED & Lighting'],
      paymentTermsDays: 7,
      creditLimit: 150000 + (i % 5) * 50000,
      currentBalance: 0,
      loyaltyPoints: 250 + (i % 25) * 120,
      stage: isPending ? retailerStages[i % retailerStages.length] : 'Active Retailer',
      status: isPending ? 'Pending' : isBlocked ? 'Blocked' : isInactive ? 'Inactive' : 'Active',
      createdAt: isoDateDaysAgo(now, randInt(1, 350)),
    };
  });

  // 8. Customers (500 additional + linked distributor accounts for unified AR/Invoicing)
  // First 100 distributor customer accounts + 500 direct/wholesale/retail accounts = 600 customer records
  const customers: Customer[] = [
    ...distributors.map((d, idx) => ({
      id: `cust-d-${pad(idx + 1)}`,
      customerCode: d.distributorCode,
      businessName: d.businessName,
      contactPerson: d.ownerName,
      phone: d.mobile,
      whatsapp: d.whatsapp,
      email: d.email,
      address: d.address,
      divisionId: d.divisionId,
      districtId: d.districtId,
      city: BD_DISTRICTS.find((x) => x.id === d.districtId)?.name || 'Dhaka',
      taxId: `BIN-DIST-${1000 + idx}`,
      customerType: 'Distributor' as const,
      groupName: d.priceListTier,
      creditLimit: d.approvedCreditLimit || 500000,
      openingBalance: 0,
      currentBalance: 0,
      paymentTermsDays: d.paymentTermsDays,
      assignedSalespersonId: d.salesRepId,
      routeId: BD_ROUTES[idx % BD_ROUTES.length].id,
      status: d.status === 'Suspended' ? ('Blocked' as const) : d.status === 'Pending' ? ('Inactive' as const) : ('Active' as const),
      distributorId: d.id,
      createdAt: d.createdAt,
    })),
    ...Array.from({ length: 500 }, (_, i) => {
      const dist = BD_DISTRICTS[i % BD_DISTRICTS.length];
      const sp = salespersons[i % salespersons.length];
      const cType: Customer['customerType'] = i % 3 === 0 ? 'Wholesale' : 'Retail';
      const isBlocked = i >= 492;
      const isInactive = i >= 480 && i < 492;
      return {
        id: `cust-${pad(i + 1)}`,
        customerCode: `CUS-${pad(i + 1, 4)}`,
        businessName: `${BIZ_PREFIXES[(i + 2) % BIZ_PREFIXES.length]} ${BIZ_SUFFIXES[(i + 4) % BIZ_SUFFIXES.length]} C${i + 1}`,
        contactPerson: fullName(),
        phone: maskedPhone('191', 2000 + i),
        whatsapp: maskedPhone('191', 2000 + i),
        email: `customer${i + 1}@halimademo.bd`,
        address: `Holding ${22 + i}, Commercial Road, ${dist.name}`,
        divisionId: dist.divisionId,
        districtId: dist.id,
        city: dist.name,
        taxId: `TIN-CUS-${2000 + i}`,
        customerType: cType,
        groupName: cType === 'Wholesale' ? 'Key Wholesale' : 'Direct Retail',
        creditLimit: cType === 'Wholesale' ? 600000 : 200000,
        openingBalance: 0,
        currentBalance: 0,
        paymentTermsDays: cType === 'Wholesale' ? 15 : 7,
        assignedSalespersonId: sp.id,
        routeId: BD_ROUTES[i % BD_ROUTES.length].id,
        status: (isBlocked ? 'Blocked' : isInactive ? 'Inactive' : 'Active') as Customer['status'],
        createdAt: isoDateDaysAgo(now, randInt(10, 360)),
      };
    }),
  ];

  // 9. Leads (500)
  const leadStages: Lead['stage'][] = ['New', 'Contacted', 'Qualified', 'Proposal Sent', 'Negotiation', 'Converted', 'Lost'];
  const leadSources: Lead['source'][] = ['Website', 'WhatsApp Fan Club', 'Field Visit', 'Distributor Referral', 'Trade Fair', 'Phone Inquiry'];
  const leads: Lead[] = Array.from({ length: 500 }, (_, i) => {
    const dist = BD_DISTRICTS[i % BD_DISTRICTS.length];
    const stage = leadStages[i % leadStages.length];
    const daysAgo = randInt(0, 120);
    return {
      id: `lead-${pad(i + 1)}`,
      leadNo: `LD-${pad(i + 1, 4)}`,
      businessName: `${pick(BIZ_PREFIXES)} ${pick(BIZ_SUFFIXES)}`,
      contactName: fullName(),
      phone: maskedPhone('161', 500 + i),
      whatsapp: maskedPhone('161', 500 + i),
      email: `lead${i + 1}@halimademo.bd`,
      source: leadSources[i % leadSources.length],
      stage,
      expectedValue: 150000 + (i % 10) * 85000,
      divisionId: dist.divisionId,
      districtId: dist.id,
      assignedTo: salespersons[i % salespersons.length].id,
      nextFollowUpDate: isoDateDaysAgo(now, -(i % 14)),
      lostReason: stage === 'Lost' ? 'Competitor credit terms' : undefined,
      notes: 'Interested in Halima Telecom fast chargers & HG LED lighting range.',
      createdAt: isoDateDaysAgo(now, daysAgo),
      activities: [
        { id: `la-${i}-1`, type: 'Call', summary: 'Initial product brochure shared on WhatsApp', by: salespersons[i % salespersons.length].name, at: isoTimestampDaysAgo(now, daysAgo) },
      ],
    };
  });

  // 10. Quotations (300)
  const quoteStatuses: Quotation['status'][] = ['Draft', 'Sent', 'Accepted', 'Rejected', 'Expired', 'Cancelled'];
  const quotations: Quotation[] = Array.from({ length: 300 }, (_, i) => {
    const cust = customers[i % 200];
    const prd1 = products[i % 60];
    const prd2 = products[(i + 7) % 60];
    const qty1 = 20 + (i % 5) * 10;
    const qty2 = 15 + (i % 4) * 10;
    const l1Total = qty1 * prd1.distributorPrice;
    const l2Total = qty2 * prd2.distributorPrice;
    const subtotal = l1Total + l2Total;
    const taxAmount = Math.round(subtotal * 0.05);
    const grandTotal = subtotal + taxAmount + 500;
    const daysAgo = randInt(0, 180);
    const dateStr = isoDateDaysAgo(now, daysAgo);
    return {
      id: `qt-${pad(i + 1)}`,
      quotationNo: docCode('QT', dateStr, i + 1),
      customerId: cust.id,
      customerName: cust.businessName,
      salespersonId: cust.assignedSalespersonId,
      date: dateStr,
      validUntil: isoDateDaysAgo(now, daysAgo - 15),
      followUpDate: isoDateDaysAgo(now, daysAgo - 5),
      items: [
        { id: `qi-${i}-1`, productId: prd1.id, productName: prd1.name, sku: prd1.sku, qty: qty1, unitPrice: prd1.distributorPrice, costPrice: prd1.purchasePrice, discountPercent: 0, taxPercent: 5, lineTotal: l1Total },
        { id: `qi-${i}-2`, productId: prd2.id, productName: prd2.name, sku: prd2.sku, qty: qty2, unitPrice: prd2.distributorPrice, costPrice: prd2.purchasePrice, discountPercent: 0, taxPercent: 5, lineTotal: l2Total },
      ],
      subtotal,
      discountAmount: 0,
      taxAmount,
      deliveryCharge: 500,
      grandTotal,
      status: quoteStatuses[i % quoteStatuses.length],
      notes: 'Standard Halima Group B2B wholesale quotation.',
      terms: 'Delivery within 48 hours of confirmation. 5% VAT applicable.',
    };
  });

  // 11. Sales Orders (2,000) — includes Retailer-to-Distributor, Distributor-Consolidated & Direct
  const activeRetailers = retailers.filter((r) => r.status === 'Active');
  const salesOrders: SalesOrder[] = Array.from({ length: 2000 }, (_, i) => {
    const daysAgo = i < 40 ? randInt(0, 6) : randInt(0, 360);
    const dateStr = isoDateDaysAgo(now, daysAgo);
    const isRetailerOrder = i % 3 === 0;
    const isConsolidated = i % 5 === 0 && !isRetailerOrder;
    const ret = activeRetailers[i % activeRetailers.length];
    const dist = distributors[i % activeDistributors.length];
    const cust = customers[i % 150];
    const prd = products[i % 120];
    const qty = isRetailerOrder ? 10 + (i % 15) : 40 + (i % 35);
    const price = isRetailerOrder ? prd.retailerPrice : prd.distributorPrice;
    const subtotal = qty * price;
    const taxAmount = Math.round(subtotal * 0.05);
    const grandTotal = subtotal + taxAmount;
    const statusPool: SalesOrder['status'][] = isRetailerOrder
      ? ['Submitted', 'Under Review', 'Approved', 'Delivered', 'Completed']
      : ['Confirmed', 'Invoiced', 'Dispatched', 'Delivered', 'Completed'];
    const status = i < 12 ? 'Submitted' : statusPool[i % statusPool.length];
    return {
      id: `so-${pad(i + 1, 4)}`,
      orderNo: docCode('SO', dateStr, i + 1),
      orderLevel: isRetailerOrder ? 'Retailer-to-Distributor' : isConsolidated ? 'Distributor-Consolidated' : 'Direct-Customer',
      customerId: isRetailerOrder ? cust.id : `cust-d-${pad((i % activeDistributors.length) + 1)}`,
      customerName: isRetailerOrder ? ret.shopName : dist.businessName,
      retailerId: isRetailerOrder ? ret.id : undefined,
      distributorId: isRetailerOrder ? ret.distributorId : dist.id,
      salespersonId: dist.salesRepId,
      branchId: BD_BRANCHES[i % BD_BRANCHES.length].id,
      warehouseId: BD_WAREHOUSES[i % BD_WAREHOUSES.length].id,
      orderDate: dateStr,
      expectedDate: isoDateDaysAgo(now, Math.max(0, daysAgo - 3)),
      items: [
        { id: `soi-${i}`, productId: prd.id, productName: prd.name, sku: prd.sku, qty, unitPrice: price, costPrice: prd.purchasePrice, discountPercent: 0, taxPercent: 5, lineTotal: subtotal },
      ],
      subtotal,
      discountAmount: 0,
      taxAmount,
      deliveryCharge: 0,
      grandTotal,
      status,
      notes: isRetailerOrder ? 'Retailer restock order via portal' : 'Distribution replenishment order',
      timeline: [
        { status, by: 'System', at: isoTimestampDaysAgo(now, daysAgo) },
      ],
    };
  });

  // 12. Invoices (1,500) & Customer Payments (1,000) — Reconciled 100%!
  const invoices: Invoice[] = [];
  const customerPayments: CustomerPayment[] = [];
  const payMethods: PaymentMethod[] = ['Cash', 'Bank Transfer', 'bKash', 'Nagad', 'Cheque', 'Online'];

  for (let i = 0; i < 1500; i++) {
    const daysAgo = i < 35 ? randInt(0, 6) : i < 150 ? randInt(7, 30) : randInt(31, 360);
    const invDate = isoDateDaysAgo(now, daysAgo);
    const cust = customers[i % customers.length];
    const prd1 = products[i % products.length];
    const prd2 = products[(i + 13) % products.length];
    const q1 = 15 + (i % 20);
    const q2 = 10 + (i % 12);
    const p1 = cust.customerType === 'Distributor' ? prd1.distributorPrice : prd1.retailerPrice;
    const p2 = cust.customerType === 'Distributor' ? prd2.distributorPrice : prd2.retailerPrice;
    const subtotal = q1 * p1 + q2 * p2;
    const taxAmount = Math.round(subtotal * 0.05);
    const grandTotal = subtotal + taxAmount;
    const dueDate = isoDateDaysAgo(now, daysAgo - cust.paymentTermsDays);
    const isDraft = i >= 1485;
    const isPaid = !isDraft && i < 1000;
    const isPartial = !isDraft && !isPaid && i < 1220;
    const isOverdue = !isDraft && !isPaid && !isPartial && new Date(dueDate) < now;

    const amountPaid = isPaid ? grandTotal : isPartial ? Math.round(grandTotal * 0.55) : 0;
    const balanceDue = isDraft ? 0 : grandTotal - amountPaid;
    const status: Invoice['status'] = isDraft
      ? 'Draft'
      : isPaid
      ? 'Paid'
      : isPartial
      ? 'Partial'
      : isOverdue
      ? 'Overdue'
      : 'Sent';

    const invId = `inv-${pad(i + 1, 4)}`;
    const invNo = docCode('INV', invDate, i + 1);

    invoices.push({
      id: invId,
      invoiceNo: invNo,
      salesOrderId: salesOrders[i]?.id,
      customerId: cust.id,
      customerName: cust.businessName,
      distributorId: cust.distributorId,
      salespersonId: cust.assignedSalespersonId,
      branchId: BD_BRANCHES[i % BD_BRANCHES.length].id,
      warehouseId: BD_WAREHOUSES[i % BD_WAREHOUSES.length].id,
      referenceNo: `REF-${10000 + i}`,
      invoiceDate: invDate,
      dueDate,
      items: [
        { id: `ii-${i}-1`, productId: prd1.id, productName: prd1.name, sku: prd1.sku, qty: q1, unitPrice: p1, costPrice: prd1.purchasePrice, discountPercent: 0, taxPercent: 5, lineTotal: q1 * p1 },
        { id: `ii-${i}-2`, productId: prd2.id, productName: prd2.name, sku: prd2.sku, qty: q2, unitPrice: p2, costPrice: prd2.purchasePrice, discountPercent: 0, taxPercent: 5, lineTotal: q2 * p2 },
      ],
      subtotal,
      discountAmount: 0,
      taxAmount,
      deliveryCharge: 0,
      grandTotal,
      returnedAmount: 0,
      amountPaid,
      balanceDue,
      status,
      stockDeducted: !isDraft,
      notes: 'Thank you for partnering with Halima Group.',
    });

    if (!isDraft) {
      cust.currentBalance += balanceDue;
      if (cust.distributorId) {
        const dObj = distributors.find((d) => d.id === cust.distributorId);
        if (dObj) dObj.currentBalance += balanceDue;
      }
    }

    if (amountPaid > 0 && customerPayments.length < 1000) {
      const payDate = isoDateDaysAgo(now, Math.max(0, daysAgo - 2));
      const method = payMethods[i % payMethods.length];
      customerPayments.push({
        id: `rec-${pad(customerPayments.length + 1, 4)}`,
        receiptNo: docCode('REC', payDate, customerPayments.length + 1),
        customerId: cust.id,
        customerName: cust.businessName,
        invoiceId: invId,
        invoiceNo: invNo,
        amount: amountPaid,
        paymentDate: payDate,
        method,
        bankName: method === 'Bank Transfer' || method === 'Cheque' ? 'Dutch-Bangla Bank Ltd.' : undefined,
        chequeNo: method === 'Cheque' ? `CHQ-${77000 + i}` : undefined,
        referenceNo: `TXN-${90000 + i}`,
        status: 'Cleared',
        appliedToBalance: true,
        notes: `Cleared payment against ${invNo}`,
      });
    }
  }

  // Ensure exact 1,000 customer payments if fewer
  while (customerPayments.length < 1000) {
    const idx = customerPayments.length;
    const inv = invoices[idx % 950];
    const payDate = inv.invoiceDate;
    customerPayments.push({
      id: `rec-${pad(idx + 1, 4)}`,
      receiptNo: docCode('REC', payDate, idx + 1),
      customerId: inv.customerId,
      customerName: inv.customerName,
      invoiceId: inv.id,
      invoiceNo: inv.invoiceNo,
      amount: Math.min(5000, inv.amountPaid || 5000),
      paymentDate: payDate,
      method: payMethods[idx % payMethods.length],
      referenceNo: `TXN-EXTRA-${idx}`,
      status: 'Pending',
      appliedToBalance: false,
      notes: 'Pending cheque clearance',
    });
  }

  // 13. Purchase Orders (400) & Supplier Payments (250) — Reconciled!
  const purchaseOrders: PurchaseOrder[] = [];
  const supplierPayments: SupplierPayment[] = [];
  for (let i = 0; i < 400; i++) {
    const daysAgo = randInt(1, 360);
    const poDate = isoDateDaysAgo(now, daysAgo);
    const sup = suppliers[i % suppliers.length];
    const prd = products[i % products.length];
    const qty = 80 + (i % 10) * 30;
    const subtotal = qty * prd.purchasePrice;
    const taxAmount = Math.round(subtotal * 0.05);
    const grandTotal = subtotal + taxAmount + 1200;
    const status: PurchaseOrder['status'] = i < 340 ? 'Received' : i < 385 ? 'Confirmed' : 'Draft';
    const isPaid = status === 'Received' && i < 250;
    const amountPaid = isPaid ? grandTotal : status === 'Received' && i < 300 ? Math.round(grandTotal * 0.5) : 0;
    const balanceDue = status === 'Draft' ? 0 : grandTotal - amountPaid;
    const paymentStatus: PurchaseOrder['paymentStatus'] =
      amountPaid >= grandTotal ? 'Paid' : amountPaid > 0 ? 'Partial' : 'Unpaid';
    const poId = `po-${pad(i + 1, 4)}`;
    const poNo = docCode('PO', poDate, i + 1);

    purchaseOrders.push({
      id: poId,
      poNo,
      supplierId: sup.id,
      supplierName: sup.companyName,
      warehouseId: BD_WAREHOUSES[i % BD_WAREHOUSES.length].id,
      orderDate: poDate,
      expectedDeliveryDate: isoDateDaysAgo(now, Math.max(0, daysAgo - 7)),
      referenceNo: `SUP-REF-${5000 + i}`,
      items: [
        { id: `poi-${i}`, productId: prd.id, productName: prd.name, sku: prd.sku, qty, unitPrice: prd.purchasePrice, costPrice: prd.purchasePrice, discountPercent: 0, taxPercent: 5, lineTotal: subtotal },
      ],
      subtotal,
      discountAmount: 0,
      taxAmount,
      deliveryCost: 1200,
      grandTotal,
      amountPaid,
      balanceDue,
      status,
      paymentStatus,
      stockReceived: status === 'Received',
      notes: 'Procurement stock replenishment.',
    });

    if (status !== 'Draft') {
      sup.currentBalance += balanceDue;
    }

    if (amountPaid > 0 && supplierPayments.length < 250) {
      const pDate = isoDateDaysAgo(now, Math.max(0, daysAgo - 3));
      supplierPayments.push({
        id: `pay-${pad(supplierPayments.length + 1, 4)}`,
        voucherNo: docCode('PAY', pDate, supplierPayments.length + 1),
        supplierId: sup.id,
        supplierName: sup.companyName,
        poId,
        poNo,
        amount: amountPaid,
        paymentDate: pDate,
        method: i % 2 === 0 ? 'Bank Transfer' : 'Cheque',
        bankName: 'BRAC Bank Ltd.',
        referenceNo: `PV-${88000 + i}`,
        status: 'Cleared',
        appliedToBalance: true,
      });
    }
  }

  // 14. Sales Returns (100), Purchase Returns (50), Stock Adjustments (100)
  const salesReturns: SalesReturn[] = Array.from({ length: 100 }, (_, i) => {
    const inv = invoices[i * 5];
    const item = inv.items[0];
    const qty = Math.min(2, item.qty);
    const totalAmount = qty * item.unitPrice;
    const rDate = isoDateDaysAgo(now, randInt(1, 90));
    const status: SalesReturn['status'] = i < 80 ? 'Approved' : i < 92 ? 'Pending' : 'Rejected';
    return {
      id: `sr-${pad(i + 1)}`,
      returnNo: docCode('SR', rDate, i + 1),
      invoiceId: inv.id,
      invoiceNo: inv.invoiceNo,
      customerId: inv.customerId,
      customerName: inv.customerName,
      returnDate: rDate,
      items: [
        {
          productId: item.productId,
          productName: item.productName,
          sku: item.sku,
          qty,
          unitPrice: item.unitPrice,
          condition: i % 3 === 0 ? 'Good' : i % 3 === 1 ? 'Damaged' : 'Expired',
          lineTotal: totalAmount,
        },
      ],
      totalAmount,
      refundMethod: 'Credit Note',
      creditNoteNo: status === 'Approved' ? docCode('CN', rDate, i + 1) : undefined,
      excessRefundAmount: 0,
      status,
      reason: 'Transit damage / customer return claim',
    };
  });

  const purchaseReturns: PurchaseReturn[] = Array.from({ length: 50 }, (_, i) => {
    const po = purchaseOrders[i * 3];
    const item = po.items[0];
    const qty = Math.min(5, item.qty);
    const totalAmount = qty * item.unitPrice;
    const rDate = isoDateDaysAgo(now, randInt(2, 100));
    const status: PurchaseReturn['status'] = i < 38 ? 'Approved' : i < 46 ? 'Pending' : 'Rejected';
    return {
      id: `pret-${pad(i + 1)}`,
      returnNo: docCode('PRET', rDate, i + 1),
      poId: po.id,
      poNo: po.poNo,
      supplierId: po.supplierId,
      supplierName: po.supplierName,
      returnDate: rDate,
      items: [
        {
          productId: item.productId,
          productName: item.productName,
          sku: item.sku,
          qty,
          unitCost: item.unitPrice,
          condition: i % 2 === 0 ? 'Defective' : 'Damaged',
          lineTotal: totalAmount,
        },
      ],
      totalAmount,
      debitNoteNo: status === 'Approved' ? docCode('DN', rDate, i + 1) : undefined,
      excessSupplierCredit: 0,
      status,
      reason: 'QC inspection failed on arrival',
    };
  });

  const stockAdjustments: StockAdjustment[] = Array.from({ length: 100 }, (_, i) => {
    const prd = products[i % products.length];
    const wh = BD_WAREHOUSES[i % BD_WAREHOUSES.length];
    const aDate = isoDateDaysAgo(now, randInt(1, 120));
    const qty = 5 + (i % 15);
    return {
      id: `adj-${pad(i + 1)}`,
      adjustmentNo: docCode('ADJ', aDate, i + 1),
      warehouseId: wh.id,
      productId: prd.id,
      productName: prd.name,
      type: i % 2 === 0 ? 'Addition' : 'Subtraction',
      reason: ['Correction', 'Damage', 'Opening Stock', 'Return', 'Theft'][i % 5] as StockAdjustment['reason'],
      quantity: qty,
      costValue: qty * prd.purchasePrice,
      status: i < 85 ? 'Approved' : i < 95 ? 'Pending' : 'Rejected',
      notes: 'Physical cycle count reconciliation',
      requestedBy: 'Zakir Hossain',
      approvedBy: i < 85 ? 'Md. Arifur Rahman' : undefined,
      createdAt: aDate,
    };
  });

  // Initial Stock Movements (sample 250 linked to invoices/POs)
  const stockMovements: StockMovement[] = Array.from({ length: 250 }, (_, i) => {
    const prd = products[i % products.length];
    const wh = BD_WAREHOUSES[i % BD_WAREHOUSES.length];
    const isIn = i % 2 === 0;
    return {
      id: `mov-${pad(i + 1, 4)}`,
      movementNo: `MOV-${pad(i + 1, 5)}`,
      productId: prd.id,
      productName: prd.name,
      sku: prd.sku,
      warehouseId: wh.id,
      type: isIn ? 'IN' : 'OUT',
      quantity: isIn ? 80 + (i % 40) : 15 + (i % 25),
      unitCost: prd.purchasePrice,
      referenceType: isIn ? 'Purchase Order' : 'Invoice',
      referenceNo: isIn ? purchaseOrders[i % 100].poNo : invoices[i % 200].invoiceNo,
      createdBy: 'System',
      createdAt: isoTimestampDaysAgo(now, randInt(0, 150)),
    };
  });

  // 15. Drivers (25), Vehicles (30), Deliveries (300)
  const vTypes: Driver['vehicleType'][] = ['Truck', 'Van', 'Pickup', 'Motorcycle'];
  const drivers: Driver[] = Array.from({ length: 25 }, (_, i) => ({
    id: `drv-${pad(i + 1)}`,
    driverCode: `DRV-${pad(i + 1, 3)}`,
    name: i === 0 ? 'Sohel Rana' : fullName(),
    phone: maskedPhone('175', 400 + i),
    emergencyPhone: maskedPhone('185', 400 + i),
    nidMasked: `NID-****-${8000 + i}`,
    licenceNo: `DL-BD-${300000 + i}`,
    licenceExpiry: isoDateDaysAgo(now, -(180 + i * 10)),
    vehicleNumber: `DM-TA-${1100 + i}`,
    vehicleType: vTypes[i % 4],
    assignedRouteId: BD_ROUTES[i % BD_ROUTES.length].id,
    deliveriesCompleted: 45 + (i % 30),
    cashCollectedTotal: 450000 + (i % 10) * 65000,
    status: i < 16 ? 'Active' : i < 22 ? 'On Trip' : 'Off Duty',
  }));

  const vehicles: Vehicle[] = Array.from({ length: 30 }, (_, i) => ({
    id: `veh-${pad(i + 1)}`,
    regNo: `DM-TA-${1100 + i}`,
    type: vTypes[i % 4],
    capacityKg: [5000, 2500, 1500, 150][i % 4],
    driverId: i < 25 ? drivers[i].id : undefined,
    branchId: BD_BRANCHES[i % BD_BRANCHES.length].id,
    fuelType: i % 4 === 3 ? 'Petrol' : 'Diesel',
    status: i < 18 ? 'Available' : i < 26 ? 'Dispatched' : 'Maintenance',
  }));

  const deliveries: Delivery[] = Array.from({ length: 300 }, (_, i) => {
    const drv = drivers[i % drivers.length];
    const route = BD_ROUTES[i % BD_ROUTES.length];
    const inv = invoices[i % 300];
    const cust = customers.find((c) => c.id === inv.customerId) || customers[0];
    const daysAgo = i < 15 ? 0 : randInt(1, 180);
    const dDate = isoDateDaysAgo(now, daysAgo);
    const status: Delivery['status'] = i < 12 ? 'Pending' : i < 24 ? 'Dispatched' : i < 292 ? 'Delivered' : 'Cancelled';
    return {
      id: `del-${pad(i + 1)}`,
      deliveryNo: docCode('DEL', dDate, i + 1),
      challanNo: docCode('CHL', dDate, i + 1),
      driverId: drv.id,
      driverName: drv.name,
      vehicleNo: drv.vehicleNumber,
      routeId: route.id,
      routeName: route.name,
      deliveryDate: dDate,
      invoiceIds: [inv.id],
      stops: [
        {
          sequence: 1,
          invoiceId: inv.id,
          invoiceNo: inv.invoiceNo,
          customerId: cust.id,
          customerName: cust.businessName,
          address: cust.address,
          phone: cust.phone,
          balanceDue: inv.balanceDue,
          cashCollected: status === 'Delivered' ? Math.min(inv.amountPaid, 25000) : 0,
          delivered: status === 'Delivered',
        },
      ],
      totalCashCollected: status === 'Delivered' ? Math.min(inv.amountPaid, 25000) : 0,
      dispatchTime: status !== 'Pending' ? '09:30 AM' : undefined,
      deliveryTime: status === 'Delivered' ? '03:15 PM' : undefined,
      notes: 'Standard route dispatch',
      status,
    };
  });

  // 16. Expense Categories & Expenses (300) & Commission Payouts
  const expenseCategories: ExpenseCategory[] = [
    { id: 'ecat-01', name: 'Fuel & Fleet Logistics', description: 'Diesel, CNG & delivery van upkeep', monthlyBudget: 350000, annualBudget: 4200000, status: 'Active' },
    { id: 'ecat-02', name: 'Warehouse Rent & Utilities', description: 'Depot rents, electricity & security', monthlyBudget: 480000, annualBudget: 5760000, status: 'Active' },
    { id: 'ecat-03', name: 'Field Sales TA/DA', description: 'Travel & daily allowance for sales reps', monthlyBudget: 240000, annualBudget: 2880000, status: 'Active' },
    { id: 'ecat-04', name: 'Marketing & Fan Club Promos', description: 'WhatsApp campaigns, POSM & trade shows', monthlyBudget: 300000, annualBudget: 3600000, status: 'Active' },
    { id: 'ecat-05', name: 'Office & IT Operations', description: 'Internet, stationery & ERP cloud hosting', monthlyBudget: 150000, annualBudget: 1800000, status: 'Active' },
    { id: 'ecat-06', name: 'Staff Welfare & Training', description: 'Dealer meets & team training events', monthlyBudget: 180000, annualBudget: 2160000, status: 'Active' },
  ];

  const expenses: Expense[] = Array.from({ length: 300 }, (_, i) => {
    const ecat = expenseCategories[i % expenseCategories.length];
    const daysAgo = randInt(0, 355);
    const eDate = isoDateDaysAgo(now, daysAgo);
    const amount = 4500 + (i % 12) * 3200;
    const status: Expense['status'] = i < 265 ? 'Approved' : i < 290 ? 'Pending' : 'Rejected';
    return {
      id: `exp-${pad(i + 1)}`,
      expenseNo: docCode('EXP', eDate, i + 1),
      categoryId: ecat.id,
      categoryName: ecat.name,
      amount,
      taxAmount: Math.round(amount * 0.05),
      paymentMethod: i % 2 === 0 ? 'Bank Transfer' : 'Cash',
      vendor: ['Padma Oil Station', 'DESCO Utility', 'Sundarban Courier', 'Dhaka Print Press', 'Grameenphone Corp.'][i % 5],
      referenceNo: `BILL-${3300 + i}`,
      date: eDate,
      branchId: BD_BRANCHES[i % BD_BRANCHES.length].id,
      comments: `${ecat.name} operational voucher`,
      receiptName: `receipt_${i + 1}.jpg`,
      status,
      rejectionReason: status === 'Rejected' ? 'Missing original VAT chalan' : undefined,
      createdBy: salespersons[i % 10].name,
    };
  });

  const commissionPayouts: CommissionPayout[] = salespersons.slice(0, 20).map((sp, i) => ({
    id: `cp-${pad(i + 1)}`,
    payoutNo: `COM-202611-${pad(i + 1)}`,
    salespersonId: sp.id,
    salespersonName: sp.name,
    periodLabel: 'Last Month Settlement',
    amount: 18500 + (i % 6) * 4500,
    paymentDate: isoDateDaysAgo(now, 12),
    method: 'Bank Transfer',
    referenceNo: `COM-TXN-${1000 + i}`,
  }));

  // 17. WhatsApp Fan Club Members (10,000), Rewards (25), Campaigns (30), Conversations (100)
  const tiers: FanClubTier[] = ['Member', 'Silver', 'Gold', 'Platinum', 'VIP'];
  const fanClubMembers: FanClubMember[] = Array.from({ length: 10000 }, (_, i) => {
    const dist = BD_DISTRICTS[i % BD_DISTRICTS.length];
    const tier = i % 100 < 55 ? 'Member' : i % 100 < 78 ? 'Silver' : i % 100 < 91 ? 'Gold' : i % 100 < 97 ? 'Platinum' : 'VIP';
    const joinedDaysAgo = i < 45 ? 0 : i < 350 ? randInt(1, 30) : randInt(31, 360);
    const redeemed = (i % 7) * 150;
    const avail = 150 + (i % 25) * 120;
    return {
      id: `fc-${pad(i + 1, 5)}`,
      memberCode: `HGFC-${pad(i + 1, 5)}`,
      name: i === 0 ? 'Tanvir Ahmed Shuvo' : i === 1 ? 'Nusrat Jahan Mim' : fullName(),
      whatsapp: maskedPhone('171', 20000 + i),
      dob: `199${i % 9}-${pad((i % 12) + 1, 2)}-${pad((i % 27) + 1, 2)}`,
      gender: i % 3 === 0 ? 'Female' : 'Male',
      divisionId: dist.divisionId,
      districtId: dist.id,
      memberType: i % 10 === 0 ? 'Retailer' : i % 40 === 0 ? 'Distributor' : 'Consumer',
      registrationSource: ['WhatsApp Bot', 'QR Code', 'Retailer Referral', 'Campaign', 'Admin'][i % 5] as FanClubMember['registrationSource'],
      tier,
      totalPurchaseValue: 3500 + (i % 30) * 1800,
      availablePoints: avail,
      redeemedPoints: redeemed,
      referralCode: `HALIMA${1000 + i}`,
      optedIn: i % 33 !== 0,
      joinedAt: isoDateDaysAgo(now, joinedDaysAgo),
    };
  });

  const rewards: RewardItem[] = Array.from({ length: 25 }, (_, i) => ({
    id: `rew-${pad(i + 1)}`,
    title: [
      'HT-C1 Braided Cable (Free)',
      '৳200 bKash Cashback Voucher',
      'HG-E1 Hi-Fi Earphone',
      'HT-19 Turbo Charger',
      '৳500 Halima Showroom Coupon',
      'HG-A6-Pro TWS Earbuds',
      'HT-5 10000mAh Power Bank',
      'HG LED 55W Home Pack (3x)',
    ][i % 8] + (i >= 8 ? ` #${i + 1}` : ''),
    description: 'Redeemable across authorized Halima Group retailers & Fan Club online desk.',
    category: ['Mobile Accessory', 'Cashback Voucher', 'Discount Coupon', 'Gift Hamper'][i % 4] as RewardItem['category'],
    requiredPoints: 250 + (i % 8) * 200,
    availableQty: 40 + (i % 6) * 25,
    validUntil: isoDateDaysAgo(now, -120),
    minTier: tiers[i % 4],
    status: 'Active',
  }));

  const rewardRedemptions: RewardRedemption[] = Array.from({ length: 24 }, (_, i) => {
    const m = fanClubMembers[i * 15];
    const r = rewards[i % rewards.length];
    return {
      id: `red-${pad(i + 1)}`,
      redemptionCode: `RDM-${2026}-${pad(i + 1, 4)}`,
      memberId: m.id,
      memberName: m.name,
      rewardId: r.id,
      rewardTitle: r.title,
      pointsUsed: r.requiredPoints,
      couponCode: `HGC-${8800 + i}`,
      redeemedAt: isoTimestampDaysAgo(now, randInt(0, 30)),
      status: i % 2 === 0 ? 'Claimed' : 'Issued',
    };
  });

  const waSnippets = [
    'Assalamu Alaikum! I want to check my Fan Club points balance.',
    'Can you share wholesale price list for GaN65 Charger and HT-5 Power Bank?',
    'Please send tracking update for our latest Cumilla order.',
    'I scanned the QR code inside HT-20 charger box. How do I register warranty?',
    'We want to become an authorized Halima Group retailer in Sylhet.',
    'How many points do I need to redeem HG-A6-Pro TWS Earbuds?',
  ];

  const whatsappConversations: WhatsAppConversation[] = Array.from({ length: 100 }, (_, i) => {
    const member = fanClubMembers[i];
    const unread = i < 18 ? (i % 3) + 1 : 0;
    const msgTime = isoTimestampDaysAgo(now, i < 20 ? 0 : randInt(1, 25), 10 + (i % 10));
    return {
      id: `wac-${pad(i + 1)}`,
      memberId: member.id,
      customerName: member.name,
      whatsapp: member.whatsapp,
      customerType: member.memberType,
      tier: member.tier,
      unreadCount: unread,
      assignedAgentId: i % 4 === 0 ? undefined : 'usr-14',
      assignedAgentName: i % 4 === 0 ? undefined : 'Sadia Afrin',
      status: i >= 85 ? 'Closed' : i % 4 === 0 ? 'Unassigned' : 'Open',
      online: i < 12,
      tags: [member.tier, member.memberType, i % 3 === 0 ? 'Hot Inquiry' : 'Loyalty'],
      internalNotes: `Verified ${member.memberType} from district ${member.districtId}.`,
      lastMessageAt: msgTime,
      messages: [
        {
          id: `wm-${i}-1`,
          sender: 'bot',
          text: 'Welcome to Halima Group Fan Club! Reply 1-8 or type your query.',
          timestamp: isoTimestampDaysAgo(now, i < 20 ? 0 : 2, 9),
          status: 'read',
        },
        {
          id: `wm-${i}-2`,
          sender: 'customer',
          text: waSnippets[i % waSnippets.length],
          timestamp: msgTime,
          status: 'read',
        },
      ],
    };
  });

  const whatsappCampaigns: WhatsAppCampaign[] = Array.from({ length: 30 }, (_, i) => {
    const aud = 1500 + (i % 6) * 1200;
    const sent = i < 24 ? aud : 0;
    const delivered = Math.round(sent * 0.96);
    const read = Math.round(delivered * 0.78);
    const replied = Math.round(read * 0.24);
    return {
      id: `camp-${pad(i + 1)}`,
      name: [
        'Winter Power Bank & GaN65 Launch',
        'Eid Mega Retailer Cashback Dhamaka',
        'HG Electrical LED 55W Monsoon Promo',
        'Gold & VIP Member Double Points Weekend',
        'Distributor Q4 Stock Replenishment Alert',
      ][i % 5] + ` #${i + 1}`,
      type: ['New Product Launch', 'Festival Promo', 'Distributor Scheme', 'Loyalty Reminder', 'Reactivation'][i % 5] as WhatsAppCampaign['type'],
      audienceFilter: ['All Opted-in Members', 'Gold & VIP Tiers', 'Active Retailers', 'Dhaka & Chattogram Division'][i % 4],
      audienceCount: aud,
      templateTitle: 'halima_promo_launch_v2',
      messageBody: 'Assalamu Alaikum {{name}}! Halima Group brings exclusive cashback & 2x Fan Club points on GaN65 & HT-5 Power Banks this week.',
      ctaButtonText: 'Explore Offers',
      scheduledAt: isoDateDaysAgo(now, i < 24 ? randInt(2, 120) : -randInt(2, 14)),
      status: i < 24 ? 'Completed' : i < 28 ? 'Scheduled' : 'Draft',
      metrics: {
        sent,
        delivered,
        read,
        replied,
        failed: sent - delivered,
        clicks: Math.round(read * 0.42),
        conversions: Math.round(replied * 0.35),
        optOuts: Math.round(sent * 0.004),
      },
    };
  });

  // 18. Promotions (50)
  const promotions: PromotionalOffer[] = Array.from({ length: 50 }, (_, i) => ({
    id: `prm-${pad(i + 1)}`,
    code: `HALIMA${2026 + (i % 2)}${pad(i + 1, 2)}`,
    title: `${['Distributor Slab Bonus', 'Retailer Buy 10 Get 1', 'Festival Cashback', 'Volume Charger Deal', 'LED Lighting Bonanza'][i % 5]} #${i + 1}`,
    type: ['Distributor Scheme', 'Retailer Scheme', 'Festival Campaign', 'Volume Discount', 'Buy X Get Y', 'Cashback', 'Coupon Code'][i % 7] as PromotionalOffer['type'],
    discountPercent: 5 + (i % 4) * 3,
    minOrderAmount: 15000 + (i % 5) * 10000,
    validFrom: isoDateDaysAgo(now, 30),
    validTo: isoDateDaysAgo(now, -45),
    applicableTo: ['Distributors', 'Retailers', 'All', 'Fan Club'][i % 4] as PromotionalOffer['applicableTo'],
    usageCount: 18 + (i % 40) * 3,
    status: i < 42 ? 'Active' : i < 47 ? 'Scheduled' : 'Expired',
  }));

  // 19. Support Tickets (100)
  const supportTickets: SupportTicket[] = Array.from({ length: 100 }, (_, i) => ({
    id: `tkt-${pad(i + 1)}`,
    ticketNo: `TKT-${2026}-${pad(i + 1, 4)}`,
    customerName: i % 2 === 0 ? activeDistributors[i % 30].businessName : activeRetailers[i % 50].shopName,
    customerType: i % 3 === 0 ? 'Distributor' : i % 3 === 1 ? 'Retailer' : 'Consumer',
    phone: maskedPhone('171', 8000 + i),
    category: ['Warranty Claim', 'Replacement', 'Complaint', 'Delivery Issue', 'Billing Query'][i % 5] as SupportTicket['category'],
    productId: products[i % 30].id,
    productName: products[i % 30].name,
    serialNo: `SN-HG-${900000 + i}`,
    priority: ['Low', 'Medium', 'High', 'Urgent'][i % 4] as SupportTicket['priority'],
    status: i < 25 ? 'Open' : i < 50 ? 'In Progress' : i < 60 ? 'Escalated' : 'Resolved',
    assignedTo: 'Sadia Afrin',
    description: 'Customer requested 12-month official warranty verification and replacement assessment.',
    createdAt: isoDateDaysAgo(now, randInt(0, 60)),
  }));

  // 20. Pending Approval Requests (50)
  const approvals: ApprovalRequest[] = Array.from({ length: 50 }, (_, i) => {
    const types: ApprovalRequest['type'][] = [
      'Distributor Approval',
      'Retailer Approval',
      'Credit Limit',
      'Sales Return',
      'Purchase Return',
      'Stock Adjustment',
      'Expense Approval',
      'Discount Approval',
    ];
    const t = types[i % types.length];
    const refObj =
      t === 'Distributor Approval'
        ? distributors[80 + (i % 15)]
        : t === 'Retailer Approval'
        ? retailers[1440 + (i % 30)]
        : null;
    return {
      id: `apr-${pad(i + 1)}`,
      requestNo: `APR-${2026}-${pad(i + 1, 4)}`,
      type: t,
      referenceId: refObj ? refObj.id : `ref-${i + 1}`,
      referenceNo:
        t === 'Distributor Approval'
          ? (refObj as Distributor).applicationNo
          : t === 'Retailer Approval'
          ? (refObj as Retailer).retailerCode
          : `REQ-${1000 + i}`,
      title:
        t === 'Distributor Approval'
          ? `Onboard ${(refObj as Distributor).businessName}`
          : t === 'Retailer Approval'
          ? `Verify ${(refObj as Retailer).shopName}`
          : `${t} Request #${i + 1}`,
      requestedBy: salespersons[i % 15].name,
      amount: 45000 + (i % 10) * 55000,
      status: 'Pending',
      createdAt: isoTimestampDaysAgo(now, randInt(0, 14)),
    };
  });

  // 21. Notifications (18)
  const notifications: AppNotification[] = [
    { id: 'ntf-01', type: 'distributor', title: 'New Distributor Application', message: '16 distributor onboarding applications awaiting verification & approval.', route: '/distributors/pipeline', read: false, createdAt: isoTimestampDaysAgo(now, 0, 10) },
    { id: 'ntf-02', type: 'retailer', title: 'New Retailer Registrations', message: '35 new retailer KYC verifications queued in onboarding pipeline.', route: '/retailers/pipeline', read: false, createdAt: isoTimestampDaysAgo(now, 0, 11) },
    { id: 'ntf-03', type: 'approval', title: '50 Pending Approvals', message: 'Credit limits, expenses & distributor onboarding requests await review.', route: '/approvals/my-approvals', read: false, createdAt: isoTimestampDaysAgo(now, 0, 12) },
    { id: 'ntf-04', type: 'order', title: 'Retailer Orders Received', message: '12 new retailer orders submitted for distributor consolidation.', route: '/sales/orders', read: false, createdAt: isoTimestampDaysAgo(now, 0, 13) },
    { id: 'ntf-05', type: 'low_stock', title: 'Low Stock Alert', message: '15 SKUs are below minimum safety stock threshold across depots.', route: '/inventory/low-stock', read: false, createdAt: isoTimestampDaysAgo(now, 1, 9) },
    { id: 'ntf-06', type: 'overdue', title: 'Overdue Customer Invoices', message: 'Accounts receivable follow-up required for overdue B2B invoices.', route: '/sales/invoices/overdue', read: false, createdAt: isoTimestampDaysAgo(now, 1, 14) },
    { id: 'ntf-07', type: 'expiry', title: 'Expiring Battery Batches', message: 'Several lithium & gold battery batches expire within 30 days.', route: '/inventory/expiry', read: false, createdAt: isoTimestampDaysAgo(now, 2, 10) },
    { id: 'ntf-08', type: 'whatsapp', title: 'WhatsApp Fan Club Inbox', message: '18 unread customer & retailer conversations need response.', route: '/fan-club/inbox', read: false, createdAt: isoTimestampDaysAgo(now, 0, 15) },
    { id: 'ntf-09', type: 'delivery', title: 'Fleet Dispatch Update', message: '12 deliveries dispatched across Dhaka & Cumilla corridors.', route: '/delivery/dispatched', read: true, createdAt: isoTimestampDaysAgo(now, 1, 16) },
    { id: 'ntf-10', type: 'target', title: 'Monthly Target Milestone', message: 'Dhaka Gulistan Hub crossed 88% of monthly distribution target.', route: '/sales-team/performance', read: true, createdAt: isoTimestampDaysAgo(now, 2, 11) },
    { id: 'ntf-11', type: 'reward', title: 'Reward Redemption Spike', message: '24 Fan Club reward vouchers redeemed in the last 30 days.', route: '/fan-club/redemptions', read: true, createdAt: isoTimestampDaysAgo(now, 3, 12) },
  ];

  // 22. Activity / Audit Logs (2,000)
  const auditActions: AuditLog['action'][] = ['Create', 'Update', 'Approve', 'Status Change', 'Stock Movement', 'Login', 'Export'];
  const auditModules = ['Sales Invoices', 'Distributors', 'Retailers', 'Inventory', 'Customer Payments', 'WhatsApp Fan Club', 'Approvals'];
  const auditLogs: AuditLog[] = Array.from({ length: 2000 }, (_, i) => {
    const u = DEMO_USERS[i % DEMO_USERS.length];
    return {
      id: `log-${pad(i + 1, 5)}`,
      userId: u.id,
      userName: u.name,
      role: u.role,
      action: auditActions[i % auditActions.length],
      module: auditModules[i % auditModules.length],
      recordId: `REC-${1000 + i}`,
      reason: 'Operational transaction logged',
      timestamp: isoTimestampDaysAgo(now, randInt(0, 180), 8 + (i % 10)),
    };
  });

  // Execute batched atomic seed inside Dexie rw transaction
  await db.transaction(
    'rw',
    [
      db.settings,
      db.users,
      db.branches,
      db.warehouses,
      db.territories,
      db.routes,
      db.salespersons,
      db.suppliers,
      db.categories,
      db.products,
      db.batches,
      db.distributors,
      db.retailers,
      db.customers,
      db.leads,
      db.quotations,
      db.salesOrders,
      db.invoices,
      db.purchaseOrders,
      db.customerPayments,
      db.supplierPayments,
      db.salesReturns,
      db.purchaseReturns,
      db.stockMovements,
      db.stockAdjustments,
      db.drivers,
      db.vehicles,
      db.deliveries,
      db.expenseCategories,
      db.expenses,
      db.commissionPayouts,
      db.fanClubMembers,
      db.rewards,
      db.rewardRedemptions,
      db.whatsappConversations,
      db.whatsappCampaigns,
      db.promotions,
      db.supportTickets,
      db.approvals,
      db.notifications,
      db.auditLogs,
    ],
    async () => {
      if (forceReset) {
        await Promise.all(db.tables.map((t) => t.clear()));
      }
      await db.settings.put(settings);
      await db.users.bulkPut(DEMO_USERS);
      await db.branches.bulkPut(BD_BRANCHES);
      await db.warehouses.bulkPut(BD_WAREHOUSES);
      await db.territories.bulkPut(BD_TERRITORIES);
      await db.routes.bulkPut(BD_ROUTES);
      await db.salespersons.bulkPut(salespersons);
      await db.suppliers.bulkPut(suppliers);
      await db.categories.bulkPut(PRODUCT_CATEGORIES);
      await db.products.bulkPut(products);
      await db.batches.bulkPut(batches);
      await db.distributors.bulkPut(distributors);
      await db.retailers.bulkPut(retailers);
      await db.customers.bulkPut(customers);
      await db.leads.bulkPut(leads);
      await db.quotations.bulkPut(quotations);
      await db.salesOrders.bulkPut(salesOrders);
      await db.invoices.bulkPut(invoices);
      await db.purchaseOrders.bulkPut(purchaseOrders);
      await db.customerPayments.bulkPut(customerPayments);
      await db.supplierPayments.bulkPut(supplierPayments);
      await db.salesReturns.bulkPut(salesReturns);
      await db.purchaseReturns.bulkPut(purchaseReturns);
      await db.stockMovements.bulkPut(stockMovements);
      await db.stockAdjustments.bulkPut(stockAdjustments);
      await db.drivers.bulkPut(drivers);
      await db.vehicles.bulkPut(vehicles);
      await db.deliveries.bulkPut(deliveries);
      await db.expenseCategories.bulkPut(expenseCategories);
      await db.expenses.bulkPut(expenses);
      await db.commissionPayouts.bulkPut(commissionPayouts);
      await db.fanClubMembers.bulkPut(fanClubMembers);
      await db.rewards.bulkPut(rewards);
      await db.rewardRedemptions.bulkPut(rewardRedemptions);
      await db.whatsappConversations.bulkPut(whatsappConversations);
      await db.whatsappCampaigns.bulkPut(whatsappCampaigns);
      await db.promotions.bulkPut(promotions);
      await db.supportTickets.bulkPut(supportTickets);
      await db.approvals.bulkPut(approvals);
      await db.notifications.bulkPut(notifications);
      await db.auditLogs.bulkPut(auditLogs);
    }
  );
}
