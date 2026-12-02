const express=require('express');
const pool=require('../db');
const router=express.Router();

// Lists used to fill the Region and Category dropdowns from the REAL database.
// (Before, the names were typed into index.html and did not match the database.)
router.get('/regions',async(req,res,next)=>{
  try{
    const [rows]=await pool.execute('SELECT region_id, region_name FROM regions ORDER BY region_id');
    res.status(200).json({count:rows.length,rows});
  }catch(error){next(error);}
});

router.get('/categories',async(req,res,next)=>{
  try{
    const [rows]=await pool.execute('SELECT category_id, category_name FROM categories ORDER BY category_id');
    res.status(200).json({count:rows.length,rows});
  }catch(error){next(error);}
});

module.exports=router;
