import {NextResponse} from 'next/server';
import {z} from 'zod';
import {getPublishedProductsForRequest, getServerSupabase} from '@/lib/supabase';

const slug=z.string().max(200).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const uuid=z.string().uuid();
const input=z.discriminatedUnion('type',[
  z.object({type:z.literal('event'),consent:z.literal(true),id:uuid,visitor:uuid,session:uuid,
    kind:z.enum(['page','sample','whatsapp']),slug:slug.optional(),
    source:z.enum(['Direct','Google','Facebook','Instagram','WhatsApp','YouTube','Bing','Other']),
    device:z.enum(['Phone','Tablet','Desktop'])}).strict(),
  z.object({type:z.literal('time'),consent:z.literal(true),id:uuid,visitor:uuid,seconds:z.number().int().min(0).max(86400)}).strict(),
  z.object({type:z.literal('contact'),consent:z.literal(true),slug,language:z.enum(['Tamil','English']),
    name:z.string().trim().min(1).max(80).regex(/^[^\x00-\x1f\x7f]+$/),
    email:z.string().trim().email().max(254).toLowerCase()}).strict()
]);

// Per-instance burst protection. Never store a network address in Supabase.
const bursts=new Map<string,{until:number;count:number}>();
function limited(request:Request,contact:boolean){
  const key=String(contact)+':'+(request.headers.get('x-real-ip') || 'local');
  const now=Date.now();
  let record=bursts.get(key);
  if(!record || record.until<=now){
    if(bursts.size>=4096)bursts.delete(bursts.keys().next().value!);
    record={until:now+60000,count:0};
    bursts.set(key,record);
  }
  return ++record.count>(contact?5:160);
}

function locationField(request:Request,key:string){
  if(process.env.VERCEL!=='1')return null;
  try{
    const value=decodeURIComponent(request.headers.get(key)??'').trim();
    return value && value.length<=80 && !/[\x00-\x1f]/.test(value)?value:null;
  }catch{return null}
}

function browser(agent:string){
  if(/Edg/i.test(agent))return 'Edge';
  if(/Firefox|FxiOS/i.test(agent))return 'Firefox';
  if(/SamsungBrowser/i.test(agent))return 'Samsung Internet';
  if(/Chrome|CriOS/i.test(agent))return 'Chrome';
  if(/Safari/i.test(agent))return 'Safari';
  return 'Other';
}

export async function GET(){
  const db=getServerSupabase();
  const result=await db?.from('sample_contacts').select('id',{head:true}).limit(1);
  return NextResponse.json({ready:!!result && !result.error},{headers:{'Cache-Control':'public, max-age=60'}});
}

export async function POST(request:Request){
  const origin=request.headers.get('origin');
  const url=new URL(request.url);
  const host=request.headers.get('host') || url.host;
  if(!origin || origin!==url.protocol+'//'+host)return new Response(null,{status:403});
  if(!request.headers.get('content-type')?.startsWith('application/json') ||
    Number(request.headers.get('content-length'))>2048)return new Response(null,{status:400});
  const data=input.safeParse(await request.json().catch(()=>null));
  if(!data.success)return new Response(null,{status:400});
  const item=data.data;
  if(limited(request,item.type==='contact'))return new Response(null,{status:429});
  const db=getServerSupabase();
  if(!db)return new Response(null,{status:503});
  if(item.type==='time'){
    const {error}=await db.from('store_visits').update({seconds:item.seconds,last_seen:new Date().toISOString()})
      .eq('id',item.id).eq('visitor',item.visitor).eq('kind','page').lte('seconds',item.seconds);
    return new Response(null,{status:error?503:204});
  }
  const book=item.slug ? (await getPublishedProductsForRequest()).find(b=>b.slug===item.slug || b.editions?.some(e=>e.slug===item.slug)) : null;
  if(item.slug && !book)return new Response(null,{status:400});
  if(item.type==='contact'){
    if(!book)return new Response(null,{status:400});
    const {error}=await db.from('sample_contacts').insert({
      name:item.name,email:item.email,book:book.title,language:item.language
    });
    return new Response(null,{status:error && error.code!=='23505'?503:204});
  }
  if(item.kind!=='page' && !book)return new Response(null,{status:400});
  const {error}=await db.from('store_visits').insert({
    id:item.id,visitor:item.visitor,session_id:item.session,kind:item.kind,book:book?.title??null,
    source:item.source,device:item.device,browser:browser(request.headers.get('user-agent')??''),
    country:locationField(request,'x-vercel-ip-country'),city:locationField(request,'x-vercel-ip-city')
  });
  return new Response(null,{status:error && error.code!=='23505'?503:204});
}
