import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { AUTH_COOKIE_NAME, verifySession, isRouteAllowed } from '@/lib/permissions';
import { validateActiveSessionAccess } from '@/lib/session-guard';

function getRedirectUrl(pathname: string, request: NextRequest): URL {
  const forwardedHost = request.headers.get('x-forwarded-host') || request.headers.get('host');
  const forwardedProto = request.headers.get('x-forwarded-proto');
  const referer = request.headers.get('referer');

  let isHttps = forwardedProto === 'https' || request.url.startsWith('https');
  if (!isHttps && referer && referer.startsWith('https:')) {
    isHttps = true;
  }

  // Si estamos detrás de un túnel (tunnelmole, ngrok, localtunnel, etc.) o proxy reverso HTTPS
  if (forwardedHost) {
    const proto = isHttps ? 'https' : 'http';
    const host = forwardedHost.split(',')[0].trim();
    return new URL(pathname, `${proto}://${host}`);
  }

  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = '';
  return url;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname === '/manifest.webmanifest' ||
    pathname === '/sw.js' ||
    pathname === '/offline'
  ) {
    return NextResponse.next();
  }

  // La Landing Page pública en '/' es accesible con o sin sesión
  if (pathname === '/') {
    const rawToken = request.cookies.get(AUTH_COOKIE_NAME)?.value;
    if (rawToken) {
      const valid = await verifySession(rawToken);
      const access = valid ? await validateActiveSessionAccess(valid) : { allowed: false };
      if (!valid || !access.allowed) {
        const response = NextResponse.next();
        response.cookies.delete(AUTH_COOKIE_NAME);
        return response;
      }
    }
    return NextResponse.next();
  }

  const sessionToken = request.cookies.get(AUTH_COOKIE_NAME)?.value;

  const isPublicAuthPage = pathname === '/login' || pathname === '/registro';
  const isSinAccesoPage = pathname === '/sin-acceso';

  // 1. Si no hay token de sesión
  if (!sessionToken) {
    if (isPublicAuthPage) {
      return NextResponse.next();
    }
    const loginUrl = getRedirectUrl('/login', request);
    return NextResponse.redirect(loginUrl);
  }

  // 2. Si hay token de sesión, verificar validez y extraer rol
  const user = await verifySession(sessionToken);

  // Si el token es inválido o expiró, limpiar y mandar a login
  if (!user) {
    if (isPublicAuthPage) {
      const response = NextResponse.next();
      response.cookies.delete(AUTH_COOKIE_NAME);
      return response;
    }
    const loginUrl = getRedirectUrl('/login', request);
    const response = NextResponse.redirect(loginUrl);
    response.cookies.delete(AUTH_COOKIE_NAME);
    return response;
  }

  // 2b. Verificar en vivo que la botica y el usuario sigan activos y aprobados
  const sessionAccess = await validateActiveSessionAccess(user);
  if (!sessionAccess.allowed) {
    if (isPublicAuthPage) {
      const response = NextResponse.next();
      response.cookies.delete(AUTH_COOKIE_NAME);
      return response;
    }
    const loginUrl = getRedirectUrl('/login', request);
    if (sessionAccess.reasonCode) {
      loginUrl.searchParams.set('motivo', sessionAccess.reasonCode);
    }
    const response = NextResponse.redirect(loginUrl);
    response.cookies.delete(AUTH_COOKIE_NAME);
    return response;
  }

  // Si el usuario ya está autenticado e intenta ir a /login o /registro, redirigir a su panel correspondiente
  if (isPublicAuthPage) {
    const homeUrl = getRedirectUrl(user.isSuperAdmin ? '/superadmin' : '/dashboard', request);
    return NextResponse.redirect(homeUrl);
  }

  // La página de información de acceso restringido es pública para logueados
  if (isSinAccesoPage) {
    return NextResponse.next();
  }

  // Aislamiento estricto del Superadministrador en su Consola SaaS (/superadmin y /perfil)
  if (user.isSuperAdmin) {
    const isAllowedForSuperAdmin =
      pathname === '/superadmin' ||
      pathname.startsWith('/superadmin/') ||
      pathname === '/perfil';
    if (!isAllowedForSuperAdmin) {
      return NextResponse.redirect(getRedirectUrl('/superadmin', request));
    }
    return NextResponse.next();
  }

  // Bloquear rutas exclusivas de Superadministrador SaaS a usuarios de boticas
  if (pathname === '/superadmin' || pathname.startsWith('/superadmin/')) {
    const sinAccesoUrl = getRedirectUrl('/sin-acceso', request);
    sinAccesoUrl.searchParams.set('ruta', pathname);
    return NextResponse.redirect(sinAccesoUrl);
  }

  // 3. Verificación de permisos por rol (RBAC Sanitario)
  const allowed = isRouteAllowed(pathname, user.rol, false);
  if (!allowed) {
    const sinAccesoUrl = getRedirectUrl('/sin-acceso', request);
    sinAccesoUrl.searchParams.set('ruta', pathname);
    return NextResponse.redirect(sinAccesoUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon\\.ico|manifest\\.webmanifest|sw\\.js|offline|robots\\.txt|sitemap\\.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|webmanifest)$).*)',
  ],
};
