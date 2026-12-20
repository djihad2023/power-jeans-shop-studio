import { createFileRoute } from "@tanstack/react-router";
import AdminRoute from "@/admin/layout/AdminRoute";
import AdminLayout from "@/admin/layout/AdminLayout";

// Staff dashboard shell. The guard here only decides what to show; every read and
// write is checked again by the database rules for the signed-in staff member.
export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({ meta: [{ name: "robots", content: "noindex, nofollow" }] }),
  component: AdminShell,
});

function AdminShell() {
  return (
    <AdminRoute>
      <AdminLayout />
    </AdminRoute>
  );
}
