import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { AUTH_COOKIE_NAME, verifySession } from '@/lib/permissions';
import { validateActiveSessionAccess } from '@/lib/session-guard';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;

  if (!token) {
    return NextResponse.json({ user: null }, { headers: NO_STORE_HEADERS });
  }

  const session = await verifySession(token);
  if (!session) {
    const response = NextResponse.json({ user: null }, { headers: NO_STORE_HEADERS });
    response.cookies.delete(AUTH_COOKIE_NAME);
    return response;
  }

  const access = await validateActiveSessionAccess(session);
  if (!access.allowed) {
    const response = NextResponse.json(
      {
        user: null,
        revoked: true,
        reasonCode: access.reasonCode,
        message: access.message,
      },
      { status: 401, headers: NO_STORE_HEADERS }
    );
    response.cookies.delete(AUTH_COOKIE_NAME);
    return response;
  }

  return NextResponse.json({ user: session }, { headers: NO_STORE_HEADERS });
}
