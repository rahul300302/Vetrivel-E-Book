'use client';

import {createContext,useContext,useEffect,useRef,useState, type ReactNode} from 'react';
import {usePathname} from 'next/navigation';

const Ready=createContext(false);
const choice='store.analytics.v1', identity='store.browser', visit='store.visit';
function preference(){
  try{return localStorage.getItem(choice)}catch{return 'off'}
}
function source(){
  const from=new URLSearchParams(location.search).get('utm_source') ||
    (document.referrer ? new URL(document.referrer).hostname : '');
  if(!from || from===location.hostname)return 'Direct';
  return ['Google','Facebook','Instagram','YouTube','WhatsApp','Bing']
    .find(name=>from.toLowerCase().split('.').includes(name.toLowerCase())) || 'Other';
}
function post(data:object){
  return fetch('/api/visitors',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({...data,consent:true}),keepalive:true,referrerPolicy:'origin'});
}
function record(kind:'page'|'sample'|'whatsapp',slug?:string){
  try{
    if(preference()!=='on')return;
    const visitor=localStorage.getItem(identity)||crypto.randomUUID();
    localStorage.setItem(identity,visitor);
    let state=JSON.parse(localStorage.getItem(visit)||'null');
    if(!state || Date.now()-state.last>=1800000)state={session:crypto.randomUUID(),source:source()};
    state.last=Date.now();
    localStorage.setItem(visit,JSON.stringify(state));
    const agent=navigator.userAgent;
    const device=/iPad|Tablet|Android(?!.*Mobile)/i.test(agent) || (navigator.maxTouchPoints>1 && /Macintosh/.test(agent))
      ?'Tablet':/Mobile|iPhone/i.test(agent)?'Phone':'Desktop';
    const id=crypto.randomUUID();
    void post({type:'event',kind,id,visitor,session:state.session,source:state.source,device,slug}).catch(()=>{});
    return {id,visitor,session:state.session};
  }catch{/* Optional analytics must never interrupt reading or ordering. */}
}
export function trackBook(kind:'sample'|'whatsapp',slug:string){
  record(kind,slug);
}

export default function Insights({children}:{children:ReactNode}){
  const path=usePathname();
  const storefront=/^\/(products(\/[a-z0-9-]+)?|categories(\/[a-z0-9-]+)?|offers|wishlist|privacy|terms)?$/.test(path);
  const [ready,setReady]=useState(false);
  const [mode,setMode]=useState<string|null>(null);
  const [editing,edit]=useState(false);
  useEffect(()=>{
    if(!storefront)return;
    const sync=()=>setMode(preference());
    sync();
    window.addEventListener('storage',sync);
    const controller=new AbortController();
    fetch('/api/visitors',{signal:controller.signal,referrerPolicy:'no-referrer'})
      .then(r=>r.json()).then(data=>setReady(data.ready===true)).catch(()=>{});
    return ()=>{controller.abort();window.removeEventListener('storage',sync)};
  },[storefront]);
  useEffect(()=>{
    if(!ready || !storefront || mode!=='on')return;
    let page:ReturnType<typeof record>,start:number|undefined,total=0;
    function update(stop=false){
      const now=performance.now();
      if(start!==undefined && page && preference()==='on'){
        total+=now-start;
        try{
          const state=JSON.parse(localStorage.getItem(visit)||'null');
          if(state?.session===page.session)localStorage.setItem(visit,JSON.stringify({...state,last:Date.now()}));
          void post({type:'time',id:page.id,visitor:page.visitor,seconds:Math.min(86400,Math.round(total/1000))}).catch(()=>{});
        }catch{}
      }
      start=stop || document.hidden?undefined:now;
      if(start!==undefined && !page)page=record('page',path.match(/^\/products\/(.+)$/)?.[1]);
    }
    const tick=()=>update();
    const timer=setTimeout(tick,0),pulse=setInterval(tick,60000);
    document.addEventListener('visibilitychange',tick);
    return ()=>{
      clearTimeout(timer);clearInterval(pulse);
      document.removeEventListener('visibilitychange',tick);
      update(true);
    };
  },[path,ready,mode,storefront]);
  function choose(value:string){
    try{
      localStorage.setItem(choice,value);
      if(value==='off'){localStorage.removeItem(identity);localStorage.removeItem(visit)}
      setMode(value);
    }catch{setMode('off')}
    edit(false);
  }
  return <Ready.Provider value={ready && storefront}>{children}
    {ready && storefront && <aside className="visit-choice" aria-label="Analytics preferences">
      {mode && !editing?<button onClick={()=>edit(true)}>Analytics {mode} · Change preference</button>:<>
        <p>Allow optional analytics? We use a browser ID, approximate location and reading activity to improve the store. <a href="/privacy">Privacy policy</a></p>
        <button onClick={()=>choose('on')}>Allow analytics</button>
        <button onClick={()=>choose('off')}>No thanks</button>
      </>}
    </aside>}
  </Ready.Provider>;
}

export function Enquiry({url,language,title}:{url:string;language:string;title:string}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [status,set]=useState('');
  if(!useContext(Ready))return null;
  return <>
    <button type="button" className="ask-book" onClick={()=>dialog.current?.showModal()}>Enquire</button>
    <dialog className="book-contact" ref={dialog} aria-label="Request an email reply"
      onKeyDown={e=>e.stopPropagation()} onClose={e=>e.stopPropagation()}>
      <form onSubmit={async e=>{
        e.preventDefault();e.stopPropagation();
        const form=e.currentTarget,fields=new FormData(form);
        set('Sending…');
        try{
          const response=await post({type:'contact',slug:url.split('?')[0].split('/').pop(),language,
            name:fields.get('name'),email:fields.get('email')});
          if(!response.ok)throw Error();
          form.reset();set('Request received. Our team can now reply by email.');
        }catch{set('Unable to send. Please try again later.')}
      }}>
        <strong>Request an email reply</strong>
        <p>{title} · {language}</p>
        <label>Name<input name="name" autoComplete="name" required maxLength={80} pattern=".*\S.*"/></label>
        <label>Email<input name="email" autoComplete="email" type="email" required maxLength={254}/></label>
        <label><input type="checkbox" required/> I agree to share my name, email and this book with Vetrivel-EBook for a reply about this title.</label>
        <p role="status">{status}</p>
        <button disabled={status==='Sending…'}>Request reply</button>
        <button type="button" onClick={()=>dialog.current?.close()}>Back to sample</button>
      </form>
    </dialog>
  </>;
}
