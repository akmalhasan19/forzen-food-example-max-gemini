import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { AdminShell } from "@/components/features/admin/admin-shell";
import { Button } from "@/components/ui/button";
import { getVerifiedServerUser } from "@/lib/supabase/auth-guard";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getVerifiedServerUser();

  if (!user || user.role !== "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center space-y-4 px-4">
          <ShieldAlert className="h-16 w-16 mx-auto text-red-400" />
          <h1 className="text-2xl font-bold text-slate-900">Akses Ditolak</h1>
          <p className="text-slate-500 max-w-sm">
            Anda memerlukan akun admin untuk mengakses area ini. Masuk sebagai
            admin untuk melanjutkan.
          </p>
          <div className="flex gap-2 justify-center">
            <Link href="/login?redirect=/admin">
              <Button className="bg-teal-600 hover:bg-teal-700">
                Masuk
              </Button>
            </Link>
            <Link href="/">
              <Button variant="outline">Kembali ke Toko</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <AdminShell adminName={user.fullName}>{children}</AdminShell>;
}
