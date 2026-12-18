import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const publicAdminPages = new Set(['/admin/login', '/admin/forgot-password', '/admin/reset-password']);

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (publicAdminPages.has(path)) return NextResponse.next();

  const api = path.startsWith('/api/');
  const login = new URL('/admin/login', request.url);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    login.searchParams.set('error', 'configuration');
    return api
      ? NextResponse.json({ error: 'Authentication is not configured.' }, { status: 503 })
      : NextResponse.redirect(login);
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values: { name: string; value: string; options: CookieOptions }[]) {
        for (const { name, value } of values) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of values) response.cookies.set(name, value, options);
      },
    },
  });

  if (api) {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
      if (data?.role === 'admin') return response;
    }
    return NextResponse.json({ error: 'Administrator access required.' }, { status: 401 });
  }

  // Refresh cookies and redirect when the session is absent. Each protected page and
  // server action verifies the user with Supabase and checks administrator membership.
  const { data: { session } } = await supabase.auth.getSession();
  if (session) return response;
  login.searchParams.set('next', path + request.nextUrl.search);
  const redirect = NextResponse.redirect(login);
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = { matcher: ['/admin/:path*', '/api/admin/:path*'] };