import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth-server";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  const user = await prisma.user.findUnique({ where: { id: session.sub } });
  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  return NextResponse.json({
    user: {
      id: user.id,
      wallet: user.walletAddress,
      role: user.role,
      displayName: user.displayName,
      lastSignInAt: user.lastSignInAt,
    },
  });
}