import { AdminApp } from "@/components/admin/AdminApp";

export const dynamic = "force-dynamic";

/** Espace administrateur indépendant, protégé par le code PIN (vérifié côté serveur). */
export default function AdminPage() {
  return <AdminApp />;
}
