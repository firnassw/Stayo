import React from "react";
import { redirect } from "next/navigation";
import { getSession, roleHomePath } from "@/lib/auth";
import { ForgotPasswordClient } from "@/components/ForgotPasswordClient";

export const dynamic = "force-dynamic";

export default async function LupaSandiPage() {
  const user = await getSession();
  if (user) {
    redirect(roleHomePath(user.peran));
  }
  return <ForgotPasswordClient />;
}
