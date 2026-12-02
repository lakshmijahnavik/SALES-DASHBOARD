USE sales_dashboard;

-- Monthly revenue: completed orders only.
SELECT DATE_FORMAT(o.order_date,'%Y-%m') month, ROUND(SUM(oi.quantity*oi.unit_price),2) revenue
FROM orders o JOIN order_items oi ON oi.order_id=o.order_id JOIN customers c ON c.customer_id=o.customer_id JOIN products p ON p.product_id=oi.product_id
WHERE o.status='completed' AND o.order_date BETWEEN ? AND ?
GROUP BY DATE_FORMAT(o.order_date,'%Y-%m') ORDER BY month;

-- Top 5 products by revenue overall.
SELECT p.product_id,p.product_name,ROUND(SUM(oi.quantity*oi.unit_price),2) revenue
FROM order_items oi JOIN orders o ON o.order_id=oi.order_id JOIN products p ON p.product_id=oi.product_id JOIN customers c ON c.customer_id=o.customer_id
WHERE o.status='completed' AND o.order_date BETWEEN ? AND ?
GROUP BY p.product_id,p.product_name ORDER BY revenue DESC LIMIT 5;

-- Top 5 products by revenue per region.
WITH product_revenue AS (
 SELECT r.region_id,r.region_name,p.product_id,p.product_name,SUM(oi.quantity*oi.unit_price) revenue
 FROM order_items oi JOIN orders o ON o.order_id=oi.order_id JOIN products p ON p.product_id=oi.product_id JOIN customers c ON c.customer_id=o.customer_id JOIN regions r ON r.region_id=c.region_id
 WHERE o.status='completed' AND o.order_date BETWEEN ? AND ?
 GROUP BY r.region_id,r.region_name,p.product_id,p.product_name
), ranked AS (
 SELECT *,ROW_NUMBER() OVER(PARTITION BY region_id ORDER BY revenue DESC) product_rank FROM product_revenue
)
SELECT region_name,product_id,product_name,ROUND(revenue,2) revenue,product_rank FROM ranked WHERE product_rank<=5 ORDER BY region_name,product_rank;

-- Customers with no orders.
SELECT c.customer_id,c.customer_name,c.email,c.city,r.region_name,c.signup_date
FROM customers c JOIN regions r ON r.region_id=c.region_id LEFT JOIN orders o ON o.customer_id=c.customer_id
WHERE o.order_id IS NULL ORDER BY c.customer_id;

-- Month-over-month revenue growth using LAG.
WITH monthly AS (
 SELECT DATE_FORMAT(o.order_date,'%Y-%m') month,SUM(oi.quantity*oi.unit_price) revenue
 FROM orders o JOIN order_items oi ON oi.order_id=o.order_id JOIN customers c ON c.customer_id=o.customer_id JOIN products p ON p.product_id=oi.product_id
 WHERE o.status='completed' AND o.order_date BETWEEN ? AND ?
 GROUP BY DATE_FORMAT(o.order_date,'%Y-%m')
)
SELECT month,ROUND(revenue,2) revenue,ROUND(LAG(revenue) OVER(ORDER BY month),2) previous_revenue,
ROUND(CASE WHEN LAG(revenue) OVER(ORDER BY month) IS NULL OR LAG(revenue) OVER(ORDER BY month)=0 THEN NULL
ELSE ((revenue-LAG(revenue) OVER(ORDER BY month))/LAG(revenue) OVER(ORDER BY month))*100 END,2) growth_percent
FROM monthly ORDER BY month;

-- Running total of revenue by month.
WITH monthly AS (
 SELECT DATE_FORMAT(o.order_date,'%Y-%m') month,SUM(oi.quantity*oi.unit_price) revenue
 FROM orders o JOIN order_items oi ON oi.order_id=o.order_id JOIN customers c ON c.customer_id=o.customer_id JOIN products p ON p.product_id=oi.product_id
 WHERE o.status='completed' AND o.order_date BETWEEN ? AND ?
 GROUP BY DATE_FORMAT(o.order_date,'%Y-%m')
)
SELECT month,ROUND(revenue,2) revenue,ROUND(SUM(revenue) OVER(ORDER BY month ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW),2) running_total
FROM monthly ORDER BY month;

-- Rank of products within each category.
WITH product_revenue AS (
 SELECT cat.category_id,cat.category_name,p.product_id,p.product_name,SUM(oi.quantity*oi.unit_price) revenue
 FROM order_items oi JOIN orders o ON o.order_id=oi.order_id JOIN products p ON p.product_id=oi.product_id JOIN categories cat ON cat.category_id=p.category_id JOIN customers c ON c.customer_id=o.customer_id
 WHERE o.status='completed' AND o.order_date BETWEEN ? AND ?
 GROUP BY cat.category_id,cat.category_name,p.product_id,p.product_name
)
SELECT category_name,product_id,product_name,ROUND(revenue,2) revenue,
DENSE_RANK() OVER(PARTITION BY category_id ORDER BY revenue DESC) category_rank
FROM product_revenue ORDER BY category_name,category_rank,product_name;

-- Average order value per region.
SELECT r.region_id,r.region_name,COUNT(DISTINCT o.order_id) completed_orders,
ROUND(SUM(oi.quantity*oi.unit_price)/COUNT(DISTINCT o.order_id),2) average_order_value
FROM orders o JOIN customers c ON c.customer_id=o.customer_id JOIN regions r ON r.region_id=c.region_id JOIN order_items oi ON oi.order_id=o.order_id JOIN products p ON p.product_id=oi.product_id
WHERE o.status='completed' AND o.order_date BETWEEN ? AND ?
GROUP BY r.region_id,r.region_name ORDER BY average_order_value DESC;

-- Repeat customers: more than one completed order.
SELECT c.customer_id,c.customer_name,c.email,r.region_name,COUNT(DISTINCT o.order_id) order_count,ROUND(SUM(oi.quantity*oi.unit_price),2) revenue
FROM customers c JOIN regions r ON r.region_id=c.region_id JOIN orders o ON o.customer_id=c.customer_id JOIN order_items oi ON oi.order_id=o.order_id JOIN products p ON p.product_id=oi.product_id
WHERE o.status='completed' AND o.order_date BETWEEN ? AND ?
GROUP BY c.customer_id,c.customer_name,c.email,r.region_name
HAVING COUNT(DISTINCT o.order_id)>1 ORDER BY order_count DESC,revenue DESC;
