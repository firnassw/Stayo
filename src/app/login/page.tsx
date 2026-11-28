import React from "react";
import { redirect } from "next/navigation";
import { getSession, roleHomePath } from "@/lib/auth";
import { AuthClient } from "@/components/AuthClient";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const user = await getSession();
  const redirectPath = typeof sp.redirect === "string" ? sp.redirect : undefined;

  if (user) {
    redirect(redirectPath && redirectPath.startsWith("/") && user.peran === "TAMU" ? redirectPath : roleHomePath(user.peran));
  }

  return <AuthClient mode="login" redirectPath={redirectPath} />;
}
