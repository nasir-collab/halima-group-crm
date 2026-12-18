export type UserRole =
  | 'super_admin'
  | 'managing_director'
  | 'sales_manager'
  | 'regional_manager'
  | 'area_sales_manager'
  | 'sales_rep'
  | 'distributor'
  | 'retailer'
  | 'accounts_manager'
  | 'inventory_manager'
  | 'delivery_manager'
  | 'driver'
  | 'marketing_manager'
  | 'whatsapp_agent';

export interface DemoUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  designation: string;
  department: string;
  branchId: string;
  warehouseId?: string;
  territoryIds?: string[];
  distributorId?: string;
  retailerId?: string;
  driverId?: string;
  salespersonId?: string;
  avatarInitials: string;
  phone: string;
  status: 'Active' | 'Inactive';
  lastLoginAt: string;
}

export interface Division {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

export interface District {
  id: string;
  divisionId: string;
  name: string;
  lat: number;
  lng: number;
}

export interface Territory {
  id: string;
  name: string;
  divisionId: string;
  districtId: string;
  managerId: string;
  monthlyTarget: number;
}

export interface Branch {
  id: string;
  code: string;
  name: string;
  divisionId: string;
  districtId: string;
  address: string;
  phone: string;
  managerName: string;
  status: 'Active' | 'Inactive';
}

export interface Warehouse {
  id: string;
  code: string;
  name: string;
  branchId: string;
  divisionId: string;
  districtId: string;
  address: string;
  capacityUnits: number;
  managerName: string;
  status: 'Active' | 'Inactive';
}

export interface RouteItem {
  id: string;
  code: string;
  name: string;
  territoryId: string;
  districtId: string;
  stopsCount: number;
  distanceKm: number;
  status: 'Active' | 'Inactive';
}

export interface Lead {
  id: string;
  leadNo: string;
  businessName: string;
  contactName: string;
  phone: string;
  whatsapp: string;
  email: string;
  source: 'Website' | 'WhatsApp Fan Club' | 'Field Visit' | 'Distributor Referral' | 'Trade Fair' | 'Phone Inquiry';
  stage: 'New' | 'Contacted' | 'Qualified' | 'Proposal Sent' | 'Negotiation' | 'Converted' | 'Lost';
  expectedValue: number;
  divisionId: string;
  districtId: string;
  assignedTo: string;
  nextFollowUpDate: string;
  lostReason?: string;
  notes: string;
  createdAt: string;
  activities: { id: string; type: string; summary: string; by: string; at: string }[];
}

export interface Customer {
  id: string;
  customerCode: string;
  businessName: string;
  contactPerson: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  divisionId: string;
  districtId: string;
  city: string;
  taxId: string;
  customerType: 'Wholesale' | 'Retail' | 'Distributor';
  groupName: string;
  creditLimit: number;
  openingBalance: number;
  currentBalance: number;
  paymentTermsDays: number;
  assignedSalespersonId: string;
  routeId: string;
  status: 'Active' | 'Inactive' | 'Blocked';
  distributorId?: string;
  createdAt: string;
}

export type DistributorStage =
  | 'New Application'
  | 'Document Pending'
  | 'Under Verification'
  | 'Field Verification'
  | 'Finance Review'
  | 'Management Approval'
  | 'Agreement Pending'
  | 'Active Distributor'
  | 'Rejected'
  | 'Suspended';

export interface VerificationDoc {
  id: string;
  docType: 'National ID' | 'Trade Licence' | 'TIN Certificate' | 'VAT Registration' | 'Bank Solvency' | 'Shop Photo' | 'Agreement';
  fileName: string;
  maskedNumber: string;
  status: 'Pending' | 'Verified' | 'Rejected';
  remarks?: string;
  uploadedAt: string;
}

export interface Distributor {
  id: string;
  distributorCode: string;
  applicationNo: string;
  businessName: string;
  ownerName: string;
  mobile: string;
  whatsapp: string;
  email: string;
  businessType: 'Sole Proprietorship' | 'Partnership' | 'Private Limited';
  yearsInBusiness: number;
  currentBrands: string;
  monthlyTurnover: number;
  employeeCount: number;
  divisionId: string;
  districtId: string;
  upazila: string;
  postalCode: string;
  address: string;
  warehouseAddress: string;
  lat: number;
  lng: number;
  requestedCreditLimit: number;
  approvedCreditLimit: number;
  securityDeposit: number;
  paymentTermsDays: number;
  bankReference: string;
  expectedMonthlySales: number;
  warehouseCapacitySqFt: number;
  territoryId: string;
  salesManagerId: string;
  salesRepId: string;
  productCategories: string[];
  priceListTier: 'Tier A (National)' | 'Tier B (Regional)' | 'Tier C (Standard)';
  monthlyTarget: number;
  achievedSales: number;
  currentBalance: number;
  stage: DistributorStage;
  kycStatus: 'Pending' | 'In Review' | 'Verified' | 'Rejected';
  agreementSigned: boolean;
  documents: VerificationDoc[];
  retailerCount: number;
  status: 'Active' | 'Pending' | 'Suspended' | 'Rejected';
  createdAt: string;
  timeline: { id: string; stage: string; action: string; by: string; at: string; note?: string }[];
}

export type RetailerStage =
  | 'Registration'
  | 'Mobile Verification'
  | 'Distributor Mapping'
  | 'Document Verification'
  | 'Field Verification'
  | 'Approval'
  | 'Active Retailer'
  | 'Rejected';

export interface Retailer {
  id: string;
  retailerCode: string;
  shopName: string;
  ownerName: string;
  phone: string;
  whatsapp: string;
  email: string;
  shopCategory: 'Mobile & Gadgets' | 'Electrical & Lighting' | 'Electronics Showroom' | 'General Telecom';
  registrationSource: 'Distributor Invitation' | 'Salesperson Registration' | 'WhatsApp Registration' | 'QR Code Registration' | 'Admin Registration' | 'Public Link';
  nidMasked: string;
  tradeLicenceMasked: string;
  divisionId: string;
  districtId: string;
  upazila: string;
  address: string;
  lat: number;
  lng: number;
  distributorId: string;
  salespersonId: string;
  monthlyPurchaseEstimate: number;
  preferredCategories: string[];
  paymentTermsDays: number;
  creditLimit: number;
  currentBalance: number;
  loyaltyPoints: number;
  stage: RetailerStage;
  status: 'Active' | 'Inactive' | 'Blocked' | 'Pending';
  createdAt: string;
}

export interface Supplier {
  id: string;
  supplierCode: string;
  companyName: string;
  contactPerson: string;
  phone: string;
  whatsapp: string;
  email: string;
  category: string;
  address: string;
  city: string;
  taxId: string;
  paymentTermsDays: number;
  bankDetails: string;
  openingBalance: number;
  currentBalance: number;
  status: 'Active' | 'Inactive';
  createdAt: string;
}

export interface ProductCategory {
  id: string;
  name: string;
  parentId?: string;
  description: string;
  sortOrder: number;
  status: 'Active' | 'Inactive';
}

export interface Product {
  id: string;
  sku: string;
  productCode: string;
  name: string;
  categoryId: string;
  categoryName: string;
  brand: 'Halima Telecom' | 'HTE' | 'HG Electrical' | 'Halima Mobile' | 'TIP Accessories' | 'Halima Home';
  unit: 'Pcs' | 'Box' | 'Carton' | 'Set';
  purchasePrice: number;
  sellingPrice: number;
  distributorPrice: number;
  retailerPrice: number;
  currentStock: number;
  quarantineStock: number;
  minStockLevel: number;
  taxRate: number;
  hasExpiry: boolean;
  barcode: string;
  imageUrl: string;
  weightGrams: number;
  warrantyMonths: number;
  isVerifiedOfficial: boolean;
  description: string;
  status: 'Active' | 'Inactive';
}

export interface ProductBatch {
  id: string;
  batchNo: string;
  productId: string;
  productName: string;
  sku: string;
  warehouseId: string;
  poId?: string;
  poNumber?: string;
  supplierId?: string;
  mfgDate: string;
  expiryDate?: string;
  qtyReceived: number;
  qtyRemaining: number;
  costPrice: number;
  status: 'Active' | 'Depleted' | 'Expired';
}

export interface StockMovement {
  id: string;
  movementNo: string;
  productId: string;
  productName: string;
  sku: string;
  warehouseId: string;
  batchId?: string;
  type: 'IN' | 'OUT' | 'TRANSFER' | 'ADJUST_ADD' | 'ADJUST_SUB' | 'RETURN_RESTORE' | 'QUARANTINE';
  quantity: number;
  unitCost: number;
  referenceType: string;
  referenceNo: string;
  createdBy: string;
  createdAt: string;
  notes?: string;
}

export interface StockAdjustment {
  id: string;
  adjustmentNo: string;
  warehouseId: string;
  productId: string;
  productName: string;
  batchId?: string;
  type: 'Addition' | 'Subtraction';
  reason: 'Damage' | 'Return' | 'Theft' | 'Correction' | 'Opening Stock' | 'Other';
  quantity: number;
  costValue: number;
  status: 'Pending' | 'Approved' | 'Rejected';
  notes: string;
  requestedBy: string;
  approvedBy?: string;
  createdAt: string;
}

export interface LineItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  qty: number;
  unitPrice: number;
  costPrice: number;
  discountPercent: number;
  taxPercent: number;
  lineTotal: number;
}

