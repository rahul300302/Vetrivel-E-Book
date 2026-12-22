const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
// Run against a local storefront with a multi-page featured sample and
// a bilingual first catalogue entry. Does not submit orders.
const app=process.argv[2] || 'http://127.0.0.1:3000';
assert(['127.0.0.1','localhost'].includes(new URL(app).hostname));
require('node:fs').mkdirSync('.next-ui-review',{recursive:true});

const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const chrome = spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',[
 '--headless','--disable-gpu','--no-first-run','--remote-debugging-port='+(9234),
 '--user-data-dir=' + require('node:path').resolve('.next-ui-review/qa-profile-reader'),'about:blank'
],{windowsHide:true,stdio:'ignore'});
let ws;
async function retry(operation) {
  for(let i=0;i<70;i++) {
    try { const value=await operation(); if(value) return value; } catch {}
    await pause(150);
  }
  throw Error('Timed out waiting for ' + operation);
}
async function main() {
  const tab=await retry(async()=> (await (await fetch('http://127.0.0.1:'+(9234)+'/json/list')).json()).find(x=>x.type==='page'));
  ws=new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise(r=>ws.addEventListener('open',r,{once:true}));
  let id=0; const pending=new Map();
  const requested=[];
  ws.addEventListener('message',event=>{
    const msg=JSON.parse(event.data);
    if(msg.id){const callback=pending.get(msg.id);pending.delete(msg.id);callback?.(msg);}
    if(msg.method==='Network.requestWillBeSent') requested.push(msg.params.request.url);
  });
  const cdp=(method,params={})=>new Promise((resolve,reject)=>{
    pending.set(++id,({result,error})=>error?reject(Error(error.message)):resolve(result));
    ws.send(JSON.stringify({id,method,params}));
  });
  const evaluate=async expression=>{
    const {result,exceptionDetails}=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if(exceptionDetails) throw Error(exceptionDetails.exception?.description || exceptionDetails.text);
    return result.value;
  };

await cdp('Page.enable')
await cdp('Runtime.enable')
ws.addEventListener('message',e=>{
const m=JSON.parse(e.data)
if(m.method==='Runtime.exceptionThrown'||m.method==='Runtime.consoleAPICalled'&&m.params.type==='error') {console.error('Browser error',m.method);process.exitCode=1}
})
  const size=async(width,height)=>{await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await pause(240)}
  const click=async s=>{await evaluate('document.querySelector('+JSON.stringify(s)+').click()');await pause(80)}
  const shot=async name=>require('fs').writeFileSync('.next-ui-review/folio-'+name+'.jpg',Buffer.from((await cdp('Page.captureScreenshot',{format:'jpeg',quality:90})).data,'base64'))
  const go=async path=>{
    await cdp('Page.navigate',{url:app+path})
    await retry(()=>evaluate("document.readyState==='complete'"))
    await pause(1000)
  }
  const ready=async()=>{for(let i=0;i<150;i++){
    if(await evaluate("!!document.querySelector('.reader-viewport[aria-busy=false] .folio canvas')"))return
    await pause(120)
  } throw Error(await evaluate('document.querySelector(".reading-room")?.innerText'))}
  const key=async (key,code)=>{await cdp('Input.dispatchKeyEvent',{type:'keyDown',key,windowsVirtualKeyCode:code});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key,windowsVirtualKeyCode:code});await pause(120)}
  const page=()=>evaluate("document.querySelector('output').innerText")
  await cdp('Network.enable')
  await size(1440,900)
  await go('/')
  assert(!requested.some(url=>url.includes('pdf.worker')))
  await click('.preview-button')
  await ready()
  console.log('hero sample',await page())
  await key('ArrowRight',39)
  await retry(()=>evaluate("!!document.querySelector('.turning-paper')"))
  await pause(90)
  await shot('mid-turn')
  await ready()
  assert.match(await page(),/^3/)
  await key('ArrowLeft',37)
  await ready()
  assert.match(await page(),/^1/)
  for(const [width,height] of [[320,568],[360,800],[375,812],[390,844],[412,915],[768,1024],[1024,768],[1280,800],[1366,768],[1440,900],[1920,1080],[844,390]]){
    await size(width,height)
    await ready()
    const fits=await evaluate(`[...document.querySelectorAll('.reader-spread,.reader-controls,.reading-room header')].every(el=>{const b=el.getBoundingClientRect();return b.x>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1&&b.y>=0})`)
    assert(fits,'Reader overflow at '+width)
    if(width===768)await shot('tablet-reader')
  }
  await size(390,844)
  await ready()
  await cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1})
  for(const [a,b,num] of [[320,80,2],[80,320,1]]){
    await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:a,y:390}]})
    await cdp('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:b,y:390}]})
    await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await pause(250)
    await ready()
    console.log('swipe',await page())
    assert.equal(parseInt(await page()),num)
  }
  await click('[aria-label="Zoom in"]')
  await ready()
  assert(await evaluate("document.querySelector('.reader-viewport').scrollWidth>innerWidth"))
  await click('[aria-label="Fit pages"]')
  await ready()
  await key('Escape',27)
  assert(await evaluate("!document.querySelector('.reading-room')"))
  await go('/products')
  await size(390,844)
  await click('.shelf-preview')
  await ready()
  await click('[aria-label="Close reader"]')
  await click('.book-actions .button-whatsapp')
  await click('dialog[open] .languages label:last-child input')
  await click('dialog[open] .preview-button')
  await ready()
  assert.match(await evaluate("document.querySelector('.reading-room small').innerText"),/english/i)
  await shot('english')
  await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
  await click('[aria-label="Next page"]')
  await pause(130)
  assert(await evaluate("!document.querySelector('.turning-paper')"))
  await ready()
  await key('Escape',27)
  assert(await evaluate("!!document.querySelector('.book-dialog[open] .languages label:last-child input:checked')"))
  await key('Escape',27)
  console.log('All reader checks passed')
  return
}
main().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>{ws?.close();chrome.kill()});
