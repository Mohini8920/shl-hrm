// import type { ReactNode } from "react";
// import { redirect } from "next/navigation";
// import Link from "next/link";
// import { LogOut } from "lucide-react";
// import { AppShell } from "@/components/app-shell";
// import { getHrmContext } from "@/lib/hrm/context";
// import { logoutAction } from "@/app/login/actions";

// export const instant = false;

// export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
//   const context = await getHrmContext();
//   if (!context.ok) {
//     if (context.reason === "unauthenticated") redirect("/login");
//     return <AccessMessage title="HRM workspace unavailable" message={context.error} />;
//   }

//   return (
//     <AppShell
//       canManage={context.canManage}
//       organization={context.organizationName}
//       user={context.session}
//     >
//       {children}
//     </AppShell>
//   );
// }

// function AccessMessage({ title, message }: { title: string; message: string }) {
//   return (
//     <main className="flex min-h-screen items-center justify-center px-5 py-12">
//       <section className="max-w-xl rounded-2xl border border-[#e7e8ee] bg-white p-8 shadow-sm">
//         <p className="text-xs font-semibold tracking-widest text-[#514ed5]">SOCIAL HOUSE LEARNING · HRM</p>
//         <h1 className="mt-3 text-2xl font-semibold">{title}</h1>
//         <p className="mt-3 text-sm leading-6 text-[#747a87]">{message}</p>
//         <div className="mt-6 flex items-center gap-4">
//           <Link className="text-sm font-semibold text-[#514ed5] hover:underline" href="/login">Return to sign in</Link>
//           <form action={logoutAction}>
//             <button className="inline-flex items-center gap-2 text-sm font-semibold text-[#646a78] hover:text-[#252833]" type="submit">
//               <LogOut size={15} /> Sign out
//             </button>
//           </form>
//         </div>
//       </section>
//     </main>
//   );
// }

import type { ReactNode } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { getHrmContext } from "@/lib/hrm/context";
import { logoutAction } from "@/app/login/actions";

export const instant = false;

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  await connection();
  const context = await getHrmContext();
  if (!context.ok) {
    if (context.reason === "unauthenticated") redirect("/login");
    return <AccessMessage title="HRM workspace unavailable" message={context.error} />;
  }

  return (
    <AppShell
      canManage={context.canManage}
      organization={context.organizationName}
      user={context.session}
    >
      {children}
    </AppShell>
  );
}

function AccessMessage({ title, message }: { title: string; message: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="max-w-xl rounded-2xl border border-[#e7e8ee] bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold tracking-widest text-[#514ed5]">SOCIAL HOUSE LEARNING · HRM</p>
        <h1 className="mt-3 text-2xl font-semibold">{title}</h1>
        <p className="mt-3 text-sm leading-6 text-[#747a87]">{message}</p>
        <div className="mt-6 flex items-center gap-4">
          <Link className="text-sm font-semibold text-[#514ed5] hover:underline" href="/login">Return to sign in</Link>
          <form action={logoutAction}>
            <button className="inline-flex items-center gap-2 text-sm font-semibold text-[#646a78] hover:text-[#252833]" type="submit">
              <LogOut size={15} /> Sign out
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}