import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import { IncidentsRedirect, ModerationRedirect, TabRedirect } from "./LegacyAdminRedirect";

import RootLayout from "@/src/layouts/RootLayout";
import MainLayout from "@/src/layouts/MainLayout";
import AuthLayout from "@/src/layouts/AuthLayout";
import AdminLayout from "@/src/layouts/AdminLayout";
import MapsLayout from "@/src/layouts/MapsLayout";
import NotFound from "@/src/pages/NotFound";
import PageSuspense from "@/components/client/shared/PageSuspense";

function lazyPage(
  factory: () => Promise<{ default: ComponentType<Record<string, never>> }>,
  pageName: string,
) {
  const Page = lazy(factory) as LazyExoticComponent<ComponentType<Record<string, never>>>;
  return (
    <Suspense fallback={<PageSuspense pageName={pageName} />}>
      <Page />
    </Suspense>
  );
}

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      {
        element: <MainLayout />,
        children: [
          { index: true, element: lazyPage(() => import("@/app/(pages)/(main)/(hompage)/page"), "home") },
          { path: "campaigns", element: lazyPage(() => import("@/app/(pages)/(main)/campaigns/(search)/page"), "campaigns") },
          { path: "campaigns/create", element: lazyPage(() => import("@/app/(pages)/(main)/campaigns/create/page"), "campaigns-create") },
          { path: "campaigns/me", element: lazyPage(() => import("@/app/(pages)/(main)/campaigns/me/page"), "campaigns-me") },
          { path: "campaigns/:id", element: lazyPage(() => import("@/app/(pages)/(main)/campaigns/[id]/page"), "campaign-detail") },
          { path: "campaigns/:id/edit", element: lazyPage(() => import("@/app/(pages)/(main)/campaigns/[id]/edit/page"), "campaign-edit") },
          { path: "campaigns/:id/overview", element: lazyPage(() => import("@/app/(pages)/(main)/campaigns/[id]/overview/page"), "campaign-overview") },
          { path: "campaigns/:id/verify", element: lazyPage(() => import("@/app/(pages)/(main)/campaigns/[id]/verify/page"), "campaign-verify") },
          { path: "campaigns/:id/shifts/:shiftId", element: lazyPage(() => import("@/app/(pages)/(main)/campaigns/[id]/shifts/[shiftId]/page"), "campaign-shift") },
          { path: "incidents", element: lazyPage(() => import("@/app/(pages)/(main)/incidents/(search)/page"), "incidents") },
          { path: "incidents/create", element: lazyPage(() => import("@/app/(pages)/(main)/incidents/create/page"), "incidents-create") },
          { path: "incidents/me", element: lazyPage(() => import("@/app/(pages)/(main)/incidents/me/page"), "incidents-me") },
          { path: "incidents/:id", element: lazyPage(() => import("@/app/(pages)/(main)/incidents/[id]/page"), "incident-detail") },
          { path: "organizations", element: lazyPage(() => import("@/app/(pages)/(main)/organizations/(search)/page"), "organizations") },
          // Organizations can only be founded through the application pipeline now; the old
          // direct-create page is kept as a redirect so existing links do not break.
          { path: "organizations/create", element: <Navigate to="/organizations/apply" replace /> },
          { path: "organizations/apply", element: lazyPage(() => import("@/app/(pages)/(main)/organizations/apply/page"), "organizations-apply") },
          { path: "organizations/apply/status/:id", element: lazyPage(() => import("@/app/(pages)/(main)/organizations/apply/status/page"), "organizations-apply-status") },
          { path: "organizations/apply/edit/:id", element: lazyPage(() => import("@/app/(pages)/(main)/organizations/apply/edit/page"), "organizations-apply-edit") },
          { path: "organizations/invitations", element: lazyPage(() => import("@/app/(pages)/(main)/organizations/invitations/page"), "organizations-invitations") },
          { path: "organizations/owner-confirm", element: lazyPage(() => import("@/app/(pages)/(main)/organizations/owner-confirm/page"), "organizations-owner-confirm") },
          { path: "organizations/email-verified", element: lazyPage(() => import("@/app/(pages)/(main)/organizations/email-verified/page"), "organizations-email-verified") },
          { path: "organizations/me", element: lazyPage(() => import("@/app/(pages)/(main)/organizations/me/page"), "organizations-me") },
          { path: "organizations/:slug", element: lazyPage(() => import("@/app/(pages)/(main)/organizations/[id]/page"), "organization-detail") },
          { path: "organizations/:slug/manage", element: <Navigate to="campaigns" replace /> },
          { path: "organizations/:slug/manage/:tab", element: lazyPage(() => import("@/app/(pages)/(main)/organizations/[id]/manage/page"), "organization-hub") },
          { path: "sos/:id", element: lazyPage(() => import("@/app/(pages)/(main)/sos/[id]/page"), "sos-detail") },
          { path: "gifts", element: lazyPage(() => import("@/app/(pages)/(main)/gifts/page"), "gifts") },
          {
            path: "profile",
            children: [
              { index: true, element: <Navigate to="/profile/account" replace /> },
              { path: "account", element: lazyPage(() => import("@/app/(pages)/(main)/profile/account/page"), "profile-account") },
              { path: "notification-settings", element: lazyPage(() => import("@/app/(pages)/(main)/profile/notification-settings/page"), "profile-notification-settings") },
              { path: "points", element: lazyPage(() => import("@/app/(pages)/(main)/profile/points/page"), "profile-points") },
              { path: "orders", element: lazyPage(() => import("@/app/(pages)/(main)/profile/orders/page"), "profile-orders") },
              { path: "orders/:code", element: lazyPage(() => import("@/app/(pages)/(main)/profile/orders/[code]/page"), "profile-order-detail") },
            ],
          },
          { path: "risk-map", element: lazyPage(() => import("@/app/(pages)/(main)/risk-map/page"), "risk-map") },
          { path: "privacy", element: lazyPage(() => import("@/app/(pages)/(main)/privacy/page"), "privacy") },
          { path: "terms", element: lazyPage(() => import("@/app/(pages)/(main)/terms/page"), "terms") },
          { path: "*", element: <NotFound /> },
        ],
      },
      {
        element: <MapsLayout />,
        children: [
          { path: "maps", element: lazyPage(() => import("@/app/(pages)/(maps)/maps/page"), "maps") },
        ],
      },
      {
        element: <AuthLayout />,
        children: [
          { path: "sign-in", element: lazyPage(() => import("@/app/(pages)/(auth)/sign-in/page"), "sign-in") },
          { path: "sign-up", element: lazyPage(() => import("@/app/(pages)/(auth)/sign-up/page"), "sign-up") },
          { path: "authenticate", element: lazyPage(() => import("@/app/(pages)/(auth)/authenticate/page"), "authenticate") },
          { path: "reset-password", element: lazyPage(() => import("@/app/(pages)/(auth)/reset-password/page"), "reset-password") },
          { path: "activate-account", element: lazyPage(() => import("@/app/(pages)/(auth)/activate-account/page"), "activate-account") },
          { path: "request-reset-password", element: lazyPage(() => import("@/app/(pages)/(auth)/request-reset-password/page"), "request-reset-password") },
          { path: "google-callback", element: lazyPage(() => import("@/app/(pages)/(auth)/google-callback/page"), "google-callback") },
          { path: "auth/oauth/google/callback", element: lazyPage(() => import("@/app/(pages)/(auth)/auth/oauth/google/callback/page"), "google-callback") },
        ],
      },
      {
        path: "admin",
        element: <AdminLayout />,
        children: [
          { index: true, element: lazyPage(() => import("@/app/(pages)/(admin)/admin/page"), "admin") },
          { path: "campaigns", element: lazyPage(() => import("@/app/(pages)/(admin)/admin/campaigns/page"), "admin-campaigns") },
          { path: "reports", element: lazyPage(() => import("@/app/(pages)/(admin)/admin/reports/page"), "admin-reports") },
          { path: "reports/:id", element: lazyPage(() => import("@/app/(pages)/(admin)/admin/reports/[id]/page"), "admin-report-detail") },
          { path: "incidents", element: <IncidentsRedirect /> },
          { path: "moderation", element: <ModerationRedirect /> },
          { path: "organizations", element: lazyPage(() => import("@/app/(pages)/(admin)/admin/organizations/page"), "admin-organizations") },
          { path: "organization-applications", element: <TabRedirect to="/admin/organizations" tab="applications" /> },
          { path: "users", element: lazyPage(() => import("@/app/(pages)/(admin)/admin/users/page"), "admin-users") },
          { path: "gifts", element: lazyPage(() => import("@/app/(pages)/(admin)/admin/gifts/page"), "admin-gifts") },
          { path: "gifts/orders/:code", element: lazyPage(() => import("@/app/(pages)/(admin)/admin/gifts/orders/[code]/page"), "admin-gift-order-detail") },
          { path: "gifts/:id/stock", element: lazyPage(() => import("@/app/(pages)/(admin)/admin/gifts/[id]/stock/page"), "admin-gift-stock") },
          { path: "gifts/sources/:id", element: lazyPage(() => import("@/app/(pages)/(admin)/admin/gifts/sources/[id]/page"), "admin-gift-source-detail") },
          { path: "grid-cells", element: lazyPage(() => import("@/app/(pages)/(admin)/admin/grid-cells/page"), "admin-grid-cells") },
          { path: "grid-cells/:cellKey", element: lazyPage(() => import("@/app/(pages)/(admin)/admin/grid-cells/[cellKey]/page"), "admin-grid-cell-detail") },
          { path: "risk-sites", element: lazyPage(() => import("@/app/(pages)/(admin)/admin/risk-sites/page"), "admin-risk-sites") },
          { path: "data-pipeline", element: lazyPage(() => import("@/app/(pages)/(admin)/admin/data-pipeline/page"), "admin-data-pipeline") },
          { path: "point-rules", element: lazyPage(() => import("@/app/(pages)/(admin)/admin/point-rules/page"), "admin-point-rules") },
          { path: "sos", element: <TabRedirect to="/admin/campaigns" tab="sos" /> },
          { path: "settings", element: lazyPage(() => import("@/app/(pages)/(admin)/admin/settings/page"), "admin-settings") },
          { path: "*", element: <NotFound /> },
        ],
      },
    ],
  },
]);
