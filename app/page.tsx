import { redirect } from "next/navigation";
import { getRoleHomePath, getSession } from "@/lib/auth";

export const instant = false;

export default async function HomePage(): Promise<never> {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  redirect(getRoleHomePath(session.role));
}