export interface Quotation {
  id: string;
  quotationNo: string;
  customerId: string;
  customerName: string;
  salespersonId: string;
  date: string;
  validUntil: string;
  followUpDate: string;
  items: LineItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  deliveryCharge: number;
  grandTotal: number;
  status: 'Draft' | 'Sent' | 'Accepted' | 'Rejected' | 'Expired' | 'Cancelled';
  convertedInvoiceId?: string;
  notes: string;
  terms: string;
}

export type DistributionOrderStatus =
  | 'Draft'
  | 'Submitted'
  | 'Under Review'
  | 'Approved'
  | 'Partially Approved'
  | 'Confirmed'
  | 'Invoiced'
  | 'Packed'
  | 'Dispatched'
  | 'Delivered'
  | 'Completed'
  | 'Rejected'
  | 'Cancelled';

export interface SalesOrder {
  id: string;
  orderNo: string;
  orderLevel: 'Retailer-to-Distributor' | 'Distributor-Consolidated' | 'Direct-Customer';
  customerId: string;
  customerName: string;
  retailerId?: string;
  distributorId?: string;
  consolidatedFromIds?: string[];
  consolidatedIntoOrderId?: string;
  salespersonId: string;
  branchId: string;
  warehouseId: string;
  orderDate: string;
  expectedDate: string;
  items: LineItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  deliveryCharge: number;
  grandTotal: number;
  status: DistributionOrderStatus;
  invoiceId?: string;
  deliveryId?: string;
  notes: string;
  timeline: { status: string; by: string; at: string; note?: string }[];
}

