"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LogOut,
  Mail,
  MapPin,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  Star,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import { AddressBookDialog } from "@/components/features/account/address-book-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useAddressesQuery,
  useDeleteAddressMutation,
  useSetDefaultAddressMutation,
  useSupportMessagesQuery,
  useUpdateProfileMutation,
} from "@/hooks/queries/use-account-queries";
import { formatDate } from "@/lib/utils/datetime";
import { useAuthStore } from "@/store/auth-store";
import type { SavedAddress, SupportMessageStatus } from "@/types/domain";

const SUBJECT_LABELS: Record<string, string> = {
  support: "Bantuan Pelanggan",
  partnerships: "Kerjasama",
  feedback: "Masukan Umum",
  other: "Lainnya",
};

const MESSAGE_STATUS_BADGE: Record<
  SupportMessageStatus,
  { label: string; className: string }
> = {
  open: { label: "Terkirim", className: "bg-blue-100 text-blue-800" },
  replied: { label: "Dibalas", className: "bg-green-100 text-green-800" },
  closed: { label: "Selesai", className: "bg-slate-100 text-slate-700" },
};

const IS_SUPABASE_MODE = process.env.NEXT_PUBLIC_DATA_SOURCE === "supabase";

export default function ProfilePage() {
  const router = useRouter();
  const { user, isAuthenticated, isHydrated = true, switchRole, logout } =
    useAuthStore();

  const [draftFullName, setDraftFullName] = useState<string | null>(null);
  const [draftPhone, setDraftPhone] = useState<string | null>(null);
  const [addressDialogOpen, setAddressDialogOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<SavedAddress | null>(
    null
  );

  const updateProfile = useUpdateProfileMutation(user?.id);
  const addressesQuery = useAddressesQuery(user?.id);
  const deleteAddress = useDeleteAddressMutation(user?.id);
  const setDefaultAddress = useSetDefaultAddressMutation(user?.id);
  const messagesQuery = useSupportMessagesQuery(user?.id);

  useEffect(() => {
    if (isHydrated && (!isAuthenticated || !user)) {
      router.replace("/login");
    }
  }, [isHydrated, isAuthenticated, user, router]);

  if (!isHydrated || !isAuthenticated || !user) {
    return null;
  }

  const fullName = draftFullName ?? user.fullName;
  const phone = draftPhone ?? user.phone;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateProfile.mutateAsync({ fullName, phone });
      setDraftFullName(null);
      setDraftPhone(null);
      toast.success("Profil berhasil diperbarui.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal memperbarui profil."
      );
    }
  };

  const handleOpenNewAddress = () => {
    setEditingAddress(null);
    setAddressDialogOpen(true);
  };

  const handleOpenEditAddress = (address: SavedAddress) => {
    setEditingAddress(address);
    setAddressDialogOpen(true);
  };

  const handleDeleteAddress = async (address: SavedAddress) => {
    try {
      await deleteAddress.mutateAsync(address.id);
      toast.success(`Alamat "${address.label}" dihapus.`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menghapus alamat."
      );
    }
  };

  const handleSetDefault = async (address: SavedAddress) => {
    try {
      await setDefaultAddress.mutateAsync(address.id);
      toast.success(`"${address.label}" dijadikan alamat utama.`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal mengubah alamat utama."
      );
    }
  };

  const initials = user.fullName
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 md:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar className="h-14 w-14">
            <AvatarFallback className="bg-teal-100 text-teal-700 text-lg font-bold">
              {initials || "CF"}
            </AvatarFallback>
          </Avatar>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900">
                {user.fullName}
              </h1>
              <Badge
                className={
                  user.role === "admin"
                    ? "bg-purple-100 text-purple-800 border-0"
                    : "bg-teal-100 text-teal-800 border-0"
                }
              >
                {user.role === "admin" ? "Admin" : "Pelanggan"}
              </Badge>
            </div>
            <p className="text-sm text-slate-500">{user.email}</p>
          </div>
        </div>

        <Button variant="destructive" size="sm" onClick={logout}>
          <LogOut className="h-4 w-4 mr-1.5" />
          Keluar
        </Button>
      </div>

      <Tabs defaultValue="profil" className="w-full space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="profil" className="gap-1.5">
            <UserIcon className="h-4 w-4" />
            Profil
          </TabsTrigger>
          <TabsTrigger value="alamat" className="gap-1.5">
            <MapPin className="h-4 w-4" />
            Buku Alamat
          </TabsTrigger>
          <TabsTrigger value="pesan" className="gap-1.5">
            <MessageSquare className="h-4 w-4" />
            Riwayat Pesan
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Profil */}
        <TabsContent value="profil" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Informasi Akun</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="profile-email">Email</Label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <Input
                      id="profile-email"
                      value={user.email}
                      disabled
                      className="pl-9 bg-slate-50"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="profile-fullName">Nama Lengkap</Label>
                  <Input
                    id="profile-fullName"
                    value={fullName}
                    onChange={(e) => setDraftFullName(e.target.value)}
                    placeholder="Masukkan nama lengkap"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="profile-phone">Nomor HP</Label>
                  <div className="relative">
                    <Phone className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <Input
                      id="profile-phone"
                      value={phone}
                      onChange={(e) => setDraftPhone(e.target.value)}
                      placeholder="081234567890"
                      className="pl-9"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button
                    type="submit"
                    disabled={updateProfile.isPending}
                    className="bg-teal-600 hover:bg-teal-700 text-white"
                  >
                    {updateProfile.isPending
                      ? "Menyimpan..."
                      : "Simpan Perubahan"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {!IS_SUPABASE_MODE && (
            <>
              <Separator />
              <div className="space-y-3">
                <h2 className="text-sm font-medium text-slate-700">
                  Aksi Cepat (Simulasi Mode Mock)
                </h2>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      switchRole(
                        user.role === "admin" ? "customer" : "admin"
                      )
                    }
                  >
                    Beralih ke{" "}
                    {user.role === "admin" ? "Pelanggan" : "Admin"}
                  </Button>
                </div>
              </div>
            </>
          )}
        </TabsContent>

        {/* Tab 2: Buku Alamat */}
        <TabsContent value="alamat" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Daftar Alamat Tersimpan
              </h2>
              <p className="text-xs text-slate-500">
                Alamat utama akan terisi otomatis saat checkout.
              </p>
            </div>
            <Button
              size="sm"
              onClick={handleOpenNewAddress}
              className="bg-teal-600 hover:bg-teal-700 text-white"
            >
              <Plus className="h-4 w-4 mr-1" />
              Tambah Alamat
            </Button>
          </div>

          {addressesQuery.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-28 w-full rounded-xl" />
              <Skeleton className="h-28 w-full rounded-xl" />
            </div>
          ) : !addressesQuery.data || addressesQuery.data.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center space-y-3">
                <MapPin className="h-10 w-10 mx-auto text-slate-300" />
                <p className="text-sm text-slate-500">
                  Belum ada alamat tersimpan di Buku Alamat Anda.
                </p>
                <Button variant="outline" size="sm" onClick={handleOpenNewAddress}>
                  Tambah Alamat Pertama
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {addressesQuery.data.map((addr) => (
                <Card
                  key={addr.id}
                  className={
                    addr.isDefault ? "border-teal-500 bg-teal-50/30" : ""
                  }
                >
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">
                          {addr.label}
                        </span>
                        {addr.isDefault && (
                          <Badge className="bg-teal-600 text-white border-0 text-[11px]">
                            Utama
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        {!addr.isDefault && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleSetDefault(addr)}
                            disabled={setDefaultAddress.isPending}
                            className="h-8 text-xs text-teal-700"
                          >
                            <Star className="h-3.5 w-3.5 mr-1" />
                            Jadikan Utama
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenEditAddress(addr)}
                          aria-label={`Edit alamat ${addr.label}`}
                          className="h-8 px-2"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteAddress(addr)}
                          disabled={deleteAddress.isPending}
                          aria-label={`Hapus alamat ${addr.label}`}
                          className="h-8 px-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    <div className="text-sm text-slate-600 space-y-0.5">
                      <p className="font-medium text-slate-800">
                        {addr.fullName} &bull; {addr.phone}
                      </p>
                      <p>{addr.street}</p>
                      <p>
                        {addr.city}, {addr.state} {addr.zip}
                      </p>
                      <p className="text-xs text-slate-400">
                        Koordinat: {addr.lat.toFixed(4)}, {addr.lng.toFixed(4)}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Tab 3: Riwayat Pesan Kontak */}
        <TabsContent value="pesan" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Riwayat Pesan Kontak
              </h2>
              <p className="text-xs text-slate-500">
                Pesan bantuan atau pertanyaan yang pernah Anda kirimkan.
              </p>
            </div>
            <Link href="/contact">
              <Button variant="outline" size="sm">
                Kirim Pesan Baru
              </Button>
            </Link>
          </div>

          {messagesQuery.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          ) : !messagesQuery.data || messagesQuery.data.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center space-y-3">
                <MessageSquare className="h-10 w-10 mx-auto text-slate-300" />
                <p className="text-sm text-slate-500">
                  Belum ada riwayat pesan kontak.
                </p>
                <Link href="/contact">
                  <Button variant="outline" size="sm">
                    Hubungi Kami
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {messagesQuery.data.map((msg) => {
                const badgeCfg = MESSAGE_STATUS_BADGE[msg.status];
                return (
                  <Card key={msg.id}>
                    <CardContent className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="font-semibold text-sm text-slate-900">
                          {SUBJECT_LABELS[msg.subject] ?? msg.subject}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-slate-400">
                            {formatDate(msg.createdAt)}
                          </span>
                          <Badge className={`${badgeCfg.className} border-0`}>
                            {badgeCfg.label}
                          </Badge>
                        </div>
                      </div>
                      <p className="text-sm text-slate-600 whitespace-pre-line">
                        {msg.message}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <AddressBookDialog
        open={addressDialogOpen}
        onOpenChange={setAddressDialogOpen}
        profileId={user.id}
        initialAddress={editingAddress}
        defaultFullName={user.fullName}
        defaultPhone={user.phone}
      />
    </main>
  );
}
