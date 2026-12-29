const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { mkdtemp, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { PGlite } = require('@electric-sql/pglite');
const PORT=Number(process.env.TEST_PORT)||3005;
const BASE='http://127.0.0.1:'+PORT;
let server, folder;
let cookie='';
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));

async function request(method,url,status,data,session=''){
  const res=await fetch(BASE+url,{method,headers:{...(data!==undefined?{'Content-Type':'application/json'}:{}),...(session?{Cookie:session}:{})},...(data!==undefined?{body:JSON.stringify(data)}:{})});
  const body=await res.json();
  assert.equal(res.status,status,JSON.stringify(body));
  console.log('PASS',method,url,res.status);
  return {body,cookie:res.headers.get('set-cookie')?.split(';')[0]};
}
async function start(){
  const env={...process.env,PORT:String(PORT),PGDATA:folder,NODE_ENV:'test'};
  delete env.DATABASE_URL;
  server=spawn(process.execPath,['server.js'],{cwd:__dirname,env,stdio:['ignore','ignore','inherit']});
  for(let i=0;i<120;i++){
    try{if((await fetch(BASE+'/api/products')).ok)return;}catch{}
    if(server.exitCode!==null)throw new Error('Test server stopped');
    await pause(250);
  }
  throw new Error('Test server could not start');
}
async function stop(){
  if(!server||server.exitCode!==null)return;
  await new Promise(resolve=>{server.once('exit',resolve);server.kill('SIGTERM');});
}
async function run(){
  folder=await mkdtemp(path.join(tmpdir(),'crimson-test-'));
  await start();
  const products=(await request('GET','/api/products',200)).body;
  assert.equal(products.length,8);
  assert.equal((await request('GET','/api/products/1',200)).body.name,'Espresso');
  await request('GET','/api/products/9999',404);
  await request('GET','/api/products/nope',400);
  const payload={items:[{productId:1,quantity:2}],customer:{name:'Test Student',email:'test@example.com',phone:'03001234567',address:'Test delivery address'},total:1};
  await request('POST','/api/orders',401,payload);
  await request('POST','/api/auth/register',400,{name:'Test Student',email:'bad',password:'short'});
  const credentials={name:'Test Student',email:'test@example.com',password:'Assignment4Test!'};
  const registration=await request('POST','/api/auth/register',201,credentials);
  assert.ok(registration.cookie);
  assert.ok(!('password_hash' in registration.body.user));
  await request('POST','/api/auth/register',409,credentials);
  await request('POST','/api/auth/login',401,{email:credentials.email,password:'incorrect'});
  const login=await request('POST','/api/auth/login',200,credentials,registration.cookie);
  cookie=login.cookie;
  await request('GET','/api/auth/me',200,undefined,cookie);
  await request('GET','/api/auth/me',401,undefined,registration.cookie);
  await request('POST','/api/orders',400,{...payload,items:[]},cookie);
  await request('POST','/api/orders',404,{...payload,items:[{productId:9999,quantity:1}]},cookie);
  const order=(await request('POST','/api/orders',201,payload,cookie)).body.order;
  assert.equal(order.total,700);assert.equal(String(order.user_id),String(login.body.user.id));
  const list=(await request('GET','/api/orders',200,undefined,cookie)).body;
  assert.equal(list.length,1);
  const second=await request('POST','/api/auth/register',201,{name:'Other Student',email:'other@example.com',password:'OtherPassword!'});
  assert.equal((await request('GET','/api/orders',200,undefined,second.cookie)).body.length,0);
  await stop();
  // Open the actual database from disk to prove persistence and password hashing.
  const database=new PGlite(folder);await database.waitReady;
  const {rows}=await database.query('SELECT password_hash FROM users WHERE email=$1',[credentials.email]);
  assert.notEqual(rows[0].password_hash,credentials.password);
  assert.match(rows[0].password_hash,/^[0-9a-f]{32}:[0-9a-f]{128}$/);
  assert.equal((await database.query('SELECT quantity,unit_price FROM order_items')).rows[0].quantity,2);
  await database.close();
  console.log('PASS PostgreSQL password hash and order item persisted on disk');
  await start();
  assert.equal((await request('GET','/api/orders',200,undefined,cookie)).body.length,1);
  await request('POST','/api/auth/logout',200,{},cookie);
  await request('GET','/api/auth/me',401,undefined,cookie);
  console.log('All API and persistence checks passed.');
}
run().catch(err=>{console.error(err);process.exitCode=1;}).finally(async()=>{await stop();if(folder)await rm(folder,{recursive:true,force:true});});