export interface Invoice {
  id: string;
  invoiceNo: string;
  salesOrderId?: string;
  quotationId?: string;
  customerId: string;
  customerName: string;
  distributorId?: string;
  salespersonId: string;
  branchId: string;
  warehouseId: string;
  referenceNo: string;
  invoiceDate: string;
  dueDate: string;
  items: LineItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  deliveryCharge: number;
  grandTotal: number;
  returnedAmount: number;
  amountPaid: number;
  balanceDue: number;
  status: 'Draft' | 'Sent' | 'Partial' | 'Paid' | 'Overdue' | 'Cancelled';
  stockDeducted: boolean;
  deliveryId?: string;
  notes: string;
}

export interface PurchaseOrder {
  id: string;
  poNo: string;
  supplierId: string;
  supplierName: string;
  warehouseId: string;
  orderDate: string;
  expectedDeliveryDate: string;
  referenceNo: string;
  items: LineItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  deliveryCost: number;
  grandTotal: number;
  amountPaid: number;
  balanceDue: number;
  status: 'Draft' | 'Confirmed' | 'Received' | 'Cancelled';
  paymentStatus: 'Unpaid' | 'Partial' | 'Paid';
  stockReceived: boolean;
  notes: string;
}

export type PaymentMethod = 'Cash' | 'Bank Transfer' | 'Cheque' | 'Online' | 'bKash' | 'Nagad' | 'Other';

