const express=require('express');
const pool=require('../db');
const router=express.Router();

const REPORTS=[
 'monthly-revenue','top-products','top-products-region','customers-no-orders',
 'mom-growth','running-total','category-rank','average-order-value','repeat-customers'
];

// Is this text a REAL date written as YYYY-MM-DD? (rejects 2025-02-30 and 2025-13-01)
function isRealDate(text){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const [y,m,d]=text.split('-').map(Number);
  const dt=new Date(Date.UTC(y,m-1,d));
  return dt.getUTCFullYear()===y && dt.getUTCMonth()===m-1 && dt.getUTCDate()===d;
}

function validateFilters(req,res){
  // FIX: an empty value (e.g. ?region=) now means "not chosen" instead of causing a 400 error
  const clean=v=>(v===undefined||v===null||String(v).trim()==='')?undefined:String(v).trim();
  const from=clean(req.query.from), to=clean(req.query.to);
  const region=clean(req.query.region), category=clean(req.query.category);

  if(from && !isRealDate(from)) {res.status(400).json({error:'Invalid from date. Use a real date in YYYY-MM-DD format.'});return null;}
  if(to && !isRealDate(to)) {res.status(400).json({error:'Invalid to date. Use a real date in YYYY-MM-DD format.'});return null;}
  if(from && to && from>to) {res.status(400).json({error:'From date cannot be after to date.'});return null;}
  if(region!==undefined && (!/^\d+$/.test(region) || Number(region)<1)) {res.status(400).json({error:'Region must be a positive numeric ID.'});return null;}
  if(category!==undefined && (!/^\d+$/.test(category) || Number(category)<1)) {res.status(400).json({error:'Category must be a positive numeric ID.'});return null;}
  return {from:from||'2025-01-01',to:to||'2025-12-31',region:region?Number(region):null,category:category?Number(category):null};
}

function buildWhere(f){
  const parts=['o.order_date BETWEEN ? AND ?'];
  const params=[f.from,f.to];
  if(f.region!==null){parts.push('c.region_id=?');params.push(f.region);}
  if(f.category!==null){parts.push('p.category_id=?');params.push(f.category);}
  return {where:parts.join(' AND '),params};
}

