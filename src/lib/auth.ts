import { auth, currentUser } from "@clerk/nextjs/server";

export function getAllowedAdminEmails(): string[] {
  const raw = process.env.ADMIN_EMAILS ?? "";
  return raw
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
}

export type AdminSession = {
  userId: string;
  email: string;
  fullName: string;
  isAdmin: boolean;
};

export async function getCurrentSession(): Promise<AdminSession | null> {
  const { isAuthenticated, userId } = await auth();
  if (!isAuthenticated || !userId) return null;

  const user = await currentUser();
  if (!user) return null;

  const verifiedEmails = user.emailAddresses
    .filter((entry) => entry.verification?.status === "verified")
    .map((entry) => entry.emailAddress.toLowerCase());
  const primaryEmail =
    user.primaryEmailAddress?.verification?.status === "verified"
      ? user.primaryEmailAddress.emailAddress.toLowerCase()
      : (verifiedEmails[0] ?? "");
  const allowed = getAllowedAdminEmails();
  const isAdmin =
    allowed.length > 0 &&
    verifiedEmails.length > 0 &&
    verifiedEmails.some((email) => allowed.includes(email));
  const fullName =
    [user.firstName, user.lastName].filter(Boolean).join(" ").trim() ||
    user.username ||
    primaryEmail.split("@")[0] ||
    "Admin";

  return {
    userId,
    email: primaryEmail,
    fullName,
    isAdmin,
  };
}

export async function requireAdmin(): Promise<{
  userId: string;
  email: string;
  fullName: string;
}> {
  await auth.protect();
  const session = await getCurrentSession();
  if (!session) {
    throw new Error("Admin belum login.");
  }
  if (!session.isAdmin) {
    throw new Error("Akses ditolak. Akun ini tidak terdaftar sebagai admin.");
  }
  return {
    userId: session.userId,
    email: session.email,
    fullName: session.fullName,
  };
}

export async function getOptionalUserId(): Promise<string | null> {
  try {
    const { isAuthenticated, userId } = await auth();
    return isAuthenticated ? userId : null;
  } catch {
    return null;
  }
}