export interface CustomerPayment {
  id: string;
  receiptNo: string;
  customerId: string;
  customerName: string;
  invoiceId?: string;
  invoiceNo?: string;
  amount: number;
  paymentDate: string;
  method: PaymentMethod;
  chequeNo?: string;
  chequeDate?: string;
  depositDate?: string;
  bankName?: string;
  referenceNo: string;
  status: 'Cleared' | 'Pending' | 'Bounced';
  appliedToBalance: boolean;
  notes?: string;
}

export interface SupplierPayment {
  id: string;
  voucherNo: string;
  supplierId: string;
  supplierName: string;
  poId?: string;
  poNo?: string;
  amount: number;
  paymentDate: string;
  method: PaymentMethod;
  bankName?: string;
  chequeNo?: string;
  referenceNo: string;
  status: 'Cleared' | 'Pending' | 'Reversed';
  appliedToBalance: boolean;
  notes?: string;
}

export interface SalesReturn {
  id: string;
  returnNo: string;
  invoiceId: string;
  invoiceNo: string;
  customerId: string;
  customerName: string;
  returnDate: string;
  items: {
    productId: string;
    productName: string;
    sku: string;
    qty: number;
    unitPrice: number;
    condition: 'Good' | 'Damaged' | 'Expired';
    lineTotal: number;
  }[];
  totalAmount: number;
  refundMethod: 'Credit Note' | 'Cash' | 'Bank Transfer' | 'Adjust Balance';
  creditNoteNo?: string;
  excessRefundAmount: number;
  status: 'Pending' | 'Approved' | 'Rejected';
  reason: string;
}

export interface PurchaseReturn {
  id: string;
  returnNo: string;
  poId: string;
  poNo: string;
  supplierId: string;
  supplierName: string;
  returnDate: string;
  items: {
    productId: string;
    productName: string;
    sku: string;
    qty: number;
    unitCost: number;
    condition: 'Damaged' | 'Defective' | 'Expired' | 'Wrong Item';
    lineTotal: number;
  }[];
  totalAmount: number;
  debitNoteNo?: string;
  excessSupplierCredit: number;
  status: 'Pending' | 'Approved' | 'Rejected';
  reason: string;
}

export interface Driver {
  id: string;
  driverCode: string;
  name: string;
  phone: string;
  emergencyPhone: string;
  nidMasked: string;
  licenceNo: string;
  licenceExpiry: string;
  vehicleNumber: string;
  vehicleType: 'Truck' | 'Van' | 'Pickup' | 'Motorcycle';
  assignedRouteId: string;
  deliveriesCompleted: number;
  cashCollectedTotal: number;
  status: 'Active' | 'On Trip' | 'Off Duty';
}

export interface Vehicle {
  id: string;
  regNo: string;
  type: 'Truck' | 'Van' | 'Pickup' | 'Motorcycle';
  capacityKg: number;
  driverId?: string;
  branchId: string;
  fuelType: 'Diesel' | 'Petrol' | 'CNG';
  status: 'Available' | 'Dispatched' | 'Maintenance';
}