async function queryReport(report,f){
  const {where,params}=buildWhere(f);
  switch(report){
    case 'monthly-revenue':
      return pool.execute(`SELECT DATE_FORMAT(o.order_date,'%Y-%m') month,ROUND(SUM(oi.quantity*oi.unit_price),2) revenue FROM orders o JOIN order_items oi ON oi.order_id=o.order_id JOIN customers c ON c.customer_id=o.customer_id JOIN products p ON p.product_id=oi.product_id WHERE o.status='completed' AND ${where} GROUP BY DATE_FORMAT(o.order_date,'%Y-%m') ORDER BY month`,params);
    case 'top-products':
      return pool.execute(`SELECT p.product_id,p.product_name,ROUND(SUM(oi.quantity*oi.unit_price),2) revenue FROM order_items oi JOIN orders o ON o.order_id=oi.order_id JOIN products p ON p.product_id=oi.product_id JOIN customers c ON c.customer_id=o.customer_id WHERE o.status='completed' AND ${where} GROUP BY p.product_id,p.product_name ORDER BY revenue DESC LIMIT 5`,params);
    case 'top-products-region':
      return pool.execute(`WITH pr AS (SELECT r.region_id,r.region_name,p.product_id,p.product_name,SUM(oi.quantity*oi.unit_price) revenue FROM order_items oi JOIN orders o ON o.order_id=oi.order_id JOIN products p ON p.product_id=oi.product_id JOIN customers c ON c.customer_id=o.customer_id JOIN regions r ON r.region_id=c.region_id WHERE o.status='completed' AND ${where} GROUP BY r.region_id,r.region_name,p.product_id,p.product_name), ranked AS (SELECT *,ROW_NUMBER() OVER(PARTITION BY region_id ORDER BY revenue DESC) product_rank FROM pr) SELECT region_name,product_id,product_name,ROUND(revenue,2) revenue,product_rank FROM ranked WHERE product_rank<=5 ORDER BY region_name,product_rank`,params);
    case 'customers-no-orders':
      return pool.execute(`SELECT c.customer_id,c.customer_name,c.email,c.city,r.region_name,c.signup_date FROM customers c JOIN regions r ON r.region_id=c.region_id LEFT JOIN orders o ON o.customer_id=c.customer_id WHERE o.order_id IS NULL ${f.region!==null?'AND c.region_id=?':''} ORDER BY c.customer_id`,f.region!==null?[f.region]:[]);
    case 'mom-growth':
      return pool.execute(`WITH m AS (SELECT DATE_FORMAT(o.order_date,'%Y-%m') month,SUM(oi.quantity*oi.unit_price) revenue FROM orders o JOIN order_items oi ON oi.order_id=o.order_id JOIN customers c ON c.customer_id=o.customer_id JOIN products p ON p.product_id=oi.product_id WHERE o.status='completed' AND ${where} GROUP BY DATE_FORMAT(o.order_date,'%Y-%m')) SELECT month,ROUND(revenue,2) revenue,ROUND(LAG(revenue) OVER(ORDER BY month),2) previous_revenue,ROUND(CASE WHEN LAG(revenue) OVER(ORDER BY month) IS NULL OR LAG(revenue) OVER(ORDER BY month)=0 THEN NULL ELSE ((revenue-LAG(revenue) OVER(ORDER BY month))/LAG(revenue) OVER(ORDER BY month))*100 END,2) growth_percent FROM m ORDER BY month`,params);
    case 'running-total':
      return pool.execute(`WITH m AS (SELECT DATE_FORMAT(o.order_date,'%Y-%m') month,SUM(oi.quantity*oi.unit_price) revenue FROM orders o JOIN order_items oi ON oi.order_id=o.order_id JOIN customers c ON c.customer_id=o.customer_id JOIN products p ON p.product_id=oi.product_id WHERE o.status='completed' AND ${where} GROUP BY DATE_FORMAT(o.order_date,'%Y-%m')) SELECT month,ROUND(revenue,2) revenue,ROUND(SUM(revenue) OVER(ORDER BY month ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW),2) running_total FROM m ORDER BY month`,params);
    case 'category-rank':
      return pool.execute(`WITH pr AS (SELECT cat.category_id,cat.category_name,p.product_id,p.product_name,SUM(oi.quantity*oi.unit_price) revenue FROM order_items oi JOIN orders o ON o.order_id=oi.order_id JOIN products p ON p.product_id=oi.product_id JOIN categories cat ON cat.category_id=p.category_id JOIN customers c ON c.customer_id=o.customer_id WHERE o.status='completed' AND ${where} GROUP BY cat.category_id,cat.category_name,p.product_id,p.product_name) SELECT category_name,product_id,product_name,ROUND(revenue,2) revenue,DENSE_RANK() OVER(PARTITION BY category_id ORDER BY revenue DESC) category_rank FROM pr ORDER BY category_name,category_rank,product_name`,params);
    case 'average-order-value':
      return pool.execute(`SELECT r.region_id,r.region_name,COUNT(DISTINCT o.order_id) completed_orders,ROUND(SUM(oi.quantity*oi.unit_price)/COUNT(DISTINCT o.order_id),2) average_order_value FROM orders o JOIN customers c ON c.customer_id=o.customer_id JOIN regions r ON r.region_id=c.region_id JOIN order_items oi ON oi.order_id=o.order_id JOIN products p ON p.product_id=oi.product_id WHERE o.status='completed' AND ${where} GROUP BY r.region_id,r.region_name ORDER BY average_order_value DESC`,params);
    case 'repeat-customers':
      return pool.execute(`SELECT c.customer_id,c.customer_name,c.email,r.region_name,COUNT(DISTINCT o.order_id) order_count,ROUND(SUM(oi.quantity*oi.unit_price),2) revenue FROM customers c JOIN regions r ON r.region_id=c.region_id JOIN orders o ON o.customer_id=c.customer_id JOIN order_items oi ON oi.order_id=o.order_id JOIN products p ON p.product_id=oi.product_id WHERE o.status='completed' AND ${where} GROUP BY c.customer_id,c.customer_name,c.email,r.region_name HAVING COUNT(DISTINCT o.order_id)>1 ORDER BY order_count DESC,revenue DESC`,params);
    default: throw Object.assign(new Error('Unknown report.'),{status:400});
  }
}

