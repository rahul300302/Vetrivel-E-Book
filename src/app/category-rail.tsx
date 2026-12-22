'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

export default function CategoryRail({children}:{children:ReactNode}) {
  const rail=useRef<HTMLDivElement>(null);
  const [progress,setProgress]=useState({start:0,end:1});

  useEffect(()=>{
    const grid=rail.current?.querySelector<HTMLElement>('.category-grid');
    if(!grid)return;
    const update=()=>{
      const {scrollWidth,scrollLeft,clientWidth}=grid;
      if(!scrollWidth)return;
      // Scroll positions may be fractional while the measured widths are rounded.
      setProgress({
        start:scrollLeft<=2 ? 0 : scrollLeft/scrollWidth,
        end:scrollWidth-clientWidth-scrollLeft<=2 ? 1 : (scrollLeft+clientWidth)/scrollWidth
      });
    };
    const observer=new ResizeObserver(update);
    observer.observe(grid);
    grid.addEventListener('scroll',update,{passive:true});
    update();
    return ()=>{observer.disconnect();grid.removeEventListener('scroll',update)};
  },[children]);

  function scroll(direction:number){
    const grid=rail.current?.querySelector<HTMLElement>('.category-grid');
    if(!grid)return;
    const gap=parseFloat(getComputedStyle(grid).columnGap)||0;
    grid.scrollBy({left:direction*(grid.clientWidth+gap),
      behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }

  return <div ref={rail}>
    <div id="category-items">{children}</div>
    {progress.end-progress.start<.999 && <div className="category-controls">
      <button type="button" aria-label="Previous categories" aria-controls="category-items" disabled={progress.start<.001} onClick={()=>scroll(-1)}><ChevronLeft size={20}/></button>
      <span aria-hidden="true"><i style={{left:progress.start*100+'%',width:(progress.end-progress.start)*100+'%'}}/></span>
      <button type="button" aria-label="Next categories" aria-controls="category-items" disabled={progress.end>.999} onClick={()=>scroll(1)}><ChevronRight size={20}/></button>
    </div>}
  </div>;
}
