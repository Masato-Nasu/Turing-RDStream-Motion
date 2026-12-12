import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const scope='https://example.test/research/';
function setup(){
 const handlers={},stores=new Map([['unrelated',new Map()],['turing-rdstream-motion-old',new Map([['sentinel','old']])]]);
 let online=true,fail=false,requests=[];
 const caches={open:async k=>{if(!stores.has(k))stores.set(k,new Map());const m=stores.get(k);return {put:async(a,b)=>m.set(a,b),match:async a=>m.get(a)?.clone()}},keys:async()=>[...stores.keys()],delete:async k=>stores.delete(k)};
 const fetch=async r=>{requests.push(r);if(!online||fail&&requests.length===2)throw Error('offline');return new Response(r.url===scope?'shell':'asset',{headers:{'content-type':r.url===scope?'text/html':'application/octet-stream'}})};
 const self={registration:{scope},addEventListener:(n,f)=>handlers[n]=f,clients:{claim:async()=>{}}};
 vm.runInNewContext(read('sw.js'),{self,caches,fetch,URL,Request,Response,Set});
 const run=n=>{let p;handlers[n]({waitUntil:x=>p=x});return p};
 const handle=(path,mode='cors',method='GET',headers=new Headers())=>{let p;handlers.fetch({request:{url:new URL(path,scope).href,method,mode,headers},respondWith:x=>p=x});return p};
 return {run,handle,stores,requests,offline:()=>online=false,fail:()=>fail=true};
}
test('installation failure leaves the previous cache intact',async()=>{
 const h=setup();h.fail();await assert.rejects(h.run('install'));
 assert.ok([...h.stores.values()].some(m=>m.get('sentinel')==='old'));
});
test('only known public URLs are served from app-specific cache',async()=>{
 const h=setup();await h.run('install');await h.run('activate');
 assert.ok(h.stores.has('unrelated'));assert.equal(h.stores.size,2);
 for(const r of h.requests){assert.equal(r.redirect,'error');assert.equal(r.credentials,'omit');assert.equal(r.referrerPolicy,'no-referrer')}
 const known=h.requests.find(r=>r.url.includes('app.js')).url;
 assert.equal(await(await h.handle(known)).text(),'asset');
 assert.equal(h.handle(known,'cors','GET',new Headers({Authorization:'fixture'})),undefined);
 assert.equal(h.handle(known,'cors','POST'),undefined);
 for(const path of ['api/private','app.js?v=wrong','unknown','https://other.test/x']){assert.equal(h.handle(path),undefined);assert.equal(h.handle(path,'navigate'),undefined)}
 h.offline();assert.equal(await(await h.handle('index.html?offline=1','navigate')).text(),'shell');
});
test('worker import URLs are explicitly precached',async()=>{
 const h=setup();await h.run('install');const urls=new Set(h.requests.map(r=>r.url));
 const worker=read('worker.js');
 for(const [,path] of worker.matchAll(/'([^']+\.js\?v=0\.3\.10)'/g))assert.ok(urls.has(new URL(path,scope).href),path);
 for(const path of ['style.css','boot.js','pwa.js','zip.js','app.js','worker.js'])assert.ok(urls.has(new URL(path+'?v=0.3.10',scope).href));
});
