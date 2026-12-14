import { getSession, roleCanAccessBrand } from "@/lib/auth-server";
import { prisma } from "@/lib/db";

export async function requireBrandUser() {
  const session = await getSession();
  if (!session || !roleCanAccessBrand(session.role)) {
    return { error: "Unauthorized" as const, session: null, user: null };
  }
  const user = await prisma.user.findUnique({
    where: { id: session.sub },
  });
  if (!user) {
    return { error: "Unauthorized" as const, session: null, user: null };
  }
  return { error: null, session, user };
}