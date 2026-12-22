'use client';

import {trackBook} from './visitor-insights';
import { turn } from './page-turn';
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';
import type { PDFDocumentProxy, PDFDocumentLoadingTask } from 'pdfjs-dist';

type View = { first:number; count:number; width:number; height:number; zoom:boolean };

function paper(canvas:HTMLCanvasElement|null,side:string) {
  const sheet=document.createElement('div');
  sheet.className='folio '+side;
  if(canvas) sheet.append(canvas);
  else sheet.setAttribute('aria-hidden','true');
  return sheet;
}

export default function SamplePages({url}:{url:string}) {
  const viewport=useRef<HTMLDivElement>(null);
  const stage=useRef<HTMLDivElement>(null);
  const last=useRef<View|null>(null);
  const start=useRef<{x:number;y:number}|null>(null);
  const [pdf,setPdf]=useState<PDFDocumentProxy|null>(null);
  const [error,setError]=useState(false);
  const [busy,setBusy]=useState(true);
  const [zoom,setZoom]=useState(false);
  const [page,setPage]=useState(1);
  const [size,setSize]=useState({w:0,h:0});
  const total=pdf?.numPages??0;
  const count=size.w>=720 && size.w>size.h && total>1 && !zoom ? 2 : 1;
  const first=page-(page-1)%count;
  const end=Math.min(total,first+count-1);

  useEffect(()=>{
    const area=viewport.current!;
    const observer=new ResizeObserver(()=>{
      setSize({w:area.clientWidth,h:area.clientHeight});
    });
    observer.observe(area);
    let disposed=false;
    let task:PDFDocumentLoadingTask|undefined;
    async function open(){
      const engine=await import('pdfjs-dist');
      if(disposed)return;
      engine.GlobalWorkerOptions.workerSrc=new URL('pdfjs-dist/build/pdf.worker.min.mjs',import.meta.url).toString();
      task=engine.getDocument({url, useWasm:false, useSystemFonts:true});
      const document=await task.promise;
      if(!disposed){
        setPdf(document);
        trackBook('sample',url.split('?')[0].split('/').pop()!);
      }
    }
    open().catch(()=>{if(!disposed)setError(true)});
    return ()=>{observer.disconnect();disposed=true;void task?.destroy()};
  },[url]);

  useEffect(()=>{
    if(!pdf || !size.w || !size.h)return;
    let disposed=false;
    const surface=stage.current!;
    const transition=new AbortController();
    const tasks: {cancel:()=>void}[]=[];
    setBusy(true);
    async function paint(doc:PDFDocumentProxy){
      const current=await doc.getPage(first);
      const natural=current.getViewport({scale:1});
      const ratio=natural.width/natural.height;
      const fit=Math.min((size.w-32)/count,(size.h-32)*ratio);
      const width=Math.round(zoom ? Math.max(fit*1.7,size.w*.85) : fit);
      const height=Math.round(width/ratio);
      const incoming=await Promise.all(Array.from({length:count},async(_,index)=>{
        const number=first+index;
        const side=index===0?'left':'right';
        if(number>total)return paper(null,side);
        const item=await doc.getPage(number);
        const original=item.getViewport({scale:1});
        const pixelRatio=Math.min(2.5,Math.max(1.5,devicePixelRatio),Math.sqrt(3200000/(width*height)));
        const view=item.getViewport({scale:Math.min(width/original.width,height/original.height)*pixelRatio});
        const canvas=document.createElement('canvas');
        canvas.width=Math.ceil(view.width);
        canvas.height=Math.ceil(view.height);
        canvas.setAttribute('aria-label','Sample page '+number);
        if(!disposed){
          const render=item.render({canvas,viewport:view});
          tasks.push(render);
          await render.promise;
          item.cleanup();
        }
        return paper(canvas,side);
      }));
      if(disposed)return;
      const previous=last.current;
      surface.style.width=width*count+'px';
      surface.style.height=height+'px';
      surface.dataset.count=String(count);
      viewport.current?.scrollTo(0,0);
      if(previous && previous.first!==first && previous.count===count && !zoom &&
        !previous.zoom && previous.width===width && previous.height===height &&
        surface.children.length===count && !matchMedia('(prefers-reduced-motion: reduce)').matches){
        await turn(surface,incoming,first>previous.first,transition.signal);
      }
      if(disposed)return;
      surface.replaceChildren(...incoming);
      last.current={first,count,width,height,zoom};
      setBusy(false);
    }
    paint(pdf).catch(()=>{if(!disposed)setError(true)});
    return ()=>{disposed=true;transition.abort();tasks.forEach(t=>t.cancel())};
  },[pdf,first,count,total,zoom,size]);

  function move(delta:number){
    const next=first+delta*count;
    if(!busy && next>=1 && next<=total)setPage(next);
  }

  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(e.target instanceof Element && e.target.closest(".book-contact"))return;
      if(e.altKey || e.metaKey || e.ctrlKey || zoom)return;
      if(e.key==='ArrowLeft' || e.key==='ArrowRight'){
        e.preventDefault();
        move(e.key==='ArrowRight'?1:-1);
      }
    }
    window.addEventListener('keydown',key,true);
    return ()=>window.removeEventListener('keydown',key,true);
  });

  if(error)return <p role="alert">The reader couldn’t open this sample. <a href={url} target="_blank" rel="noreferrer">Open the PDF</a></p>;
  return <>
    <div ref={viewport} className={'reader-viewport'+(zoom?' zoomed':'')} aria-busy={busy}
      onPointerDown={e=>{
        if(zoom || !e.isPrimary)return;
        start.current={x:e.clientX,y:e.clientY};
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerCancel={()=>{start.current=null}}
      onPointerUp={e=>{
        if(!start.current)return;
        const dx=e.clientX-start.current.x, dy=e.clientY-start.current.y;
        start.current=null;
        if(Math.abs(dx)>42 && Math.abs(dx)>Math.abs(dy)*1.3)move(dx<0?1:-1);
      }}>
      <div ref={stage} className="reader-spread"/>
      {busy && !last.current && <p role="status">Preparing pages…</p>}
    </div>
    <div className="reader-controls">
      <button type="button" aria-label="Previous page" disabled={busy || first<=1} onClick={()=>move(-1)}><ChevronLeft/></button>
      <output aria-live="polite">{total ? (first===end?first:first+'–'+end)+' / '+total : '…'}</output>
      <button type="button" aria-label="Next page" disabled={busy || end>=total} onClick={()=>move(1)}><ChevronRight/></button>
      <button type="button" disabled={busy} aria-label={zoom?'Fit pages':'Zoom in'} aria-pressed={zoom}
        onClick={()=>{setPage(first);setZoom(!zoom)}}>{zoom?<ZoomOut/>:<ZoomIn/>}</button>
    </div>
  </>;
}
