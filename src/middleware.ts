import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const authCookie = request.cookies.get('kyvo_auth')?.value;

  // Protected routes list
  const isProtectedRoute =
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/billing') ||
    pathname.startsWith('/finance') ||
    pathname.startsWith('/administration');

  // Agar logged-in nahi hai aur protected page khol raha hai -> /login bhejo
  if (isProtectedRoute && !authCookie) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // Agar pehle se logged-in hai aur /login khol raha hai -> /dashboard bhejo
  if (pathname === '/login' && authCookie) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/login',
    '/dashboard/:path*',
    '/billing/:path*',
    '/finance/:path*',
    '/administration/:path*',
  ],
};