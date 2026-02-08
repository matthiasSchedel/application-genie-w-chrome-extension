import { type NextRequest, NextResponse } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

/**
 * Adds CORS headers for Chrome extension requests.
 * Chrome extensions use chrome-extension:// as their origin.
 */
function addCorsHeaders(
  response: NextResponse,
  origin: string
): NextResponse {
  response.headers.set('Access-Control-Allow-Origin', origin);
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type');
  response.headers.set('Access-Control-Allow-Credentials', 'true');
  return response;
}

export async function middleware(request: NextRequest) {
  const origin = request.headers.get('origin') || '';
  const isExtensionOrigin = origin.startsWith('chrome-extension://');

  // Handle CORS preflight requests from the Chrome extension
  if (isExtensionOrigin && request.method === 'OPTIONS') {
    return addCorsHeaders(
      new NextResponse(null, { status: 200 }),
      origin
    );
  }

  // Run Supabase session handling
  const response = await updateSession(request);

  // Attach CORS headers for Chrome extension requests
  if (isExtensionOrigin) {
    addCorsHeaders(response, origin);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * Feel free to modify this pattern to include more paths.
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
