import { db } from '@/db/database';
import { ensureSeeded } from '@/db/seedData';
import { withLock, invalidateKeys } from './cache';
import { docNumber } from '@/utils/formatters';
import {
  AuditLog,
  Customer,
  CustomerPayment,
  Delivery,
  DemoUser,
  Distributor,
  DistributorStage,
  Expense,
  FanClubMember,
  Invoice,
  Lead,
  Product,
  ProductBatch,
  PurchaseOrder,
  PurchaseReturn,
  Quotation,
  Retailer,
  RetailerStage,
  RewardRedemption,
  SalesOrder,
  SalesReturn,
  StockAdjustment,
  SupplierPayment,
  WhatsAppCampaign,
  WhatsAppConversation,
  AppNotification,
} from '@/types';

const todayStr = () => new Date().toISOString().slice(0, 10);
const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

async function addAudit(
  user: DemoUser | null,
  action: AuditLog['action'],
  module: string,
  recordId: string,
  reason?: string,
  oldValues?: string,
  newValues?: string
) {
  await db.auditLogs.put({
    id: uid('log'),
    userId: user?.id || 'system',
    userName: user?.name || 'System',
    role: user?.role || 'super_admin',
    action,
    module,
    recordId,
    reason,
    oldValues,
    newValues,
    timestamp: new Date().toISOString(),
  });
}

async function addNotification(
  type: AppNotification['type'],
  title: string,
  message: string,
  route: string
) {
  await db.notifications.put({
    id: uid('ntf'),
    type,
    title,
    message,
    route,
    read: false,
    createdAt: new Date().toISOString(),
  });
}

// Reconciled FIFO / Earliest-Expiry batch stock deduction
async function deductStockFIFO(
  productId: string,
  qtyNeeded: number,
  referenceType: string,
  referenceNo: string,
  user: DemoUser | null
) {
  const product = await db.products.get(productId);
  if (!product) throw new Error('Product not found');
  if (product.currentStock < qtyNeeded) {
    throw new Error(`Insufficient stock for ${product.name} (Available: ${product.currentStock}, Required: ${qtyNeeded})`);
  }
  const activeBatches = await db.batches
    .where('productId')
    .equals(productId)
    .filter((b) => b.status === 'Active' && b.qtyRemaining > 0)
    .toArray();

  // Earliest expiry first, then FIFO by mfgDate
  activeBatches.sort((a, b) => {
    if (a.expiryDate && b.expiryDate) {
      const diff = a.expiryDate.localeCompare(b.expiryDate);
      if (diff !== 0) return diff;
    } else if (a.expiryDate) return -1;
    else if (b.expiryDate) return 1;
    return a.mfgDate.localeCompare(b.mfgDate);
  });

  let remaining = qtyNeeded;
  for (const batch of activeBatches) {
    if (remaining <= 0) break;
    const take = Math.min(batch.qtyRemaining, remaining);
    batch.qtyRemaining -= take;
    if (batch.qtyRemaining === 0) batch.status = 'Depleted';
    await db.batches.put(batch);
    remaining -= take;
  }

  product.currentStock -= qtyNeeded;
  await db.products.put(product);

  await db.stockMovements.put({
    id: uid('mov'),
    movementNo: `MOV-${Date.now().toString().slice(-6)}`,
    productId: product.id,
    productName: product.name,
    sku: product.sku,
    warehouseId: activeBatches[0]?.warehouseId || 'wh-cml-main',
    batchId: activeBatches[0]?.id,
    type: 'OUT',
    quantity: qtyNeeded,
    unitCost: product.purchasePrice,
    referenceType,
    referenceNo,
    createdBy: user?.name || 'System',
    createdAt: new Date().toISOString(),
  });
}

