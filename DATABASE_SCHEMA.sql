-- Halima Group Enterprise CRM & Distribution Management System
-- MySQL 8.0+ Production Schema for Laravel 11 Backend Migration

CREATE DATABASE IF NOT EXISTS halima_group_crm CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE halima_group_crm;

CREATE TABLE divisions (
  id VARCHAR(32) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  lat DECIMAL(9,6),
  lng DECIMAL(9,6)
);

CREATE TABLE districts (
  id VARCHAR(32) PRIMARY KEY,
  division_id VARCHAR(32) NOT NULL,
  name VARCHAR(100) NOT NULL,
  lat DECIMAL(9,6),
  lng DECIMAL(9,6),
  FOREIGN KEY (division_id) REFERENCES divisions(id)
);

CREATE TABLE branches (
  id VARCHAR(32) PRIMARY KEY,
  code VARCHAR(30) UNIQUE NOT NULL,
  name VARCHAR(150) NOT NULL,
  division_id VARCHAR(32) NOT NULL,
  district_id VARCHAR(32) NOT NULL,
  address TEXT,
  phone VARCHAR(30),
  manager_name VARCHAR(120),
  status ENUM('Active','Inactive') DEFAULT 'Active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE warehouses (
  id VARCHAR(32) PRIMARY KEY,
  code VARCHAR(30) UNIQUE NOT NULL,
  name VARCHAR(150) NOT NULL,
  branch_id VARCHAR(32) NOT NULL,
  address TEXT,
  capacity_units INT DEFAULT 0,
  status ENUM('Active','Inactive') DEFAULT 'Active',
  FOREIGN KEY (branch_id) REFERENCES branches(id)
);

