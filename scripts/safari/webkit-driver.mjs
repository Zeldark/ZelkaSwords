#!/usr/bin/env node
// safaridriver de repuesto para cuando GitHub no tiene Macs: el mínimo de WebDriver que usa tele.mjs, sobre el
// WebKit de Playwright (el motor de Safari, pero en Linux y sin gráfica: los fps no valen). Ver safari.yml, «webkit».
import http from 'node:http';
import { webkit } from 'playwright';
const b = await webkit.launch();
const p = await b.newPage({ viewport:{width:900,height:533} });
http.createServer(async (q,res)=>{ let t='';for await(const c of q)t+=c; const d=t?JSON.parse(t):{}; const u=q.url.replace(/^\/session\/x/,''); let v=null,st=200;
 try{ if(q.url==='/session') v={sessionId:'x',capabilities:{browserName:'webkit',browserVersion:b.version(),platformName:'linux'}};
 else if(q.method==='DELETE') v=null; else if(u==='/url') await p.goto(d.url);
 else if(u==='/execute/sync') v=await p.evaluate(([s,a])=>new Function(s).apply(null,a),[d.script,d.args]);
 else if(u==='/execute/async') v=await p.evaluate(([s,a])=>new Promise(r=>new Function(s).apply(null,[...a,r])),[d.script,d.args]);
 else if(u==='/element') v={'element-6066-11e4-a52e-4f735466cecf':encodeURIComponent(d.value)};
 else if(u.endsWith('/click')) await p.click(decodeURIComponent(u.split('/')[2]),{force:true});
 else if(u==='/actions') await p.keyboard.press(d.actions[0].actions[0].value==='\uE00C'?'Escape':d.actions[0].actions[0].value);
 else if(u==='/screenshot') v=(await p.screenshot({timeout:120000})).toString('base64');
 }catch(e){st=500;v={error:'x',message:String(e)}} res.statusCode=st;res.end(JSON.stringify({value:v===undefined?null:v}));}).listen(+process.argv[process.argv.indexOf('-p')+1]);
