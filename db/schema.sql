CREATE DATABASE IF NOT EXISTS sales_dashboard;
USE sales_dashboard;

DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS customers;
DROP TABLE IF EXISTS regions;

CREATE TABLE regions (
  region_id INT PRIMARY KEY AUTO_INCREMENT,
  region_name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE customers (
  customer_id INT PRIMARY KEY AUTO_INCREMENT,
  customer_name VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  city VARCHAR(80) NOT NULL,
  region_id INT NOT NULL,
  signup_date DATE NOT NULL,
  FOREIGN KEY (region_id) REFERENCES regions(region_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_customers_region (region_id)
);

CREATE TABLE categories (
  category_id INT PRIMARY KEY AUTO_INCREMENT,
  category_name VARCHAR(60) NOT NULL UNIQUE
);

CREATE TABLE products (
  product_id INT PRIMARY KEY AUTO_INCREMENT,
  product_name VARCHAR(120) NOT NULL,
  category_id INT NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  CHECK (unit_price > 0),
  FOREIGN KEY (category_id) REFERENCES categories(category_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_products_category (category_id)
);

CREATE TABLE orders (
  order_id INT PRIMARY KEY AUTO_INCREMENT,
  customer_id INT NOT NULL,
  order_date DATE NOT NULL,
  status ENUM('completed','cancelled','returned') NOT NULL DEFAULT 'completed',
  FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_orders_order_date (order_date),
  INDEX idx_orders_customer (customer_id),
  INDEX idx_orders_status (status)
);

CREATE TABLE order_items (
  order_item_id INT PRIMARY KEY AUTO_INCREMENT,
  order_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  CHECK (quantity > 0),
  CHECK (unit_price > 0),
  FOREIGN KEY (order_id) REFERENCES orders(order_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(product_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_items_order (order_id),
  INDEX idx_items_product (product_id)
);