CREATE TABLE users (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL,
  designation VARCHAR(120),
  branch_id VARCHAR(32),
  phone VARCHAR(30),
  status ENUM('Active','Inactive') DEFAULT 'Active',
  last_login_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE distributors (
  id VARCHAR(36) PRIMARY KEY,
  distributor_code VARCHAR(30) UNIQUE NOT NULL,
  application_no VARCHAR(30) UNIQUE NOT NULL,
  business_name VARCHAR(200) NOT NULL,
  owner_name VARCHAR(150) NOT NULL,
  mobile VARCHAR(30) NOT NULL,
  whatsapp VARCHAR(30),
  email VARCHAR(150),
  division_id VARCHAR(32) NOT NULL,
  district_id VARCHAR(32) NOT NULL,
  territory_id VARCHAR(32),
  address TEXT,
  warehouse_address TEXT,
  requested_credit_limit DECIMAL(14,2) DEFAULT 0,
  approved_credit_limit DECIMAL(14,2) DEFAULT 0,
  security_deposit DECIMAL(14,2) DEFAULT 0,
  payment_terms_days INT DEFAULT 15,
  current_balance DECIMAL(14,2) DEFAULT 0,
  stage VARCHAR(50) NOT NULL,
  kyc_status ENUM('Pending','In Review','Verified','Rejected') DEFAULT 'Pending',
  status ENUM('Active','Pending','Suspended','Rejected') DEFAULT 'Pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE retailers (
  id VARCHAR(36) PRIMARY KEY,
  retailer_code VARCHAR(30) UNIQUE NOT NULL,
  shop_name VARCHAR(200) NOT NULL,
  owner_name VARCHAR(150) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  distributor_id VARCHAR(36) NOT NULL,
  division_id VARCHAR(32) NOT NULL,
  district_id VARCHAR(32) NOT NULL,
  address TEXT,
  credit_limit DECIMAL(14,2) DEFAULT 0,
  current_balance DECIMAL(14,2) DEFAULT 0,
  loyalty_points INT DEFAULT 0,
  stage VARCHAR(50) NOT NULL,
  status ENUM('Active','Inactive','Blocked','Pending') DEFAULT 'Pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (distributor_id) REFERENCES distributors(id)
);

CREATE TABLE customers (
  id VARCHAR(36) PRIMARY KEY,
  customer_code VARCHAR(30) UNIQUE NOT NULL,
  business_name VARCHAR(200) NOT NULL,
  contact_person VARCHAR(150),
  phone VARCHAR(30) NOT NULL,
  customer_type ENUM('Wholesale','Retail','Distributor') DEFAULT 'Wholesale',
  credit_limit DECIMAL(14,2) DEFAULT 0,
  opening_balance DECIMAL(14,2) DEFAULT 0,
  current_balance DECIMAL(14,2) DEFAULT 0,
  distributor_id VARCHAR(36) NULL,
  status ENUM('Active','Inactive','Blocked') DEFAULT 'Active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE suppliers (
  id VARCHAR(36) PRIMARY KEY,
  supplier_code VARCHAR(30) UNIQUE NOT NULL,
  company_name VARCHAR(200) NOT NULL,
  contact_person VARCHAR(150),
  phone VARCHAR(30) NOT NULL,
  category VARCHAR(100),
  payment_terms_days INT DEFAULT 30,
  current_balance DECIMAL(14,2) DEFAULT 0,
  status ENUM('Active','Inactive') DEFAULT 'Active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE product_categories (
  id VARCHAR(32) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  parent_id VARCHAR(32) NULL,
  description TEXT,
  sort_order INT DEFAULT 0,
  status ENUM('Active','Inactive') DEFAULT 'Active'
);

CREATE TABLE products (
  id VARCHAR(36) PRIMARY KEY,
  sku VARCHAR(60) UNIQUE NOT NULL,
  product_code VARCHAR(40) UNIQUE NOT NULL,
  name VARCHAR(200) NOT NULL,
  category_id VARCHAR(32) NOT NULL,
  brand VARCHAR(80),
  unit VARCHAR(30) DEFAULT 'Pcs',
  purchase_price DECIMAL(12,2) NOT NULL,
  distributor_price DECIMAL(12,2) NOT NULL,
  retailer_price DECIMAL(12,2) NOT NULL,
  selling_price DECIMAL(12,2) NOT NULL,
  current_stock INT DEFAULT 0,
  quarantine_stock INT DEFAULT 0,
  min_stock_level INT DEFAULT 50,
  tax_rate DECIMAL(5,2) DEFAULT 5.00,
  has_expiry BOOLEAN DEFAULT FALSE,
  barcode VARCHAR(64),
  status ENUM('Active','Inactive') DEFAULT 'Active',
  FOREIGN KEY (category_id) REFERENCES product_categories(id)
);

CREATE TABLE product_batches (
  id VARCHAR(36) PRIMARY KEY,
  batch_no VARCHAR(50) UNIQUE NOT NULL,
  product_id VARCHAR(36) NOT NULL,
  warehouse_id VARCHAR(32) NOT NULL,
  mfg_date DATE NOT NULL,
  expiry_date DATE NULL,
  qty_received INT NOT NULL,
  qty_remaining INT NOT NULL,
  cost_price DECIMAL(12,2) NOT NULL,
  status ENUM('Active','Depleted','Expired') DEFAULT 'Active',
  FOREIGN KEY (product_id) REFERENCES products(id),
  FOREIGN KEY (warehouse_id) REFERENCES warehouses(id)
);

CREATE TABLE sales_orders (
  id VARCHAR(36) PRIMARY KEY,
  order_no VARCHAR(40) UNIQUE NOT NULL,
  order_level ENUM('Retailer-to-Distributor','Distributor-Consolidated','Direct-Customer') NOT NULL,
  customer_id VARCHAR(36) NOT NULL,
  distributor_id VARCHAR(36) NULL,
  retailer_id VARCHAR(36) NULL,
  consolidated_into_order_id VARCHAR(36) NULL,
  order_date DATE NOT NULL,
  grand_total DECIMAL(14,2) NOT NULL,
  status VARCHAR(40) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE invoices (
  id VARCHAR(36) PRIMARY KEY,
  invoice_no VARCHAR(40) UNIQUE NOT NULL,
  sales_order_id VARCHAR(36) NULL,
  customer_id VARCHAR(36) NOT NULL,
  branch_id VARCHAR(32) NOT NULL,
  warehouse_id VARCHAR(32) NOT NULL,
  invoice_date DATE NOT NULL,
  due_date DATE NOT NULL,
  subtotal DECIMAL(14,2) NOT NULL,
  tax_amount DECIMAL(14,2) DEFAULT 0,
  grand_total DECIMAL(14,2) NOT NULL,
  returned_amount DECIMAL(14,2) DEFAULT 0,
  amount_paid DECIMAL(14,2) DEFAULT 0,
  balance_due DECIMAL(14,2) NOT NULL,
  status ENUM('Draft','Sent','Partial','Paid','Overdue','Cancelled') DEFAULT 'Draft',
  stock_deducted BOOLEAN DEFAULT FALSE,
  FOREIGN KEY (customer_id) REFERENCES customers(id)
);

CREATE TABLE customer_payments (
  id VARCHAR(36) PRIMARY KEY,
  receipt_no VARCHAR(40) UNIQUE NOT NULL,
  customer_id VARCHAR(36) NOT NULL,
  invoice_id VARCHAR(36) NULL,
  amount DECIMAL(14,2) NOT NULL,
  payment_date DATE NOT NULL,
  method ENUM('Cash','Bank Transfer','Cheque','Online','bKash','Nagad','Other') NOT NULL,
  reference_no VARCHAR(80),
  status ENUM('Cleared','Pending','Bounced') DEFAULT 'Cleared',
  applied_to_balance BOOLEAN DEFAULT FALSE,
  FOREIGN KEY (customer_id) REFERENCES customers(id)
);

CREATE TABLE fan_club_members (
  id VARCHAR(36) PRIMARY KEY,
  member_code VARCHAR(30) UNIQUE NOT NULL,
  name VARCHAR(150) NOT NULL,
  whatsapp VARCHAR(30) NOT NULL,
  tier ENUM('Member','Silver','Gold','Platinum','VIP') DEFAULT 'Member',
  available_points INT DEFAULT 0,
  redeemed_points INT DEFAULT 0,
  referral_code VARCHAR(30) UNIQUE,
  opted_in BOOLEAN DEFAULT TRUE,
  joined_at DATE NOT NULL
);

CREATE TABLE audit_logs (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  role VARCHAR(50) NOT NULL,
  action VARCHAR(40) NOT NULL,
  module VARCHAR(80) NOT NULL,
  record_id VARCHAR(60) NOT NULL,
  old_values JSON NULL,
  new_values JSON NULL,
  reason TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