export const api = {
  async resetDemoData(user: DemoUser | null) {
    return withLock('reset-demo', async () => {
      await ensureSeeded(true);
      await addAudit(user, 'Update', 'Settings', 'demo-reset', 'Demo dataset reset to deterministic seed');
      await invalidateKeys();
    });
  },

  // --- LEADS ---
  async saveLead(lead: Partial<Lead> & { id?: string }, user: DemoUser | null) {
    return withLock(`lead-${lead.id || 'new'}`, async () => {
      const isNew = !lead.id;
      const count = isNew ? await db.leads.count() : 0;
      const record: Lead = {
        id: lead.id || uid('lead'),
        leadNo: lead.leadNo || `LD-${String(count + 1).padStart(4, '0')}`,
        businessName: lead.businessName || '',
        contactName: lead.contactName || '',
        phone: lead.phone || '',
        whatsapp: lead.whatsapp || lead.phone || '',
        email: lead.email || '',
        source: lead.source || 'Field Visit',
        stage: lead.stage || 'New',
        expectedValue: Number(lead.expectedValue || 0),
        divisionId: lead.divisionId || 'div-dhk',
        districtId: lead.districtId || 'dst-dhk',
        assignedTo: lead.assignedTo || 'sp-001',
        nextFollowUpDate: lead.nextFollowUpDate || todayStr(),
        lostReason: lead.lostReason,
        notes: lead.notes || '',
        createdAt: lead.createdAt || todayStr(),
        activities: lead.activities || [
          { id: uid('la'), type: 'Created', summary: 'Lead created in CRM', by: user?.name || 'Admin', at: new Date().toISOString() },
        ],
      };
      await db.leads.put(record);
      await addAudit(user, isNew ? 'Create' : 'Update', 'Leads', record.id);
      await invalidateKeys('leads', 'dashboard');
      return record;
    });
  },

  // --- CUSTOMERS ---
  async saveCustomer(cust: Partial<Customer> & { id?: string }, user: DemoUser | null) {
    return withLock(`cust-${cust.id || 'new'}`, async () => {
      const isNew = !cust.id;
      const count = isNew ? await db.customers.count() : 0;
      const record: Customer = {
        id: cust.id || uid('cust'),
        customerCode: cust.customerCode || `CUS-${String(count + 1).padStart(4, '0')}`,
        businessName: cust.businessName || '',
        contactPerson: cust.contactPerson || '',
        phone: cust.phone || '',
        whatsapp: cust.whatsapp || cust.phone || '',
        email: cust.email || '',
        address: cust.address || '',
        divisionId: cust.divisionId || 'div-dhk',
        districtId: cust.districtId || 'dst-dhk',
        city: cust.city || 'Dhaka',
        taxId: cust.taxId || '',
        customerType: cust.customerType || 'Wholesale',
        groupName: cust.groupName || 'Standard',
        creditLimit: Number(cust.creditLimit || 0),
        openingBalance: Number(cust.openingBalance || 0),
        currentBalance: Number(cust.currentBalance ?? cust.openingBalance ?? 0),
        paymentTermsDays: Number(cust.paymentTermsDays || 15),
        assignedSalespersonId: cust.assignedSalespersonId || 'sp-001',
        routeId: cust.routeId || 'rt-01',
        status: cust.status || 'Active',
        createdAt: cust.createdAt || todayStr(),
      };
      await db.customers.put(record);
      await addAudit(user, isNew ? 'Create' : 'Update', 'Customers', record.id);
      await invalidateKeys('customers', 'dashboard');
      return record;
    });
  },

  // --- DISTRIBUTOR ONBOARDING & APPROVAL ---
  async saveDistributor(dist: Partial<Distributor> & { id?: string }, user: DemoUser | null) {
    return withLock(`dist-${dist.id || 'new'}`, async () => {
      const isNew = !dist.id;
      const count = isNew ? await db.distributors.count() : 0;
      const id = dist.id || uid('dist');
      const record: Distributor = {
        id,
        distributorCode: dist.distributorCode || `DIST-${String(count + 1).padStart(4, '0')}`,
        applicationNo: dist.applicationNo || `DAPP-${String(count + 1).padStart(4, '0')}`,
        businessName: dist.businessName || '',
        ownerName: dist.ownerName || '',
        mobile: dist.mobile || '',
        whatsapp: dist.whatsapp || dist.mobile || '',
        email: dist.email || '',
        businessType: dist.businessType || 'Sole Proprietorship',
        yearsInBusiness: Number(dist.yearsInBusiness || 3),
        currentBrands: dist.currentBrands || 'Halima Telecom',
        monthlyTurnover: Number(dist.monthlyTurnover || 1000000),
        employeeCount: Number(dist.employeeCount || 5),
        divisionId: dist.divisionId || 'div-dhk',
        districtId: dist.districtId || 'dst-dhk',
        upazila: dist.upazila || 'Sadar',
        postalCode: dist.postalCode || '1000',
        address: dist.address || '',
        warehouseAddress: dist.warehouseAddress || dist.address || '',
        lat: Number(dist.lat || 23.8103),
        lng: Number(dist.lng || 90.4125),
        requestedCreditLimit: Number(dist.requestedCreditLimit || 1000000),
        approvedCreditLimit: Number(dist.approvedCreditLimit || 0),
        securityDeposit: Number(dist.securityDeposit || 250000),
        paymentTermsDays: Number(dist.paymentTermsDays || 15),
        bankReference: dist.bankReference || '',
        expectedMonthlySales: Number(dist.expectedMonthlySales || 1500000),
        warehouseCapacitySqFt: Number(dist.warehouseCapacitySqFt || 1500),
        territoryId: dist.territoryId || 'ter-01',
        salesManagerId: dist.salesManagerId || 'sp-001',
        salesRepId: dist.salesRepId || 'sp-006',
        productCategories: dist.productCategories || ['Mobile Chargers', 'Power Banks'],
        priceListTier: dist.priceListTier || 'Tier B (Regional)',
        monthlyTarget: Number(dist.monthlyTarget || 1500000),
        achievedSales: Number(dist.achievedSales || 0),
        currentBalance: Number(dist.currentBalance || 0),
        stage: dist.stage || 'New Application',
        kycStatus: dist.kycStatus || 'Pending',
        agreementSigned: Boolean(dist.agreementSigned),
        documents: dist.documents || [
          { id: uid('doc'), docType: 'National ID', fileName: 'nid_copy.pdf', maskedNumber: 'NID-****-4421', status: 'Pending', uploadedAt: todayStr() },
          { id: uid('doc'), docType: 'Trade Licence', fileName: 'trade_licence.pdf', maskedNumber: 'TL-****-8821', status: 'Pending', uploadedAt: todayStr() },
        ],
        retailerCount: Number(dist.retailerCount || 0),
        status: dist.status || 'Pending',
        createdAt: dist.createdAt || todayStr(),
        timeline: dist.timeline || [
          { id: uid('tl'), stage: dist.stage || 'New Application', action: 'Distributor application submitted', by: user?.name || 'Admin', at: new Date().toISOString() },
        ],
      };
      await db.distributors.put(record);
      if (isNew) {
        await db.approvals.put({
          id: uid('apr'),
          requestNo: `APR-${Date.now().toString().slice(-6)}`,
          type: 'Distributor Approval',
          referenceId: record.id,
          referenceNo: record.applicationNo,
          title: `Onboard ${record.businessName}`,
          requestedBy: user?.name || 'System',
          amount: record.requestedCreditLimit,
          status: 'Pending',
          createdAt: new Date().toISOString(),
        });
        await addNotification('distributor', 'New Distributor Application', `${record.businessName} submitted application ${record.applicationNo}.`, '/distributors/pipeline');
      }
      await addAudit(user, isNew ? 'Create' : 'Update', 'Distributors', record.id);
      await invalidateKeys('distributors', 'approvals', 'notifications', 'dashboard');
      return record;
    });
  },

  async advanceDistributorStage(
    distributorId: string,
    nextStage: DistributorStage,
    user: DemoUser | null,
    note?: string,
    approvedCreditLimit?: number
  ) {
    return withLock(`dist-stage-${distributorId}`, async () => {
      const dist = await db.distributors.get(distributorId);
      if (!dist) throw new Error('Distributor not found');
      const oldStage = dist.stage;
      dist.stage = nextStage;
      if (nextStage === 'Under Verification' || nextStage === 'Field Verification') dist.kycStatus = 'In Review';
      if (nextStage === 'Management Approval' || nextStage === 'Agreement Pending') dist.kycStatus = 'Verified';

      if (nextStage === 'Active Distributor') {
        dist.status = 'Active';
        dist.kycStatus = 'Verified';
        dist.agreementSigned = true;
        dist.approvedCreditLimit = approvedCreditLimit || dist.approvedCreditLimit || dist.requestedCreditLimit;
        dist.documents = dist.documents.map((d) => ({ ...d, status: 'Verified' }));

        // Automatically create/activate linked customer account & ledger!
        const custId = `cust-d-${dist.id}`;
        const existingCust = await db.customers.where('distributorId').equals(dist.id).first();
        if (!existingCust) {
          await db.customers.put({
            id: custId,
            customerCode: dist.distributorCode,
            businessName: dist.businessName,
            contactPerson: dist.ownerName,
            phone: dist.mobile,
            whatsapp: dist.whatsapp,
            email: dist.email,
            address: dist.address,
            divisionId: dist.divisionId,
            districtId: dist.districtId,
            city: dist.upazila,
            taxId: `BIN-${dist.distributorCode}`,
            customerType: 'Distributor',
            groupName: dist.priceListTier,
            creditLimit: dist.approvedCreditLimit,
            openingBalance: 0,
            currentBalance: dist.currentBalance,
            paymentTermsDays: dist.paymentTermsDays,
            assignedSalespersonId: dist.salesRepId,
            routeId: 'rt-01',
            status: 'Active',
            distributorId: dist.id,
            createdAt: todayStr(),
          });
        }
        // Mark any pending approval as Approved
        const pendingApr = await db.approvals.where('status').equals('Pending').filter((a) => a.referenceId === dist.id).first();
        if (pendingApr) {
          pendingApr.status = 'Approved';
          pendingApr.reviewedBy = user?.name || 'Admin';
          pendingApr.reviewedAt = new Date().toISOString();
          await db.approvals.put(pendingApr);
        }
        await addNotification(
          'distributor',
          'Distributor Activated (Welcome Sent)',
          `${dist.businessName} (${dist.distributorCode}) is now Active with ৳${dist.approvedCreditLimit.toLocaleString()} credit limit. Simulated WhatsApp welcome sent.`,
          `/distributors/all`
        );
      } else if (nextStage === 'Rejected' || nextStage === 'Suspended') {
        dist.status = nextStage === 'Rejected' ? 'Rejected' : 'Suspended';
      }

      dist.timeline = [
        ...dist.timeline,
        { id: uid('tl'), stage: nextStage, action: `Moved from ${oldStage} to ${nextStage}`, by: user?.name || 'Admin', at: new Date().toISOString(), note },
      ];
      await db.distributors.put(dist);
      await addAudit(user, 'Status Change', 'Distributors', dist.id, note, oldStage, nextStage);
      await invalidateKeys('distributors', 'customers', 'approvals', 'notifications', 'dashboard');
      return dist;
    });
  },

  // --- RETAILER ONBOARDING & MAPPING ---
  async saveRetailer(ret: Partial<Retailer> & { id?: string }, user: DemoUser | null) {
    return withLock(`ret-${ret.id || 'new'}`, async () => {
      const isNew = !ret.id;
      const count = isNew ? await db.retailers.count() : 0;
      const record: Retailer = {
        id: ret.id || uid('ret'),
        retailerCode: ret.retailerCode || `RET-${String(count + 1).padStart(5, '0')}`,
        shopName: ret.shopName || '',
        ownerName: ret.ownerName || '',
        phone: ret.phone || '',
        whatsapp: ret.whatsapp || ret.phone || '',
        email: ret.email || '',
        shopCategory: ret.shopCategory || 'Mobile & Gadgets',
        registrationSource: ret.registrationSource || 'Admin Registration',
        nidMasked: ret.nidMasked || 'NID-****-5510',
        tradeLicenceMasked: ret.tradeLicenceMasked || 'TL-****-3310',
        divisionId: ret.divisionId || 'div-dhk',
        districtId: ret.districtId || 'dst-dhk',
        upazila: ret.upazila || 'Sadar',
        address: ret.address || '',
        lat: Number(ret.lat || 23.8103),
        lng: Number(ret.lng || 90.4125),
        distributorId: ret.distributorId || 'dist-001',
        salespersonId: ret.salespersonId || 'sp-001',
        monthlyPurchaseEstimate: Number(ret.monthlyPurchaseEstimate || 150000),
        preferredCategories: ret.preferredCategories || ['Mobile Chargers', 'Power Banks'],
        paymentTermsDays: Number(ret.paymentTermsDays || 7),
        creditLimit: Number(ret.creditLimit || 150000),
        currentBalance: Number(ret.currentBalance || 0),
        loyaltyPoints: Number(ret.loyaltyPoints || 100),
        stage: ret.stage || 'Registration',
        status: ret.status || 'Pending',
        createdAt: ret.createdAt || todayStr(),
      };
      await db.retailers.put(record);
      if (isNew) {
        await addNotification('retailer', 'New Retailer Registered', `${record.shopName} mapped to distributor ${record.distributorId}.`, '/retailers/pipeline');
      }
      await addAudit(user, isNew ? 'Create' : 'Update', 'Retailers', record.id);
      await invalidateKeys('retailers', 'distributors', 'notifications', 'dashboard');
      return record;
    });
  },

  async approveRetailer(retailerId: string, nextStage: RetailerStage, user: DemoUser | null, distributorId?: string) {
    return withLock(`ret-stage-${retailerId}`, async () => {
      const ret = await db.retailers.get(retailerId);
      if (!ret) throw new Error('Retailer not found');
      if (distributorId) ret.distributorId = distributorId;
      ret.stage = nextStage;
      if (nextStage === 'Active Retailer') {
        ret.status = 'Active';
        const dist = await db.distributors.get(ret.distributorId);
        if (dist) {
          dist.retailerCount += 1;
          await db.distributors.put(dist);
        }
      } else if (nextStage === 'Rejected') {
        ret.status = 'Blocked';
      }
      await db.retailers.put(ret);
      await addAudit(user, 'Status Change', 'Retailers', ret.id, undefined, undefined, nextStage);
      await invalidateKeys('retailers', 'distributors', 'dashboard');
      return ret;
    });
  },

  // --- QUOTATIONS & CONVERSION ---
  async saveQuotation(quote: Partial<Quotation> & { id?: string }, user: DemoUser | null) {
    return withLock(`qt-${quote.id || 'new'}`, async () => {
      const isNew = !quote.id;
      const count = isNew ? await db.quotations.count() : 0;
      const record: Quotation = {
        id: quote.id || uid('qt'),
        quotationNo: quote.quotationNo || docNumber('QT', new Date(), count + 1),
        customerId: quote.customerId || '',
        customerName: quote.customerName || '',
        salespersonId: quote.salespersonId || 'sp-001',
        date: quote.date || todayStr(),
        validUntil: quote.validUntil || todayStr(),
        followUpDate: quote.followUpDate || todayStr(),
        items: quote.items || [],
        subtotal: Number(quote.subtotal || 0),
        discountAmount: Number(quote.discountAmount || 0),
        taxAmount: Number(quote.taxAmount || 0),
        deliveryCharge: Number(quote.deliveryCharge || 0),
        grandTotal: Number(quote.grandTotal || 0),
        status: quote.status || 'Draft',
        convertedInvoiceId: quote.convertedInvoiceId,
        notes: quote.notes || '',
        terms: quote.terms || 'Standard Halima Group terms apply.',
      };
      await db.quotations.put(record);
      await addAudit(user, isNew ? 'Create' : 'Update', 'Quotations', record.id);
      await invalidateKeys('quotations', 'dashboard');
      return record;
    });
  },

  async convertQuotationToInvoice(quotationId: string, user: DemoUser | null) {
    return withLock(`qt-conv-${quotationId}`, async () => {
      const qt = await db.quotations.get(quotationId);
      if (!qt) throw new Error('Quotation not found');
      if (qt.convertedInvoiceId) throw new Error('This quotation has already been converted to an invoice.');
      if (qt.status !== 'Accepted') throw new Error('Only Accepted quotations can be converted to invoices.');

      const cust = await db.customers.get(qt.customerId);
      const count = await db.invoices.count();
      const invId = uid('inv');
      const due = new Date();
      due.setDate(due.getDate() + (cust?.paymentTermsDays || 15));

      const inv: Invoice = {
        id: invId,
        invoiceNo: docNumber('INV', new Date(), count + 1),
        quotationId: qt.id,
        customerId: qt.customerId,
        customerName: qt.customerName,
        distributorId: cust?.distributorId,
        salespersonId: qt.salespersonId,
        branchId: 'br-cml-hq',
        warehouseId: 'wh-cml-main',
        referenceNo: qt.quotationNo,
        invoiceDate: todayStr(),
        dueDate: due.toISOString().slice(0, 10),
        items: qt.items,
        subtotal: qt.subtotal,
        discountAmount: qt.discountAmount,
        taxAmount: qt.taxAmount,
        deliveryCharge: qt.deliveryCharge,
        grandTotal: qt.grandTotal,
        returnedAmount: 0,
        amountPaid: 0,
        balanceDue: qt.grandTotal,
        status: 'Draft',
        stockDeducted: false,
        notes: `Converted from Quotation ${qt.quotationNo}`,
      };
      await db.invoices.put(inv);
      qt.convertedInvoiceId = invId;
      await db.quotations.put(qt);
      await addAudit(user, 'Create', 'Invoices', inv.id, `Converted from ${qt.quotationNo}`);
      await invalidateKeys('quotations', 'invoices', 'dashboard');
      return inv;
    });
  },

  // --- SALES ORDERS & CONSOLIDATED ORDERING ---
  async saveSalesOrder(order: Partial<SalesOrder> & { id?: string }, user: DemoUser | null) {
    return withLock(`so-${order.id || 'new'}`, async () => {
      const isNew = !order.id;
      const count = isNew ? await db.salesOrders.count() : 0;
      const record: SalesOrder = {
        id: order.id || uid('so'),
        orderNo: order.orderNo || docNumber('SO', new Date(), count + 1),
        orderLevel: order.orderLevel || 'Direct-Customer',
        customerId: order.customerId || '',
        customerName: order.customerName || '',
        retailerId: order.retailerId,
        distributorId: order.distributorId,
        consolidatedFromIds: order.consolidatedFromIds,
        salespersonId: order.salespersonId || 'sp-001',
        branchId: order.branchId || 'br-dhk-c',
        warehouseId: order.warehouseId || 'wh-dhk-tejg',
        orderDate: order.orderDate || todayStr(),
        expectedDate: order.expectedDate || todayStr(),
        items: order.items || [],
        subtotal: Number(order.subtotal || 0),
        discountAmount: Number(order.discountAmount || 0),
        taxAmount: Number(order.taxAmount || 0),
        deliveryCharge: Number(order.deliveryCharge || 0),
        grandTotal: Number(order.grandTotal || 0),
        status: order.status || 'Submitted',
        notes: order.notes || '',
        timeline: order.timeline || [{ status: order.status || 'Submitted', by: user?.name || 'User', at: new Date().toISOString() }],
      };
      await db.salesOrders.put(record);
      if (isNew) {
        await addNotification('order', 'New Order Submitted', `${record.orderNo} from ${record.customerName} (৳${record.grandTotal.toLocaleString()})`, '/sales/orders');
      }
      await addAudit(user, isNew ? 'Create' : 'Update', 'Sales Orders', record.id);
      await invalidateKeys('salesOrders', 'notifications', 'dashboard');
      return record;
    });
  },

  async consolidateRetailerOrders(orderIds: string[], distributorId: string, user: DemoUser | null) {
    return withLock(`consolidate-${distributorId}`, async () => {
      if (orderIds.length === 0) throw new Error('Select at least one retailer order to consolidate.');
      const orders = (await Promise.all(orderIds.map((id) => db.salesOrders.get(id)))).filter(Boolean) as SalesOrder[];
      const eligible = orders.filter((o) => !o.consolidatedIntoOrderId && o.status !== 'Cancelled' && o.status !== 'Rejected');
      if (eligible.length === 0) throw new Error('Selected orders are already consolidated or ineligible.');

      const dist = await db.distributors.get(distributorId);
      const cust = await db.customers.where('distributorId').equals(distributorId).first();
      const mergedItemsMap = new Map<string, SalesOrder['items'][0]>();
      for (const ord of eligible) {
        for (const item of ord.items) {
          const existing = mergedItemsMap.get(item.productId);
          if (existing) {
            existing.qty += item.qty;
            existing.lineTotal += item.lineTotal;
          } else {
            mergedItemsMap.set(item.productId, { ...item, id: uid('soi') });
          }
        }
      }
      const items = Array.from(mergedItemsMap.values());
      const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
      const taxAmount = Math.round(subtotal * 0.05);
      const count = await db.salesOrders.count();
      const consolidated: SalesOrder = {
        id: uid('so'),
        orderNo: docNumber('SO', new Date(), count + 1),
        orderLevel: 'Distributor-Consolidated',
        customerId: cust?.id || 'cust-d-001',
        customerName: dist?.businessName || 'Authorized Distributor',
        distributorId,
        consolidatedFromIds: eligible.map((o) => o.id),
        salespersonId: dist?.salesRepId || 'sp-001',
        branchId: 'br-dhk-c',
        warehouseId: 'wh-dhk-tejg',
        orderDate: todayStr(),
        expectedDate: todayStr(),
        items,
        subtotal,
        discountAmount: 0,
        taxAmount,
        deliveryCharge: 0,
        grandTotal: subtotal + taxAmount,
        status: 'Submitted',
        notes: `Consolidated from ${eligible.length} retailer orders (${eligible.map((e) => e.orderNo).join(', ')})`,
        timeline: [{ status: 'Submitted', by: user?.name || 'Distributor', at: new Date().toISOString(), note: 'Consolidated to Halima Group' }],
      };

      await db.salesOrders.put(consolidated);
      for (const ord of eligible) {
        ord.consolidatedIntoOrderId = consolidated.id;
        ord.status = 'Approved';
        ord.timeline.push({ status: 'Approved', by: user?.name || 'Distributor', at: new Date().toISOString(), note: `Consolidated into ${consolidated.orderNo}` });
        await db.salesOrders.put(ord);
      }
      await addNotification('order', 'Consolidated Distributor Order', `${consolidated.orderNo} submitted by ${consolidated.customerName} (${eligible.length} retailer orders).`, '/sales/orders');
      await addAudit(user, 'Create', 'Sales Orders', consolidated.id, 'Consolidated retailer orders');
      await invalidateKeys('salesOrders', 'notifications', 'dashboard');
      return consolidated;
    });
  },

  async convertOrderToInvoice(orderId: string, user: DemoUser | null) {
    return withLock(`so-inv-${orderId}`, async () => {
      const ord = await db.salesOrders.get(orderId);
      if (!ord) throw new Error('Order not found');
      if (ord.invoiceId) throw new Error('Order already invoiced.');

      const count = await db.invoices.count();
      const due = new Date();
      due.setDate(due.getDate() + 15);
      const inv: Invoice = {
        id: uid('inv'),
        invoiceNo: docNumber('INV', new Date(), count + 1),
        salesOrderId: ord.id,
        customerId: ord.customerId,
        customerName: ord.customerName,
        distributorId: ord.distributorId,
        salespersonId: ord.salespersonId,
        branchId: ord.branchId,
        warehouseId: ord.warehouseId,
        referenceNo: ord.orderNo,
        invoiceDate: todayStr(),
        dueDate: due.toISOString().slice(0, 10),
        items: ord.items,
        subtotal: ord.subtotal,
        discountAmount: ord.discountAmount,
        taxAmount: ord.taxAmount,
        deliveryCharge: ord.deliveryCharge,
        grandTotal: ord.grandTotal,
        returnedAmount: 0,
        amountPaid: 0,
        balanceDue: ord.grandTotal,
        status: 'Draft',
        stockDeducted: false,
        notes: `Generated from Order ${ord.orderNo}`,
      };
      await db.invoices.put(inv);
      ord.invoiceId = inv.id;
      ord.status = 'Invoiced';
      ord.timeline.push({ status: 'Invoiced', by: user?.name || 'Admin', at: new Date().toISOString(), note: inv.invoiceNo });
      await db.salesOrders.put(ord);
      await addAudit(user, 'Create', 'Invoices', inv.id, `From order ${ord.orderNo}`);
      await invalidateKeys('salesOrders', 'invoices', 'dashboard');
      return inv;
    });
  },

  // --- INVOICES (WITH ATOMIC STOCK & LEDGER POSTING ON FIRST TRANSITION TO SENT) ---
  async saveAndPostInvoice(invInput: Partial<Invoice> & { id?: string }, postAsSent: boolean, user: DemoUser | null) {
    return withLock(`inv-${invInput.id || 'new'}`, async () => {
      const isNew = !invInput.id;
      const count = isNew ? await db.invoices.count() : 0;
      const existing = invInput.id ? await db.invoices.get(invInput.id) : undefined;
      const inv: Invoice = {
        id: invInput.id || uid('inv'),
        invoiceNo: invInput.invoiceNo || existing?.invoiceNo || docNumber('INV', new Date(), count + 1),
        salesOrderId: invInput.salesOrderId || existing?.salesOrderId,
        quotationId: invInput.quotationId || existing?.quotationId,
        customerId: invInput.customerId || existing?.customerId || '',
        customerName: invInput.customerName || existing?.customerName || '',
        distributorId: invInput.distributorId || existing?.distributorId,
        salespersonId: invInput.salespersonId || existing?.salespersonId || 'sp-001',
        branchId: invInput.branchId || existing?.branchId || 'br-cml-hq',
        warehouseId: invInput.warehouseId || existing?.warehouseId || 'wh-cml-main',
        referenceNo: invInput.referenceNo || existing?.referenceNo || '',
        invoiceDate: invInput.invoiceDate || existing?.invoiceDate || todayStr(),
        dueDate: invInput.dueDate || existing?.dueDate || todayStr(),
        items: invInput.items || existing?.items || [],
        subtotal: Number(invInput.subtotal ?? existing?.subtotal ?? 0),
        discountAmount: Number(invInput.discountAmount ?? existing?.discountAmount ?? 0),
        taxAmount: Number(invInput.taxAmount ?? existing?.taxAmount ?? 0),
        deliveryCharge: Number(invInput.deliveryCharge ?? existing?.deliveryCharge ?? 0),
        grandTotal: Number(invInput.grandTotal ?? existing?.grandTotal ?? 0),
        returnedAmount: Number(existing?.returnedAmount ?? 0),
        amountPaid: Number(existing?.amountPaid ?? 0),
        balanceDue: Number(invInput.grandTotal ?? existing?.grandTotal ?? 0) - Number(existing?.amountPaid ?? 0),
        status: postAsSent ? (existing?.amountPaid ? 'Partial' : 'Sent') : existing?.status || 'Draft',
        stockDeducted: existing?.stockDeducted || false,
        deliveryId: existing?.deliveryId,
        notes: invInput.notes ?? existing?.notes ?? '',
      };

      // First transition to Sent -> validate stock, deduct FIFO/EEFO once, update customer/distributor ledger!
      if (postAsSent && !inv.stockDeducted) {
        await db.transaction('rw', [db.products, db.batches, db.stockMovements, db.customers, db.distributors, db.invoices, db.auditLogs], async () => {
          for (const item of inv.items) {
            await deductStockFIFO(item.productId, item.qty, 'Invoice', inv.invoiceNo, user);
          }
          inv.stockDeducted = true;
          const cust = await db.customers.get(inv.customerId);
          if (cust) {
            cust.currentBalance += inv.balanceDue;
            await db.customers.put(cust);
          }
          if (inv.distributorId) {
            const dist = await db.distributors.get(inv.distributorId);
            if (dist) {
              dist.currentBalance += inv.balanceDue;
              dist.achievedSales += inv.grandTotal;
              await db.distributors.put(dist);
            }
          }
          await db.invoices.put(inv);
        });
      } else {
        await db.invoices.put(inv);
      }
      await addAudit(user, isNew ? 'Create' : 'Update', 'Invoices', inv.id, postAsSent ? 'Posted & stock checked' : 'Saved Draft');
      await invalidateKeys('invoices', 'products', 'batches', 'customers', 'distributors', 'stockMovements', 'dashboard');
      return inv;
    });
  },

  // --- CUSTOMER PAYMENTS (WITH REVERSAL SUPPORT) ---
  async recordCustomerPayment(pay: Partial<CustomerPayment> & { id?: string }, user: DemoUser | null) {
    return withLock(`cpay-${pay.id || 'new'}`, async () => {
      const existing = pay.id ? await db.customerPayments.get(pay.id) : undefined;
      const count = !existing ? await db.customerPayments.count() : 0;

      await db.transaction('rw', [db.customerPayments, db.invoices, db.customers, db.distributors, db.auditLogs], async () => {
        // Reverse previous financial effect if editing an already-applied payment
        if (existing && existing.appliedToBalance) {
          const prevCust = await db.customers.get(existing.customerId);
          if (prevCust) {
            prevCust.currentBalance += existing.amount;
            await db.customers.put(prevCust);
            if (prevCust.distributorId) {
              const d = await db.distributors.get(prevCust.distributorId);
              if (d) {
                d.currentBalance += existing.amount;
                await db.distributors.put(d);
              }
            }
          }
          if (existing.invoiceId) {
            const prevInv = await db.invoices.get(existing.invoiceId);
            if (prevInv) {
              prevInv.amountPaid = Math.max(0, prevInv.amountPaid - existing.amount);
              prevInv.balanceDue = prevInv.grandTotal - prevInv.returnedAmount - prevInv.amountPaid;
              prevInv.status = prevInv.amountPaid === 0 ? 'Sent' : prevInv.balanceDue <= 0 ? 'Paid' : 'Partial';
              await db.invoices.put(prevInv);
            }
          }
        }

        const status = pay.status || 'Cleared';
        const shouldApply = status === 'Cleared';
        const amount = Number(pay.amount || 0);
        const record: CustomerPayment = {
          id: existing?.id || uid('rec'),
          receiptNo: pay.receiptNo || existing?.receiptNo || docNumber('REC', new Date(), count + 1),
          customerId: pay.customerId || '',
          customerName: pay.customerName || '',
          invoiceId: pay.invoiceId,
          invoiceNo: pay.invoiceNo,
          amount,
          paymentDate: pay.paymentDate || todayStr(),
          method: pay.method || 'Bank Transfer',
          bankName: pay.bankName,
          chequeNo: pay.chequeNo,
          chequeDate: pay.chequeDate,
          depositDate: pay.depositDate,
          referenceNo: pay.referenceNo || `TXN-${Date.now().toString().slice(-5)}`,
          status,
          appliedToBalance: shouldApply,
          notes: pay.notes,
        };

        if (shouldApply) {
          const cust = await db.customers.get(record.customerId);
          if (cust) {
            cust.currentBalance = Math.max(0, cust.currentBalance - amount);
            await db.customers.put(cust);
            if (cust.distributorId) {
              const d = await db.distributors.get(cust.distributorId);
              if (d) {
                d.currentBalance = Math.max(0, d.currentBalance - amount);
                await db.distributors.put(d);
              }
            }
          }
          if (record.invoiceId) {
            const inv = await db.invoices.get(record.invoiceId);
            if (inv) {
              inv.amountPaid += amount;
              inv.balanceDue = Math.max(0, inv.grandTotal - inv.returnedAmount - inv.amountPaid);
              inv.status = inv.balanceDue <= 0 ? 'Paid' : inv.amountPaid > 0 ? 'Partial' : inv.status;
              await db.invoices.put(inv);
            }
          }
        }
        await db.customerPayments.put(record);
        await addAudit(user, existing ? 'Payment Reversal' : 'Create', 'Customer Payments', record.id, `${record.receiptNo} (${status}) ৳${amount}`);
      });

      await invalidateKeys('customerPayments', 'invoices', 'customers', 'distributors', 'dashboard');
    });
  },

  async deleteCustomerPayment(paymentId: string, user: DemoUser | null) {
    return withLock(`cpay-del-${paymentId}`, async () => {
      const existing = await db.customerPayments.get(paymentId);
      if (!existing) return;
      await db.transaction('rw', [db.customerPayments, db.invoices, db.customers, db.distributors, db.auditLogs], async () => {
        if (existing.appliedToBalance) {
          const cust = await db.customers.get(existing.customerId);
          if (cust) {
            cust.currentBalance += existing.amount;
            await db.customers.put(cust);
          }
          if (existing.invoiceId) {
            const inv = await db.invoices.get(existing.invoiceId);
            if (inv) {
              inv.amountPaid = Math.max(0, inv.amountPaid - existing.amount);
              inv.balanceDue = inv.grandTotal - inv.returnedAmount - inv.amountPaid;
              inv.status = inv.amountPaid === 0 ? 'Sent' : 'Partial';
              await db.invoices.put(inv);
            }
          }
        }
        await db.customerPayments.delete(paymentId);
        await addAudit(user, 'Payment Reversal', 'Customer Payments', paymentId, `Deleted & reversed ${existing.receiptNo}`);
      });
      await invalidateKeys('customerPayments', 'invoices', 'customers', 'distributors', 'dashboard');
    });
  },

  // --- PURCHASE ORDERS ---
  async saveAndReceivePO(poInput: Partial<PurchaseOrder> & { id?: string }, receiveNow: boolean, user: DemoUser | null) {
    return withLock(`po-${poInput.id || 'new'}`, async () => {
      const existing = poInput.id ? await db.purchaseOrders.get(poInput.id) : undefined;
      const count = !existing ? await db.purchaseOrders.count() : 0;
      const po: PurchaseOrder = {
        id: poInput.id || uid('po'),
        poNo: poInput.poNo || existing?.poNo || docNumber('PO', new Date(), count + 1),
        supplierId: poInput.supplierId || existing?.supplierId || '',
        supplierName: poInput.supplierName || existing?.supplierName || '',
        warehouseId: poInput.warehouseId || existing?.warehouseId || 'wh-cml-main',
        orderDate: poInput.orderDate || existing?.orderDate || todayStr(),
        expectedDeliveryDate: poInput.expectedDeliveryDate || existing?.expectedDeliveryDate || todayStr(),
        referenceNo: poInput.referenceNo || existing?.referenceNo || '',
        items: poInput.items || existing?.items || [],
        subtotal: Number(poInput.subtotal ?? existing?.subtotal ?? 0),
        discountAmount: Number(poInput.discountAmount ?? existing?.discountAmount ?? 0),
        taxAmount: Number(poInput.taxAmount ?? existing?.taxAmount ?? 0),
        deliveryCost: Number(poInput.deliveryCost ?? existing?.deliveryCost ?? 0),
        grandTotal: Number(poInput.grandTotal ?? existing?.grandTotal ?? 0),
        amountPaid: Number(existing?.amountPaid ?? 0),
        balanceDue: Number(poInput.grandTotal ?? existing?.grandTotal ?? 0) - Number(existing?.amountPaid ?? 0),
        status: receiveNow ? 'Received' : poInput.status || existing?.status || 'Draft',
        paymentStatus: existing?.paymentStatus || 'Unpaid',
        stockReceived: existing?.stockReceived || false,
        notes: poInput.notes ?? existing?.notes ?? '',
      };

      if (receiveNow && !po.stockReceived) {
        await db.transaction('rw', [db.purchaseOrders, db.products, db.batches, db.stockMovements, db.suppliers], async () => {
          for (const item of po.items) {
            const prd = await db.products.get(item.productId);
            if (prd) {
              prd.currentStock += item.qty;
              await db.products.put(prd);
              const exp = new Date();
              exp.setMonth(exp.getMonth() + 18);
              const batch: ProductBatch = {
                id: uid('bat'),
                batchNo: `BCH-${Date.now().toString().slice(-6)}`,
                productId: prd.id,
                productName: prd.name,
                sku: prd.sku,
                warehouseId: po.warehouseId,
                poId: po.id,
                poNumber: po.poNo,
                supplierId: po.supplierId,
                mfgDate: todayStr(),
                expiryDate: prd.hasExpiry ? exp.toISOString().slice(0, 10) : undefined,
                qtyReceived: item.qty,
                qtyRemaining: item.qty,
                costPrice: item.unitPrice,
                status: 'Active',
              };
              await db.batches.put(batch);
              await db.stockMovements.put({
                id: uid('mov'),
                movementNo: `MOV-${Date.now().toString().slice(-6)}`,
                productId: prd.id,
                productName: prd.name,
                sku: prd.sku,
                warehouseId: po.warehouseId,
                batchId: batch.id,
                type: 'IN',
                quantity: item.qty,
                unitCost: item.unitPrice,
                referenceType: 'Purchase Order',
                referenceNo: po.poNo,
                createdBy: user?.name || 'System',
                createdAt: new Date().toISOString(),
              });
            }
          }
          const sup = await db.suppliers.get(po.supplierId);
          if (sup) {
            sup.currentBalance += po.balanceDue;
            await db.suppliers.put(sup);
          }
          po.stockReceived = true;
          await db.purchaseOrders.put(po);
        });
      } else {
        await db.purchaseOrders.put(po);
      }

      await addAudit(user, existing ? 'Update' : 'Create', 'Purchase Orders', po.id, receiveNow ? 'Goods received into inventory' : undefined);
      await invalidateKeys('purchaseOrders', 'products', 'batches', 'suppliers', 'stockMovements', 'dashboard');
      return po;
    });
  },

  async recordSupplierPayment(pay: Partial<SupplierPayment>, user: DemoUser | null) {
    return withLock(`spay-${pay.id || 'new'}`, async () => {
      const count = await db.supplierPayments.count();
      const amount = Number(pay.amount || 0);
      const record: SupplierPayment = {
        id: pay.id || uid('pay'),
        voucherNo: pay.voucherNo || docNumber('PAY', new Date(), count + 1),
        supplierId: pay.supplierId || '',
        supplierName: pay.supplierName || '',
        poId: pay.poId,
        poNo: pay.poNo,
        amount,
        paymentDate: pay.paymentDate || todayStr(),
        method: pay.method || 'Bank Transfer',
        bankName: pay.bankName,
        chequeNo: pay.chequeNo,
        referenceNo: pay.referenceNo || `PV-${Date.now().toString().slice(-5)}`,
        status: pay.status || 'Cleared',
        appliedToBalance: (pay.status || 'Cleared') === 'Cleared',
        notes: pay.notes,
      };
      await db.transaction('rw', [db.supplierPayments, db.purchaseOrders, db.suppliers], async () => {
        if (record.appliedToBalance) {
          const sup = await db.suppliers.get(record.supplierId);
          if (sup) {
            sup.currentBalance = Math.max(0, sup.currentBalance - amount);
            await db.suppliers.put(sup);
          }
          if (record.poId) {
            const po = await db.purchaseOrders.get(record.poId);
            if (po) {
              po.amountPaid += amount;
              po.balanceDue = Math.max(0, po.grandTotal - po.amountPaid);
              po.paymentStatus = po.balanceDue <= 0 ? 'Paid' : 'Partial';
              await db.purchaseOrders.put(po);
            }
          }
        }
        await db.supplierPayments.put(record);
      });
      await addAudit(user, 'Create', 'Supplier Payments', record.id, `${record.voucherNo} ৳${amount}`);
      await invalidateKeys('supplierPayments', 'purchaseOrders', 'suppliers', 'dashboard');
      return record;
    });
  },

  // --- SALES & PURCHASE RETURNS ---
  async approveSalesReturn(returnId: string, approve: boolean, user: DemoUser | null) {
    return withLock(`sr-app-${returnId}`, async () => {
      const sr = await db.salesReturns.get(returnId);
      if (!sr) throw new Error('Sales return not found');
      if (sr.status !== 'Pending') throw new Error('Already processed');

      if (!approve) {
        sr.status = 'Rejected';
        await db.salesReturns.put(sr);
        await addAudit(user, 'Reject', 'Sales Returns', sr.id);
        await invalidateKeys('salesReturns', 'dashboard');
        return sr;
      }

      await db.transaction('rw', [db.salesReturns, db.invoices, db.products, db.customers, db.stockMovements], async () => {
        const inv = await db.invoices.get(sr.invoiceId);
        for (const item of sr.items) {
          const prd = await db.products.get(item.productId);
          if (prd) {
            if (item.condition === 'Good') prd.currentStock += item.qty;
            else prd.quarantineStock += item.qty;
            await db.products.put(prd);
            await db.stockMovements.put({
              id: uid('mov'),
              movementNo: `MOV-${Date.now().toString().slice(-6)}`,
              productId: prd.id,
              productName: prd.name,
              sku: prd.sku,
              warehouseId: inv?.warehouseId || 'wh-cml-main',
              type: item.condition === 'Good' ? 'RETURN_RESTORE' : 'QUARANTINE',
              quantity: item.qty,
              unitCost: prd.purchasePrice,
              referenceType: 'Sales Return',
              referenceNo: sr.returnNo,
              createdBy: user?.name || 'Admin',
              createdAt: new Date().toISOString(),
            });
          }
        }
        if (inv) {
          inv.returnedAmount += sr.totalAmount;
          const adjustedTotal = Math.max(0, inv.grandTotal - inv.returnedAmount);
          if (inv.amountPaid > adjustedTotal) {
            sr.excessRefundAmount = inv.amountPaid - adjustedTotal;
            inv.amountPaid = adjustedTotal;
          }
          inv.balanceDue = Math.max(0, adjustedTotal - inv.amountPaid);
          if (inv.balanceDue === 0 && inv.amountPaid > 0) inv.status = 'Paid';
          await db.invoices.put(inv);
        }
        const cust = await db.customers.get(sr.customerId);
        if (cust) {
          cust.currentBalance = Math.max(0, cust.currentBalance - sr.totalAmount);
          await db.customers.put(cust);
        }
        sr.status = 'Approved';
        sr.creditNoteNo = docNumber('CN', new Date(), Math.floor(Math.random() * 900) + 100);
        await db.salesReturns.put(sr);
      });

      await addAudit(user, 'Approve', 'Sales Returns', sr.id, `Credit Note ${sr.creditNoteNo}`);
      await invalidateKeys('salesReturns', 'invoices', 'products', 'customers', 'stockMovements', 'dashboard');
      return sr;
    });
  },

  async approvePurchaseReturn(returnId: string, approve: boolean, user: DemoUser | null) {
    return withLock(`pret-app-${returnId}`, async () => {
      const pr = await db.purchaseReturns.get(returnId);
      if (!pr) throw new Error('Purchase return not found');
      if (pr.status !== 'Pending') throw new Error('Already processed');
      if (!approve) {
        pr.status = 'Rejected';
        await db.purchaseReturns.put(pr);
        await invalidateKeys('purchaseReturns');
        return pr;
      }
      await db.transaction('rw', [db.purchaseReturns, db.products, db.suppliers, db.purchaseOrders], async () => {
        for (const item of pr.items) {
          const prd = await db.products.get(item.productId);
          if (prd) {
            prd.currentStock = Math.max(0, prd.currentStock - item.qty);
            await db.products.put(prd);
          }
        }
        const sup = await db.suppliers.get(pr.supplierId);
        if (sup) {
          sup.currentBalance = Math.max(0, sup.currentBalance - pr.totalAmount);
          await db.suppliers.put(sup);
        }
        pr.status = 'Approved';
        pr.debitNoteNo = docNumber('DN', new Date(), Math.floor(Math.random() * 900) + 100);
        await db.purchaseReturns.put(pr);
      });
      await addAudit(user, 'Approve', 'Purchase Returns', pr.id);
      await invalidateKeys('purchaseReturns', 'products', 'suppliers', 'purchaseOrders');
      return pr;
    });
  },

  // --- STOCK ADJUSTMENT (NEVER ALLOW NEGATIVE INVENTORY) ---
  async createAndProcessAdjustment(adjInput: Partial<StockAdjustment>, autoApprove: boolean, user: DemoUser | null) {
    return withLock(`adj-${Date.now()}`, async () => {
      const prd = await db.products.get(adjInput.productId || '');
      if (!prd) throw new Error('Product not found');
      const qty = Number(adjInput.quantity || 0);
      if (qty <= 0) throw new Error('Quantity must be greater than zero');
      if (adjInput.type === 'Subtraction' && prd.currentStock < qty) {
        throw new Error(`Invalid subtraction: ${prd.name} only has ${prd.currentStock} units in stock. Negative inventory is not permitted.`);
      }
      const count = await db.stockAdjustments.count();
      const record: StockAdjustment = {
        id: uid('adj'),
        adjustmentNo: docNumber('ADJ', new Date(), count + 1),
        warehouseId: adjInput.warehouseId || 'wh-cml-main',
        productId: prd.id,
        productName: prd.name,
        batchId: adjInput.batchId,
        type: adjInput.type || 'Addition',
        reason: adjInput.reason || 'Correction',
        quantity: qty,
        costValue: qty * prd.purchasePrice,
        status: autoApprove ? 'Approved' : 'Pending',
        notes: adjInput.notes || '',
        requestedBy: user?.name || 'Inventory Manager',
        approvedBy: autoApprove ? user?.name : undefined,
        createdAt: todayStr(),
      };
      await db.stockAdjustments.put(record);
      if (autoApprove) {
        prd.currentStock = record.type === 'Addition' ? prd.currentStock + qty : prd.currentStock - qty;
        await db.products.put(prd);
        await db.stockMovements.put({
          id: uid('mov'),
          movementNo: `MOV-${Date.now().toString().slice(-6)}`,
          productId: prd.id,
          productName: prd.name,
          sku: prd.sku,
          warehouseId: record.warehouseId,
          type: record.type === 'Addition' ? 'ADJUST_ADD' : 'ADJUST_SUB',
          quantity: qty,
          unitCost: prd.purchasePrice,
          referenceType: 'Stock Adjustment',
          referenceNo: record.adjustmentNo,
          createdBy: user?.name || 'System',
          createdAt: new Date().toISOString(),
          notes: record.reason,
        });
      }
      await addAudit(user, 'Stock Movement', 'Stock Adjustments', record.id, `${record.type} ${qty} x ${prd.sku}`);
      await invalidateKeys('stockAdjustments', 'products', 'stockMovements', 'dashboard');
      return record;
    });
  },

  // --- DELIVERIES (PREVENT DUPLICATE ASSIGNMENT OF INVOICES) ---
  async createDelivery(delInput: Partial<Delivery>, user: DemoUser | null) {
    return withLock(`del-create`, async () => {
      const invoiceIds = delInput.invoiceIds || [];
      if (invoiceIds.length === 0) throw new Error('Select at least one invoice for delivery.');
      const activeDeliveries = await db.deliveries.filter((d) => d.status === 'Pending' || d.status === 'Dispatched').toArray();
      const alreadyAssigned = new Set(activeDeliveries.flatMap((d) => d.invoiceIds));
      for (const invId of invoiceIds) {
        if (alreadyAssigned.has(invId)) {
          throw new Error('One or more selected invoices are already assigned to an active delivery.');
        }
      }

      const count = await db.deliveries.count();
      const del: Delivery = {
        id: uid('del'),
        deliveryNo: docNumber('DEL', new Date(), count + 1),
        challanNo: docNumber('CHL', new Date(), count + 1),
        driverId: delInput.driverId || 'drv-001',
        driverName: delInput.driverName || 'Sohel Rana',
        vehicleNo: delInput.vehicleNo || 'DM-TA-1100',
        routeId: delInput.routeId || 'rt-01',
        routeName: delInput.routeName || 'Dhaka Main Wholesale Corridor',
        deliveryDate: delInput.deliveryDate || todayStr(),
        invoiceIds,
        stops: delInput.stops || [],
        totalCashCollected: 0,
        notes: delInput.notes || '',
        status: 'Pending',
      };
      await db.deliveries.put(del);
      for (const invId of invoiceIds) {
        const inv = await db.invoices.get(invId);
        if (inv) {
          inv.deliveryId = del.id;
          await db.invoices.put(inv);
        }
      }
      await addNotification('delivery', 'New Delivery Scheduled', `${del.deliveryNo} assigned to ${del.driverName} (${invoiceIds.length} stops).`, '/delivery/pending');
      await addAudit(user, 'Create', 'Deliveries', del.id);
      await invalidateKeys('deliveries', 'invoices', 'notifications', 'dashboard');
      return del;
    });
  },

  async updateDeliveryStatus(deliveryId: string, status: Delivery['status'], cashCollected: number, proof: string, user: DemoUser | null) {
    return withLock(`del-upd-${deliveryId}`, async () => {
      const del = await db.deliveries.get(deliveryId);
      if (!del) throw new Error('Delivery not found');
      del.status = status;
      if (status === 'Dispatched') del.dispatchTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      if (status === 'Delivered') {
        del.deliveryTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        del.totalCashCollected = cashCollected;
        del.proofOfDelivery = proof || 'Signed & Delivered';
        del.stops = del.stops.map((s) => ({ ...s, delivered: true, cashCollected: Math.round(cashCollected / Math.max(1, del.stops.length)) }));
      }
      await db.deliveries.put(del);
      await addAudit(user, 'Status Change', 'Deliveries', del.id, `Status -> ${status}`);
      await invalidateKeys('deliveries', 'dashboard');
      return del;
    });
  },

  // --- EXPENSES ---
  async saveExpense(expInput: Partial<Expense>, user: DemoUser | null) {
    return withLock(`exp-new`, async () => {
      const settings = await db.settings.get('default');
      const isAuto = Boolean(settings?.autoApproveAdminExpenses && (user?.role === 'super_admin' || user?.role === 'accounts_manager'));
      const count = await db.expenses.count();
      const record: Expense = {
        id: expInput.id || uid('exp'),
        expenseNo: expInput.expenseNo || docNumber('EXP', new Date(), count + 1),
        categoryId: expInput.categoryId || 'ecat-01',
        categoryName: expInput.categoryName || 'Fuel & Fleet Logistics',
        amount: Number(expInput.amount || 0),
        taxAmount: Number(expInput.taxAmount || 0),
        paymentMethod: expInput.paymentMethod || 'Cash',
        vendor: expInput.vendor || '',
        referenceNo: expInput.referenceNo || '',
        date: expInput.date || todayStr(),
        branchId: expInput.branchId || 'br-cml-hq',
        comments: expInput.comments || '',
        receiptName: expInput.receiptName || 'receipt_upload.jpg',
        status: isAuto ? 'Approved' : 'Pending',
        createdBy: user?.name || 'Admin',
      };
      await db.expenses.put(record);
      await addAudit(user, 'Create', 'Expenses', record.id, `৳${record.amount} (${record.status})`);
      await invalidateKeys('expenses', 'dashboard');
      return record;
    });
  },

  // --- WHATSAPP FAN CLUB & LOYALTY ---
  async sendWhatsAppMessage(conversationId: string, text: string, user: DemoUser | null, productCard?: { id: string; name: string; price: number; sku: string }) {
    return withLock(`wa-send-${conversationId}`, async () => {
      const conv = await db.whatsappConversations.get(conversationId);
      if (!conv) throw new Error('Conversation not found');
      const outMsg = {
        id: uid('wm'),
        sender: 'agent' as const,
        text,
        timestamp: new Date().toISOString(),
        status: 'read' as const,
        attachmentType: productCard ? ('product' as const) : undefined,
        productCard,
      };
      conv.messages = [...conv.messages, outMsg];
      conv.unreadCount = 0;
      conv.lastMessageAt = outMsg.timestamp;
      await db.whatsappConversations.put(conv);

      // Simulate realistic delayed customer reply in demo
      setTimeout(async () => {
        const latest = await db.whatsappConversations.get(conversationId);
        if (!latest) return;
        const replyText = text.toLowerCase().includes('point')
          ? `Thanks! Could you also share the nearest Halima showroom where I can redeem my ${latest.tier} voucher?`
          : productCard
          ? `Great price on ${productCard.name}! Please book 10 pcs for my shop.`
          : 'Thank you so much for the quick response! Appreciate Halima Group support.';
        latest.messages = [
          ...latest.messages,
          {
            id: uid('wm'),
            sender: 'customer',
            text: replyText,
            timestamp: new Date().toISOString(),
            status: 'read',
          },
        ];
        latest.lastMessageAt = new Date().toISOString();
        await db.whatsappConversations.put(latest);
        await invalidateKeys('whatsappConversations');
      }, 900);

      await addAudit(user, 'Create', 'WhatsApp Inbox', conv.id, 'Simulated reply sent');
      await invalidateKeys('whatsappConversations');
      return conv;
    });
  },

  async registerFanClubMember(input: Partial<FanClubMember>, user: DemoUser | null) {
    return withLock('fc-reg', async () => {
      const count = await db.fanClubMembers.count();
      const settings = await db.settings.get('default');
      const bonus = settings?.joiningBonusPoints || 100;
      const member: FanClubMember = {
        id: uid('fc'),
        memberCode: `HGFC-${String(count + 1).padStart(5, '0')}`,
        name: input.name || '',
        whatsapp: input.whatsapp || '',
        dob: input.dob || '1995-01-01',
        gender: input.gender || 'Male',
        divisionId: input.divisionId || 'div-dhk',
        districtId: input.districtId || 'dst-dhk',
        memberType: input.memberType || 'Consumer',
        registrationSource: input.registrationSource || 'WhatsApp Bot',
        tier: 'Member',
        totalPurchaseValue: 0,
        availablePoints: bonus,
        redeemedPoints: 0,
        referralCode: `HALIMA${10000 + count}`,
        optedIn: true,
        joinedAt: todayStr(),
      };
      await db.fanClubMembers.put(member);
      await addNotification('whatsapp', 'New Fan Club Member', `${member.name} joined via ${member.registrationSource} (+${bonus} pts).`, '/fan-club/members');
      await addAudit(user, 'Create', 'Fan Club Members', member.id);
      await invalidateKeys('fanClubMembers', 'notifications', 'dashboard');
      return member;
    });
  },

  async redeemReward(memberId: string, rewardId: string, user: DemoUser | null) {
    return withLock(`redeem-${memberId}-${rewardId}`, async () => {
      const member = await db.fanClubMembers.get(memberId);
      const reward = await db.rewards.get(rewardId);
      if (!member || !reward) throw new Error('Member or reward not found');
      if (reward.availableQty <= 0) throw new Error('This reward is currently out of stock.');
      if (member.availablePoints < reward.requiredPoints) {
        throw new Error(`Insufficient points! ${member.name} has ${member.availablePoints} pts, but ${reward.requiredPoints} pts are required.`);
      }
      const redemption: RewardRedemption = {
        id: uid('red'),
        redemptionCode: `RDM-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`,
        memberId: member.id,
        memberName: member.name,
        rewardId: reward.id,
        rewardTitle: reward.title,
        pointsUsed: reward.requiredPoints,
        couponCode: `HGC-${Math.floor(100000 + Math.random() * 899999)}`,
        redeemedAt: new Date().toISOString(),
        status: 'Issued',
      };
      await db.transaction('rw', [db.fanClubMembers, db.rewards, db.rewardRedemptions], async () => {
        member.availablePoints -= reward.requiredPoints;
        member.redeemedPoints += reward.requiredPoints;
        reward.availableQty -= 1;
        if (reward.availableQty === 0) reward.status = 'Out of Stock';
        await db.fanClubMembers.put(member);
        await db.rewards.put(reward);
        await db.rewardRedemptions.put(redemption);
      });
      await addNotification('reward', 'Reward Redeemed', `${member.name} redeemed ${reward.title} (${redemption.couponCode}).`, '/fan-club/redemptions');
      await addAudit(user, 'Create', 'Reward Redemption', redemption.id, `${reward.requiredPoints} pts`);
      await invalidateKeys('fanClubMembers', 'rewards', 'rewardRedemptions', 'notifications', 'dashboard');
      return redemption;
    });
  },

  async launchWhatsAppCampaign(campInput: Partial<WhatsAppCampaign>, user: DemoUser | null) {
    return withLock('wa-camp-launch', async () => {
      const aud = Number(campInput.audienceCount || 1200);
      const sent = aud;
      const delivered = Math.round(sent * 0.97);
      const read = Math.round(delivered * 0.81);
      const replied = Math.round(read * 0.28);
      const campaign: WhatsAppCampaign = {
        id: uid('camp'),
        name: campInput.name || 'New Simulated Broadcast',
        type: campInput.type || 'Festival Promo',
        audienceFilter: campInput.audienceFilter || 'All Opted-in Members',
        audienceCount: aud,
        templateTitle: campInput.templateTitle || 'halima_campaign_template',
        messageBody: campInput.messageBody || '',
        ctaButtonText: campInput.ctaButtonText || 'Claim Offer',
        scheduledAt: campInput.scheduledAt || todayStr(),
        status: 'Completed',
        metrics: {
          sent,
          delivered,
          read,
          replied,
          failed: sent - delivered,
          clicks: Math.round(read * 0.45),
          conversions: Math.round(replied * 0.38),
          optOuts: Math.round(sent * 0.003),
        },
      };
      await db.whatsappCampaigns.put(campaign);
      await addAudit(user, 'Create', 'WhatsApp Campaigns', campaign.id, `Simulated send to ${aud} recipients`);
      await invalidateKeys('whatsappCampaigns', 'dashboard');
      return campaign;
    });
  },

  // --- GENERIC APPROVAL ACTION ---
  async processApproval(approvalId: string, approve: boolean, reason: string, user: DemoUser | null) {
    return withLock(`apr-${approvalId}`, async () => {
      const apr = await db.approvals.get(approvalId);
      if (!apr) throw new Error('Approval request not found');
      if (apr.status !== 'Pending') throw new Error('Request already processed');

      if (apr.type === 'Distributor Approval' && apr.referenceId.startsWith('dist')) {
        await api.advanceDistributorStage(
          apr.referenceId,
          approve ? 'Active Distributor' : 'Rejected',
          user,
          reason
        );
      } else if (apr.type === 'Retailer Approval' && apr.referenceId.startsWith('ret')) {
        await api.approveRetailer(apr.referenceId, approve ? 'Active Retailer' : 'Rejected', user);
      }

      apr.status = approve ? 'Approved' : 'Rejected';
      apr.reason = reason;
      apr.reviewedBy = user?.name || 'Admin';
      apr.reviewedAt = new Date().toISOString();
      await db.approvals.put(apr);
      await addAudit(user, approve ? 'Approve' : 'Reject', 'Approval Center', apr.id, reason);
      await invalidateKeys('approvals', 'distributors', 'retailers', 'dashboard');
      return apr;
    });
  },
};
