import Dexie, { Table } from 'dexie';
import {
  DemoUser,
  Lead,
  Customer,
  Distributor,
  Retailer,
  Supplier,
  ProductCategory,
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
  Branch,
  Warehouse,
  Territory,
  RouteItem,
} from '@/types';

export class HalimaCRMDatabase extends Dexie {
  users!: Table<DemoUser, string>;
  branches!: Table<Branch, string>;
  warehouses!: Table<Warehouse, string>;
  territories!: Table<Territory, string>;
  routes!: Table<RouteItem, string>;
  leads!: Table<Lead, string>;
  customers!: Table<Customer, string>;
  distributors!: Table<Distributor, string>;
  retailers!: Table<Retailer, string>;
  suppliers!: Table<Supplier, string>;
  categories!: Table<ProductCategory, string>;
  products!: Table<Product, string>;
  batches!: Table<ProductBatch, string>;
  stockMovements!: Table<StockMovement, string>;
  stockAdjustments!: Table<StockAdjustment, string>;
  quotations!: Table<Quotation, string>;
  salesOrders!: Table<SalesOrder, string>;
  invoices!: Table<Invoice, string>;
  purchaseOrders!: Table<PurchaseOrder, string>;
  customerPayments!: Table<CustomerPayment, string>;
  supplierPayments!: Table<SupplierPayment, string>;
  salesReturns!: Table<SalesReturn, string>;
  purchaseReturns!: Table<PurchaseReturn, string>;
  drivers!: Table<Driver, string>;
  vehicles!: Table<Vehicle, string>;
  deliveries!: Table<Delivery, string>;
  expenseCategories!: Table<ExpenseCategory, string>;
  expenses!: Table<Expense, string>;
  salespersons!: Table<Salesperson, string>;
  commissionPayouts!: Table<CommissionPayout, string>;
  fanClubMembers!: Table<FanClubMember, string>;
  rewards!: Table<RewardItem, string>;
  rewardRedemptions!: Table<RewardRedemption, string>;
  whatsappConversations!: Table<WhatsAppConversation, string>;
  whatsappCampaigns!: Table<WhatsAppCampaign, string>;
  promotions!: Table<PromotionalOffer, string>;
  supportTickets!: Table<SupportTicket, string>;
  approvals!: Table<ApprovalRequest, string>;
  notifications!: Table<AppNotification, string>;
  auditLogs!: Table<AuditLog, string>;
  settings!: Table<AppSettings, string>;

  constructor() {
    super('halima_group_crm_v1');
    this.version(1).stores({
      users: 'id, email, role, branchId',
      branches: 'id, code, divisionId',
      warehouses: 'id, code, branchId',
      territories: 'id, divisionId, districtId, managerId',
      routes: 'id, code, territoryId',
      leads: 'id, leadNo, stage, source, assignedTo, divisionId',
      customers: 'id, customerCode, customerType, status, divisionId, districtId, assignedSalespersonId, distributorId',
      distributors: 'id, distributorCode, stage, status, divisionId, districtId, territoryId, salesRepId',
      retailers: 'id, retailerCode, stage, status, distributorId, salespersonId, divisionId, districtId',
      suppliers: 'id, supplierCode, status, category',
      categories: 'id, name, parentId',
      products: 'id, sku, productCode, categoryId, brand, status',
      batches: 'id, batchNo, productId, warehouseId, status, expiryDate',
      stockMovements: 'id, movementNo, productId, warehouseId, type, createdAt',
      stockAdjustments: 'id, adjustmentNo, warehouseId, productId, status',
      quotations: 'id, quotationNo, customerId, salespersonId, status, date',
      salesOrders: 'id, orderNo, orderLevel, customerId, retailerId, distributorId, salespersonId, status, orderDate',
      invoices: 'id, invoiceNo, customerId, distributorId, salespersonId, branchId, status, invoiceDate, dueDate',
      purchaseOrders: 'id, poNo, supplierId, warehouseId, status, paymentStatus, orderDate',
      customerPayments: 'id, receiptNo, customerId, invoiceId, status, method, paymentDate',
      supplierPayments: 'id, voucherNo, supplierId, poId, status, paymentDate',
      salesReturns: 'id, returnNo, invoiceId, customerId, status, returnDate',
      purchaseReturns: 'id, returnNo, poId, supplierId, status, returnDate',
      drivers: 'id, driverCode, status, assignedRouteId',
      vehicles: 'id, regNo, type, status, branchId',
      deliveries: 'id, deliveryNo, challanNo, driverId, status, deliveryDate',
      expenseCategories: 'id, name, status',
      expenses: 'id, expenseNo, categoryId, branchId, status, date',
      salespersons: 'id, empCode, designation, branchId, territoryId',
      commissionPayouts: 'id, payoutNo, salespersonId, paymentDate',
      fanClubMembers: 'id, memberCode, whatsapp, tier, divisionId, districtId, optedIn, joinedAt',
      rewards: 'id, status, minTier, category',
      rewardRedemptions: 'id, redemptionCode, memberId, rewardId, redeemedAt',
      whatsappConversations: 'id, memberId, status, assignedAgentId, unreadCount, lastMessageAt',
      whatsappCampaigns: 'id, status, type, scheduledAt',
      promotions: 'id, code, type, status',
      supportTickets: 'id, ticketNo, customerType, status, priority, category',
      approvals: 'id, requestNo, type, status, createdAt',
      notifications: 'id, type, read, createdAt',
      auditLogs: 'id, userId, action, module, timestamp',
      settings: 'id',
    });
  }
}

export const db = new HalimaCRMDatabase();
