import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSession } from "@/lib/auth";

export const instant = false;

export default async function HomePage(): Promise<never> {
  await connection();
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  redirect("/dashboard");
}