import { NextResponse } from "next/server";
import { z } from "zod";

import { cookies } from "next/headers";

import { getSession } from "@/lib/auth-server";
import { prisma } from "@/lib/db";
import { createSessionToken, SESSION_COOKIE } from "@/lib/session";
import type { UserRole } from "@prisma/client";

const bodySchema = z.object({
  role: z.enum(["TESTER", "BRAND", "BOTH"]),
});

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const json = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }

  const user = await prisma.user.update({
    where: { id: session.sub },
    data: { role: parsed.data.role as UserRole },
  });

  const token = await createSessionToken({
    sub: user.id,
    wallet: user.walletAddress,
    role: user.role,
  });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return NextResponse.json({
    user: {
      id: user.id,
      wallet: user.walletAddress,
      role: user.role,
    },
  });
}