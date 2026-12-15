import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { Sidebar } from "@/components/shell/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ToastProvider } from "@/components/ui/toast";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user) redirect("/login");
  return (
    <TooltipProvider>
      <ToastProvider>
        <div className="flex min-h-screen">
          <Sidebar user={{ name: user.name, email: user.email, org: { name: user.org.name, credits: user.org.credits } }} />
          <main className="flex min-w-0 flex-1 flex-col">{children}</main>
        </div>
      </ToastProvider>
    </TooltipProvider>
  );
}
