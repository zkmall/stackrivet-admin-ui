import { createRouter, createWebHistory, type RouteRecordRaw } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import { APP_ROUTES } from "./registry";

// In-shell destinations are generated from the single APP_ROUTES registry, so a
// new module's route, sidebar entry, and breadcrumb all come from one edit.
const childRoutes: RouteRecordRaw[] = APP_ROUTES.map((r) => ({
  path: r.path.replace(/^\//, ""), // registry paths are absolute; children are relative to "/"
  name: r.name,
  component: r.component,
  meta: { title: r.titleFallback, permission: r.permission },
}));

const routes: RouteRecordRaw[] = [
  {
    path: "/",
    component: () => import("@/layouts/AdminLayout.vue"),
    redirect: "/dashboard",
    meta: { permission: null },
    children: [
      ...childRoutes,
      {
        // In-shell 404: a mistyped/stale URL keeps the sidebar + topbar so the
        // user can navigate away, instead of being dumped on a bare page whose
        // only escape was "Go to dashboard". Auth is still enforced by the
        // parent "/" guard, so an unauthenticated bad URL redirects to login.
        path: ":pathMatch(.*)*",
        name: "NotFound",
        component: () => import("@/views/NotFoundView.vue"),
        meta: { title: "Not Found", permission: null },
      },
    ],
  },
  {
    path: "/login",
    name: "Login",
    component: () => import("@/views/LoginView.vue"),
    meta: { layout: "blank", permission: null, public: true },
  },
  {
    path: "/403",
    name: "Forbidden",
    component: () => import("@/views/ForbiddenView.vue"),
    meta: { permission: null, public: true },
  },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.VITE_BASE_PATH ?? "/"),
  routes,
});

router.beforeEach((to) => {
  const auth = useAuthStore();
  const isPublic = to.matched.some((r) => r.meta.public === true);

  if (isPublic) {
    return true;
  }

  if (!auth.isAuthenticated) {
    return {
      name: "Login",
      query: { from: to.fullPath },
    };
  }

  // Check the most-specific route's permission (children meta wins over parent).
  const requiredPermission = to.meta.permission as string | null | undefined;
  if (requiredPermission && !auth.hasPermission(requiredPermission)) {
    return { name: "Forbidden" };
  }

  return true;
});

export default router;
