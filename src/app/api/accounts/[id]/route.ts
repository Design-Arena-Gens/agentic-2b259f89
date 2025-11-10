import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { revokeAccount } from '@/lib/gmail';

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: 'Missing account id' }, { status: 400 });
  }

  try {
    await revokeAccount(id);
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete account';
    console.error('Failed to revoke account', error);
    await prisma.gmailAccount.delete({ where: { id } }).catch(() => {});
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