export interface Delivery {
  id: string;
  deliveryNo: string;
  challanNo: string;
  driverId: string;
  driverName: string;
  vehicleNo: string;
  routeId: string;
  routeName: string;
  deliveryDate: string;
  invoiceIds: string[];
  stops: {
    sequence: number;
    invoiceId: string;
    invoiceNo: string;
    customerId: string;
    customerName: string;
    address: string;
    phone: string;
    balanceDue: number;
    cashCollected: number;
    delivered: boolean;
  }[];
  totalCashCollected: number;
  dispatchTime?: string;
  deliveryTime?: string;
  returnTime?: string;
  proofOfDelivery?: string;
  notes: string;
  status: 'Pending' | 'Dispatched' | 'Delivered' | 'Cancelled';
}

export interface ExpenseCategory {
  id: string;
  name: string;
  description: string;
  monthlyBudget: number;
  annualBudget: number;
  status: 'Active' | 'Inactive';
}

export interface Expense {
  id: string;
  expenseNo: string;
  categoryId: string;
  categoryName: string;
  amount: number;
  taxAmount: number;
  paymentMethod: PaymentMethod;
  vendor: string;
  referenceNo: string;
  date: string;
  branchId: string;
  comments: string;
  receiptName?: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  rejectionReason?: string;
  createdBy: string;
}

export interface Salesperson {
  id: string;
  empCode: string;
  name: string;
  designation: 'Regional Sales Manager' | 'Area Sales Manager' | 'Sales Representative';
  phone: string;
  email: string;
  branchId: string;
  territoryId: string;
  monthlyTarget: number;
  commissionRate: number;
  attendanceToday: 'Present' | 'Field Visit' | 'Leave';
  status: 'Active' | 'Inactive';
}

export interface CommissionPayout {
  id: string;
  payoutNo: string;
  salespersonId: string;
  salespersonName: string;
  periodLabel: string;
  amount: number;
  paymentDate: string;
  method: PaymentMethod;
  referenceNo: string;
  notes?: string;
}

export type FanClubTier = 'Member' | 'Silver' | 'Gold' | 'Platinum' | 'VIP';

export interface FanClubMember {
  id: string;
  memberCode: string;
  name: string;
  whatsapp: string;
  dob: string;
  gender: 'Male' | 'Female' | 'Other';
  divisionId: string;
  districtId: string;
  memberType: 'Consumer' | 'Retailer' | 'Distributor';
  registrationSource: 'WhatsApp Bot' | 'QR Code' | 'Retailer Referral' | 'Campaign' | 'Admin';
  tier: FanClubTier;
  totalPurchaseValue: number;
  availablePoints: number;
  redeemedPoints: number;
  referralCode: string;
  optedIn: boolean;
  joinedAt: string;
}

export interface RewardItem {
  id: string;
  title: string;
  description: string;
  category: 'Mobile Accessory' | 'Cashback Voucher' | 'Discount Coupon' | 'Gift Hamper';
  requiredPoints: number;
  availableQty: number;
  validUntil: string;
  minTier: FanClubTier;
  status: 'Active' | 'Out of Stock' | 'Expired';
}

export interface RewardRedemption {
  id: string;
  redemptionCode: string;
  memberId: string;
  memberName: string;
  rewardId: string;
  rewardTitle: string;
  pointsUsed: number;
  couponCode: string;
  redeemedAt: string;
  status: 'Issued' | 'Claimed';
}

export interface WhatsAppMessage {
  id: string;
  sender: 'customer' | 'agent' | 'bot';
  text: string;
  timestamp: string;
  status: 'sent' | 'delivered' | 'read';
  attachmentType?: 'image' | 'product' | 'document' | 'buttons';
  productCard?: { id: string; name: string; price: number; sku: string };
  buttons?: string[];
}

