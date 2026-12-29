const express = require('express');
const { hashPassword, verifyPassword, createSession, endSession, requireAuth } = require('../middleware/auth');
const emailValid = email => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const clean = value => typeof value === 'string' ? value.trim() : '';
const productId = value => /^\d+$/.test(String(value)) && Number.isInteger(Number(value)) && Number(value) > 0 && Number(value) <= 2147483647;
function fail(res, status, error) { return res.status(status).json({error}); }

module.exports = function apiRoutes(db) {
  const router = express.Router();
  const auth = requireAuth(db);
  router.get('/products', async (req,res) => {
    const {rows} = await db.query('SELECT * FROM products ORDER BY id');
    res.json(rows);
  });
  router.get('/products/:id', async (req,res) => {
    if (!productId(req.params.id)) return fail(res,400,'Invalid product ID.');
    const {rows} = await db.query('SELECT * FROM products WHERE id=$1',[Number(req.params.id)]);
    if (!rows.length) return fail(res,404,'Product not found.');
    res.json(rows[0]);
  });
  router.post('/auth/register', async (req,res) => {
    const name=clean(req.body?.name), email=clean(req.body?.email).toLowerCase(), password=req.body?.password;
    if (name.length<2 || name.length>100 || email.length>254 || !emailValid(email) ||
      typeof password !== 'string' || password.length<8 || password.length>128)
      return fail(res,400,'Enter a valid name, email and password (8–128 characters).');
    const hash = await hashPassword(password);
    let user;
    try {
      const result = await db.query('INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) RETURNING id,name,email',[name,email,hash]);
      user = result.rows[0];
    } catch(err) {
      if (err.code==='23505') return fail(res,409,'An account with this email already exists.');
      throw err;
    }
    await createSession(db,req,res,user.id);
    res.status(201).json({message:'Account created.',user});
  });
  router.post('/auth/login', async (req,res) => {
    const email=clean(req.body?.email).toLowerCase(), password=req.body?.password;
    if (!emailValid(email) || email.length>254 || typeof password!=='string' || !password.length || password.length>128)
      return fail(res,400,'Enter a valid email and password.');
    const {rows} = await db.query('SELECT id,name,email,password_hash FROM users WHERE email=$1',[email]);
    const record=rows[0];
    if (!record || !(await verifyPassword(password,record.password_hash))) return fail(res,401,'Incorrect email or password.');
    const {password_hash,...user}=record;
    await createSession(db,req,res,user.id);
    res.json({message:'Logged in.',user});
  });
  router.get('/auth/me',auth,(req,res)=>res.json({user:req.user}));
  router.post('/auth/logout',async(req,res)=>{
    await endSession(db,req,res);res.json({message:'Logged out.'});
  });
  router.post('/orders',auth,async(req,res)=>{
    const {items,customer}=req.body || {};
    const name=clean(customer?.name), email=clean(customer?.email), phone=clean(customer?.phone), address=clean(customer?.address);
    if (!name || name.length>100 || !emailValid(email) || email.length>254 || !/^03\d{2}-?\d{7}$/.test(phone) || !address || address.length>500)
      return fail(res,400,'Valid customer name, email, phone and delivery address are required.');
    if (!Array.isArray(items) || !items.length || items.length>100)
      return fail(res,400,'The cart must contain at least one item.');
    const quantities=new Map();
    for (const item of items) {
      if (!item || !Number.isInteger(item.productId) || !productId(item.productId) || !Number.isInteger(item.quantity) ||
        item.quantity<1 || item.quantity>99) return fail(res,400,'Invalid product or quantity (1–99).');
      const qty=(quantities.get(item.productId)||0)+item.quantity;
      if(qty>99) return fail(res,400,'Maximum 99 units per product.');
      quantities.set(item.productId,qty);
    }
    const order = await db.transaction(async tx=>{
      const ids=[...quantities.keys()];
      const slots=ids.map((_,i)=>'$'+(i+1)).join(',');
      const {rows:products}=await tx.query('SELECT id,name,price FROM products WHERE id IN ('+slots+')',ids);
      if(products.length!==ids.length) return null;
      const total=products.reduce((sum,p)=>sum+p.price*quantities.get(p.id),0);
      const {rows}=await tx.query('INSERT INTO orders(user_id,customer_name,customer_email,phone,address,total) VALUES($1,$2,$3,$4,$5,$6) RETURNING id,user_id,total,created_at',
        [req.user.id,name,email,phone,address,total]);
      const order=rows[0];
      for(const p of products) await tx.query('INSERT INTO order_items(order_id,product_id,product_name,quantity,unit_price) VALUES($1,$2,$3,$4,$5)',
        [order.id,p.id,p.name,quantities.get(p.id),p.price]);
      return order;
    });
    if(!order)return fail(res,404,'One or more products no longer exist.');
    res.status(201).json({message:'Order placed successfully.',order});
  });
  // Read back the signed-in user's own orders only.
  router.get('/orders',auth,async(req,res)=>{
    const {rows}=await db.query('SELECT id,total,created_at FROM orders WHERE user_id=$1 ORDER BY id DESC',[req.user.id]);
    res.json(rows);
  });
  router.use((req,res)=>fail(res,404,'API route not found.'));
  return router;
};
