import { google } from 'googleapis';
import type { gmail_v1 } from 'googleapis';
import type { Credentials } from 'google-auth-library';
import { prisma } from './prisma';
import { DateTime } from 'luxon';
import type { GmailAccount } from '@prisma/client';

const GMAIL_SCOPES = [
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.labels',
  'https://www.googleapis.com/auth/gmail.metadata',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
  'openid',
];

const {
  GMAIL_CLIENT_ID,
  GMAIL_CLIENT_SECRET,
  GMAIL_REDIRECT_URI = 'http://localhost:3000/api/oauth/google/callback',
} = process.env;

export function getOAuthClient(redirectUri?: string) {
  if (!GMAIL_CLIENT_ID || !GMAIL_CLIENT_SECRET) {
    throw new Error('Gmail OAuth credentials are not configured.');
  }

  return new google.auth.OAuth2(GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, redirectUri ?? GMAIL_REDIRECT_URI);
}

export async function getAuthUrl(state?: string) {
  const oAuth2Client = getOAuthClient();
  return oAuth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: GMAIL_SCOPES,
    prompt: 'consent',
    include_granted_scopes: true,
    state,
  });
}

export async function exchangeCodeForTokens(code: string, redirectUri?: string): Promise<Credentials> {
  const oAuth2Client = getOAuthClient(redirectUri);
  const { tokens } = await oAuth2Client.getToken(code);
  return tokens;
}

export async function upsertGmailAccount(tokens: Credentials) {
  const oAuth2Client = getOAuthClient();
  oAuth2Client.setCredentials(tokens);
  const oauth2 = google.oauth2({ auth: oAuth2Client, version: 'v2' });
  const { data } = await oauth2.userinfo.get();
  if (!data.email) {
    throw new Error('Unable to retrieve Gmail account email.');
  }

  const expiresAt = tokens.expiry_date ? new Date(tokens.expiry_date) : undefined;

  const account = await prisma.gmailAccount.upsert({
    where: { email: data.email },
    create: {
      email: data.email,
      label: data.name ?? undefined,
      refreshToken: tokens.refresh_token ?? '',
      accessToken: tokens.access_token ?? undefined,
      accessTokenExpiresAt: expiresAt,
      scope: tokens.scope,
      tokenType: tokens.token_type,
      lastSyncedAt: new Date(),
    },
    update: {
      label: data.name ?? undefined,
      refreshToken: tokens.refresh_token ?? undefined,
      accessToken: tokens.access_token ?? undefined,
      accessTokenExpiresAt: expiresAt,
      scope: tokens.scope ?? undefined,
      tokenType: tokens.token_type ?? undefined,
      lastSyncedAt: new Date(),
    },
  });

  return account;
}

export async function ensureValidAccessToken(account: GmailAccount) {
  if (account.accessToken && account.accessTokenExpiresAt && DateTime.fromJSDate(account.accessTokenExpiresAt) > DateTime.utc().minus({ minutes: 2 })) {
    return account.accessToken;
  }

  const oAuth2Client = getOAuthClient();
  oAuth2Client.setCredentials({ refresh_token: account.refreshToken });
  const { credentials } = await oAuth2Client.refreshAccessToken();

  await prisma.gmailAccount.update({
    where: { id: account.id },
    data: {
      accessToken: credentials.access_token ?? undefined,
      accessTokenExpiresAt: credentials.expiry_date ? new Date(credentials.expiry_date) : undefined,
      scope: credentials.scope ?? undefined,
      tokenType: credentials.token_type ?? undefined,
      lastSyncedAt: new Date(),
    },
  });

  if (!credentials.access_token) {
    throw new Error('Failed to refresh Gmail access token.');
  }

  return credentials.access_token;
}

export async function sendGmailMessage(
  account: GmailAccount,
  params: { to: string; subject: string; body: string; replyTo?: string },
): Promise<gmail_v1.Schema$Message> {
  const { to, subject, body, replyTo } = params;
  const accessToken = await ensureValidAccessToken(account);
  const oAuth2Client = getOAuthClient();
  oAuth2Client.setCredentials({ access_token: accessToken, refresh_token: account.refreshToken });
  const gmail = google.gmail({ version: 'v1', auth: oAuth2Client });

  const messageParts = [
    `From: ${account.email}`,
    `To: ${to}`,
    `Subject: ${subject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset=UTF-8',
    replyTo ? `Reply-To: ${replyTo}` : undefined,
    '',
    body,
  ].filter(Boolean);

  const encodedMessage = Buffer.from(messageParts.join('\r\n')).toString('base64url');

  const response = await gmail.users.messages.send({
    userId: 'me',
    requestBody: {
      raw: encodedMessage,
    },
  });

  return response.data;
}

export async function revokeAccount(accountId: string) {
  const account = await prisma.gmailAccount.findUnique({ where: { id: accountId } });
  if (!account) return;
  try {
    const client = getOAuthClient();
    client.setCredentials({ refresh_token: account.refreshToken });
    if (account.refreshToken) {
      await client.revokeToken(account.refreshToken);
    }
  } catch (error) {
    console.error('Failed to revoke Gmail account', error);
  }
  await prisma.gmailAccount.delete({ where: { id: accountId } });
}