export interface WhatsAppConversation {
  id: string;
  memberId: string;
  customerName: string;
  whatsapp: string;
  customerType: 'Consumer' | 'Retailer' | 'Distributor';
  tier: FanClubTier;
  unreadCount: number;
  assignedAgentId?: string;
  assignedAgentName?: string;
  status: 'Open' | 'Unassigned' | 'Closed';
  online: boolean;
  tags: string[];
  internalNotes: string;
  lastMessageAt: string;
  messages: WhatsAppMessage[];
}

export interface WhatsAppCampaign {
  id: string;
  name: string;
  type: 'Festival Promo' | 'New Product Launch' | 'Loyalty Reminder' | 'Distributor Scheme' | 'Reactivation';
  audienceFilter: string;
  audienceCount: number;
  templateTitle: string;
  messageBody: string;
  ctaButtonText: string;
  scheduledAt: string;
  status: 'Draft' | 'Scheduled' | 'Sent' | 'Completed';
  metrics: {
    sent: number;
    delivered: number;
    read: number;
    replied: number;
    failed: number;
    clicks: number;
    conversions: number;
    optOuts: number;
  };
}

export interface PromotionalOffer {
  id: string;
  code: string;
  title: string;
  type: 'Distributor Scheme' | 'Retailer Scheme' | 'Volume Discount' | 'Buy X Get Y' | 'Cashback' | 'Festival Campaign' | 'Coupon Code';
  discountPercent: number;
  minOrderAmount: number;
  validFrom: string;
  validTo: string;
  applicableTo: 'All' | 'Distributors' | 'Retailers' | 'Fan Club';
  usageCount: number;
  status: 'Active' | 'Scheduled' | 'Expired';
}

export interface SupportTicket {
  id: string;
  ticketNo: string;
  customerName: string;
  customerType: 'Distributor' | 'Retailer' | 'Consumer';
  phone: string;
  category: 'Complaint' | 'Warranty Claim' | 'Replacement' | 'Delivery Issue' | 'Billing Query';
  productId?: string;
  productName?: string;
  serialNo?: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  status: 'Open' | 'In Progress' | 'Escalated' | 'Resolved' | 'Closed';
  assignedTo: string;
  description: string;
  createdAt: string;
}

export interface ApprovalRequest {
  id: string;
  requestNo: string;
  type:
    | 'Distributor Approval'
    | 'Retailer Approval'
    | 'Credit Limit'
    | 'Sales Return'
    | 'Purchase Return'
    | 'Stock Adjustment'
    | 'Expense Approval'
    | 'Discount Approval';
  referenceId: string;
  referenceNo: string;
  title: string;
  requestedBy: string;
  amount: number;
  status: 'Pending' | 'Approved' | 'Rejected';
  reason?: string;
  createdAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface AppNotification {
  id: string;
  type:
    | 'distributor'
    | 'retailer'
    | 'approval'
    | 'order'
    | 'low_stock'
    | 'overdue'
    | 'expiry'
    | 'whatsapp'
    | 'delivery'
    | 'target'
    | 'reward';
  title: string;
  message: string;
  route: string;
  read: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  role: UserRole;
  action: 'Create' | 'Update' | 'Delete' | 'Approve' | 'Reject' | 'Login' | 'Logout' | 'Export' | 'Status Change' | 'Payment Reversal' | 'Stock Movement';
  module: string;
  recordId: string;
  oldValues?: string;
  newValues?: string;
  reason?: string;
  timestamp: string;
}

export interface AppSettings {
  id: string;
  companyName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  currencySymbol: string;
  taxRateDefault: number;
  financialYear: string;
  defaultPaymentTermsDays: number;
  invoicePrefix: string;
  quotationPrefix: string;
  poPrefix: string;
  autoApproveAdminExpenses: boolean;
  joiningBonusPoints: number;
  pointsPer100Bdt: number;
  referralBonusPoints: number;
  birthdayBonusPoints: number;
  whatsappConnectedMock: boolean;
  emailSmtpMock: string;
  smsGatewayMock: string;
}
