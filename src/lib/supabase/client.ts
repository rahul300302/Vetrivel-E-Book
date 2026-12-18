'use client';
import { createBrowserClient } from '@supabase/ssr';
const clients=new Map<boolean,ReturnType<typeof createBrowserClient>>();
export function createClient(remember=true) {
  const existing=clients.get(remember);
  if(existing)return existing;
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if(!url||!key) throw new Error('Supabase public environment variables are missing.');
  const client=createBrowserClient(url,key,{isSingleton:false,cookieOptions:remember?{maxAge:60*60*24*30}:{maxAge:undefined}});
  clients.set(remember,client);
  return client;
}
