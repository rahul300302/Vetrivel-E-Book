import { NextResponse } from 'next/server';
import { getServerSupabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET(request:Request,{params}:{params:Promise<{slug:string}>}) {
  const { slug } = await params;
  const language = new URL(request.url).searchParams.get('language');
  if (language !== null && language !== 'Tamil' && language !== 'English') {
    return NextResponse.json({error:'Invalid sample language.'},{status:400});
  }
  const db = getServerSupabase();
  if (!db) return NextResponse.json({error:'Preview is unavailable.'},{status:503});

  const query = db.from('products');
  const {data:product} = await (language
    ? query.select('language,sample_path,alternate_sample_path')
    : query.select('language,sample_path'))
    .eq('slug',slug).eq('status','published').maybeSingle();
  const path = language && product && language !== product.language
    ? ('alternate_sample_path' in product ? product.alternate_sample_path : null)
    : product?.sample_path;
  if (typeof path !== 'string' || !path) {
    return NextResponse.json({error:'No sample is available for this title.'},{status:404});
  }
  const {data,error} = await db.storage.from('samples').createSignedUrl(path,120);
  if (error || !data?.signedUrl) {
    return NextResponse.json({error:'Could not prepare the sample preview.'},{status:503});
  }
  return NextResponse.redirect(data.signedUrl,{headers:{'Cache-Control':'private, no-store'}});
}