// Totals for the four summary cards. Calculated in SQL so the numbers are exact
// (the old front end tried to rebuild them from other reports and got them wrong).
function querySummary(f){
  const {where,params}=buildWhere(f);
  return pool.execute(`SELECT
      COALESCE(ROUND(SUM(oi.quantity*oi.unit_price),2),0) AS total_revenue,
      COUNT(DISTINCT o.order_id) AS completed_orders,
      COALESCE(ROUND(SUM(oi.quantity*oi.unit_price)/NULLIF(COUNT(DISTINCT o.order_id),0),2),0) AS average_order_value,
      COUNT(DISTINCT o.customer_id) AS customers
    FROM orders o
    JOIN order_items oi ON oi.order_id=o.order_id
    JOIN customers c ON c.customer_id=o.customer_id
    JOIN products p ON p.product_id=oi.product_id
    WHERE o.status='completed' AND ${where}`,params);
}

async function handleReport(req,res,next,report){
  const filters=validateFilters(req,res);
  if(!filters)return;
  try{
    const [rows]=await queryReport(report,filters);
    res.status(200).json({report,filters,count:rows.length,rows});
  }catch(error){next(error);}
}

// GET /api/reports/summary  (registered BEFORE the loop so it is never mistaken for a report name)
router.get('/reports/summary',async(req,res,next)=>{
  const filters=validateFilters(req,res);
  if(!filters)return;
  try{
    const [rows]=await querySummary(filters);
    res.status(200).json({report:'summary',filters,count:rows.length,rows});
  }catch(error){next(error);}
});

for(const report of REPORTS){
  router.get(`/reports/${report}`,(req,res,next)=>handleReport(req,res,next,report));
}

router.get('/reports',(req,res,next)=>{
  const report=req.query.report||'monthly-revenue';
  if(!REPORTS.includes(report)) return res.status(400).json({error:`Unknown report. Allowed reports: ${REPORTS.join(', ')}`});
  handleReport(req,res,next,report);
});

function csvEscape(value){
  let s=value===null||value===undefined?'':String(value);
  // Excel treats text starting with = + - @ as a formula; a leading ' keeps it as plain text
  if(typeof value==='string' && /^[=+\-@]/.test(s)) s="'"+s;
  return `"${s.replace(/"/g,'""')}"`;
}

router.get('/export/csv',async(req,res,next)=>{
  const filters=validateFilters(req,res);
  if(!filters)return;
  const report=req.query.report;
  if(!REPORTS.includes(report)) return res.status(400).json({error:`Unknown report. Allowed reports: ${REPORTS.join(', ')}`});
  try{
    const [rows,fields]=await queryReport(report,filters);
    // FIX: take column names from the query itself, so the header exists even with 0 rows
    const columns=fields.map(f=>f.name);
    const lines=[columns.map(csvEscape).join(','),...rows.map(row=>columns.map(c=>csvEscape(row[c])).join(','))];
    const csv='\uFEFF'+lines.join('\r\n')+'\r\n';   // \uFEFF = UTF-8 marker so Excel reads it correctly
    res.setHeader('Content-Type','text/csv; charset=utf-8');
    res.setHeader('Content-Disposition',`attachment; filename="${report}_${filters.from}_to_${filters.to}.csv"`);
    res.status(200).send(csv);
  }catch(error){next(error);}
});

module.exports=router;
