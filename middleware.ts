import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
export async function middleware(request:NextRequest){
  if(['/admin/login','/admin/forgot-password','/admin/reset-password'].includes(request.nextUrl.pathname))return NextResponse.next();
  let response=NextResponse.next({request});
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if(!url||!key)return request.nextUrl.pathname.startsWith('/api/')?NextResponse.json({error:'Authentication is not configured.'},{status:503}):NextResponse.redirect(new URL('/admin/login?error=configuration',request.url));
  const supabase=createServerClient(url,key,{cookies:{getAll:()=>request.cookies.getAll(),setAll(values:{name:string;value:string;options:CookieOptions}[]){values.forEach(({name,value})=>request.cookies.set(name,value));response=NextResponse.next({request});values.forEach(({name,value,options})=>response.cookies.set(name,value,options));}}});
  const {data:{user}}=await supabase.auth.getUser();
  let allowed=false;
  if(user){const {data}=await supabase.from('profiles').select('role').eq('id',user.id).maybeSingle();allowed=data?.role==='admin';}
  if(!allowed){if(request.nextUrl.pathname.startsWith('/api/'))return NextResponse.json({error:'Administrator access required.'},{status:401});const target=new URL('/admin/login',request.url);if(user)target.searchParams.set('error','unauthorized');else target.searchParams.set('next',request.nextUrl.pathname);return NextResponse.redirect(target);}
  return response;
}
export const config={matcher:['/admin/:path*','/api/admin/:path*']};
