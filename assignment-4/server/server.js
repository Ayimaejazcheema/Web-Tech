const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const path = require('node:path');
const { openDatabase } = require('./db');
const apiRoutes = require('./routes/api');

async function main() {
  const db = await openDatabase();
  const app = express();
  const root = path.join(__dirname,'..');
  app.disable('x-powered-by');
  // Custom request logger: route, response status and duration, no passwords/tokens.
  app.use((req,res,next)=>{
    const start=Date.now();
    const requestPath=req.originalUrl.split('?')[0];
    res.on('finish',()=>console.log(req.method,requestPath,res.statusCode,Date.now()-start+'ms'));
    next();
  });
  app.use((req,res,next)=>{
    res.set('X-Content-Type-Options','nosniff');
    if(req.path.startsWith('/api/')) res.set('Cache-Control','no-store');
    if(req.method==='POST' && req.path.startsWith('/api/')) {
      const origin=req.get('origin');
      // Protect cookie-authenticated writes from cross-origin browser requests.
      if(req.get('sec-fetch-site')==='cross-site' || (origin && origin!==req.protocol+'://'+req.get('host')))
        return res.status(403).json({error:'Cross-origin request blocked.'});
    }
    next();
  });
  app.use(express.json({limit:'32kb'}));
  app.use('/api',apiRoutes(db));
  app.set('view engine','ejs');
  app.engine('html',require('ejs').renderFile);
  app.set('views',path.join(root,'views'));
  app.use(expressLayouts);
  app.set('layout','layout');
  app.use(express.static(path.join(root,'public')));
  app.use('/vendor/bootstrap',express.static(path.join(__dirname,'node_modules/bootstrap/dist/css')));
  app.use('/vendor/icons',express.static(path.join(__dirname,'node_modules/bootstrap-icons/font')));
  app.get('/',(req,res)=>res.render('index',{title:'Crimson Cup Cafe'}));
  app.get('/products/:id',async(req,res)=>{
    const id=Number(req.params.id);
    if(!Number.isInteger(id)||id<1||id>2147483647) return res.status(404).render('not-found',{title:'Product Not Found'});
    const {rows}=await db.query('SELECT id FROM products WHERE id=$1',[id]);
    if(!rows.length)return res.status(404).render('not-found',{title:'Product Not Found'});
    res.render('product',{title:'Coffee Details | Crimson Cup',productId:id});
  });
  app.get(['/cart.html','/cart'],(req,res)=>res.render('cart.html',{title:'Cart | Crimson Cup'}));
  app.get('/login',(req,res)=>res.render('auth',{title:'Login | Crimson Cup',register:false}));
  app.get('/register',(req,res)=>res.render('auth',{title:'Register | Crimson Cup',register:true}));
  app.use((req,res)=>res.status(404).render('not-found',{title:'Page Not Found'}));
  app.use((err,req,res,next)=>{
    console.error(err.message);
    if(res.headersSent) return next(err);
    const status=err.status===400?400:err.status===413?413:500;
    res.status(status).json({error:status===400?'Invalid JSON request.':status===413?'Request too large.':'Server error. Please try again.'});
  });
  const port=Number(process.env.PORT)||3003;
  const server=app.listen(port,()=>console.log('Crimson Cup running at http://localhost:'+port+' | '+db.mode));
  const stop=()=>server.close(async()=>{await db.close();process.exit(0);});
  process.on('SIGTERM',stop);
  process.on('SIGINT',stop);
}
main().catch(err=>{console.error('Startup failed:',err.message);process.exit(1);});
