import { NextRequest, NextResponse } from 'next/server';
import { exchangeCodeForTokens, upsertGmailAccount } from '@/lib/gmail';

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const error = url.searchParams.get('error');

  if (error) {
    const redirectUrl = new URL('/accounts?error=oauth_failed', request.url);
    return NextResponse.redirect(redirectUrl);
  }

  if (!code) {
    return NextResponse.redirect(new URL('/accounts?error=missing_code', request.url));
  }

  try {
    const tokens = await exchangeCodeForTokens(code);
    await upsertGmailAccount(tokens);
    return NextResponse.redirect(new URL('/accounts?connected=success', request.url));
  } catch (err) {
    console.error('Failed to complete Gmail OAuth', err);
    return NextResponse.redirect(new URL('/accounts?error=oauth_error', request.url));
  }
}
