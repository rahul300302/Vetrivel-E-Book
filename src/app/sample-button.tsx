'use client';

import {Enquiry} from './visitor-insights';
import { BookOpen, ExternalLink, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import dynamic from 'next/dynamic';

const SamplePages = dynamic(()=>import('./sample-pages'), {
  ssr:false, loading:()=> <p role="status">Opening reader…</p>
});

export default function SampleButton({title, language, url, compact=false, icon=false, onOpenChange}:{
  title:string; language:string; url:string; compact?:boolean; icon?:boolean; onOpenChange?:(open:boolean)=>void
}) {
  const [open,setOpen]=useState(false);
  const trigger=useRef<HTMLAnchorElement>(null);
  return <>
    <a ref={trigger} className={icon?"shelf-preview":"button preview-button"} aria-label={icon?"Read sample of "+title:undefined} title={icon?"Read sample":undefined} href={url} target="_blank" rel="noreferrer"
      aria-haspopup="dialog" onClick={event=>{
        if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !window.HTMLDialogElement) return;
        event.preventDefault();
        onOpenChange?.(true);
        setOpen(true);
      }}><BookOpen size={18}/>{icon?null:compact?'Read sample':'Preview sample pages'}</a>
    {open && createPortal(<dialog className="reading-room" aria-label={'Sample of '+title}
      ref={el=>{if(el && !el.open)el.showModal()}}
      onClose={event=>{event.stopPropagation();setOpen(false);onOpenChange?.(false);trigger.current?.focus({preventScroll:true})}}
      onClick={event=>event.stopPropagation()} onPointerDown={event=>event.stopPropagation()}
      onPointerUp={event=>event.stopPropagation()} onKeyDown={event=>{
        event.stopPropagation();
        if(event.key==='Escape'){
          event.preventDefault();
          event.currentTarget.close();
        }
      }}>
      <header>
        <div><small>{language} · Sample</small><h2>{title}</h2></div>
        <Enquiry title={title} language={language} url={url}/>
        <a href={url} target="_blank" rel="noreferrer" aria-label="Open sample PDF in a new tab">PDF <ExternalLink size={15}/></a>
        <button type="button" aria-label="Close reader" onClick={e=>e.currentTarget.closest('dialog')?.close()}><X/></button>
      </header>
      <SamplePages url={url}/>
    </dialog>,document.body)}
  </>;
}
