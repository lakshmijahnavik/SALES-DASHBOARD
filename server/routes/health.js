const express=require('express');
const pool=require('../db');
const router=express.Router();

router.get('/health',async(req,res)=>{
  try {
    const [rows]=await pool.query('SELECT 1 AS database_ok');
    res.status(200).json({status:'ok',database:rows[0].database_ok===1?'connected':'unknown'});
  } catch(error) {
    console.error('Health check failed:',error.message);
    res.status(503).json({status:'error',database:'unavailable'});
  }
});

module.exports=router;
