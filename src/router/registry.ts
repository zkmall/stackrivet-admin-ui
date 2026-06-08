import { markRaw, type Component } from "vue";
import type { RouteRecordRaw } from "vue-router";
import {
  Odometer,
  Brush,
  MagicStick,
  Picture,
  Clock,
  List,
  User,
  Lock,
  Folder,
  Suitcase,
  Menu as MenuIcon,
  Notebook,
  Operation,
  SwitchButton,
  Warning,
} from "@element-plus/icons-vue";

/**
 * Single source of truth for every in-shell destination.
 *
 * Before this, a route's identity was scattered across three places that had to
 * be hand-synced — the vue-router table (path/name/component/permission), the
 * AdminLayout nav model (i18n key + icon + group), and the breadcrumb's
 * ROUTE_TITLE_KEY (name -> i18n key) — so adding a module risked "route exists
 * but the menu is missing / the breadcrumb is untranslated". Each consumer now
 * derives from this list:
 *   - router/index.ts        -> the child routes (path/name/component/meta)
 *   - AdminLayout sidebar     -> nav groups (grouped by realm + group)
 *   - AdminLayout breadcrumb  -> name -> titleKey map
 *   - AdminLayout ⌘K palette  -> from the derived nav
 * Add a destination = add ONE entry here.
 */
export interface AppRoute {
  /** Route name (also the breadcrumb key). */
  name: string;
  /** Absolute path, e.g. "/system/users". The router strips the leading slash. */
  path: string;
  /** Lazy component import. */
  component: NonNullable<RouteRecordRaw["component"]>;
  /** Permission token the route guard enforces; null = any authenticated user. */
  permission: string | null;
  /** i18n key for the sidebar label + breadcrumb. */
  titleKey: string;
  /** English fallback (router meta.title; shown before i18n resolves). */
  titleFallback: string;
  /** Sidebar icon (Element Plus icon component). Omit for non-nav routes. */
  icon?: Component;
  /** Which nav rail this lives in. Omit to keep it routable but out of the nav. */
  realm?: "main" | "settings";
  /** Nav group id within the realm (omit for the standalone Dashboard leaf). */
  group?: string;
  /** i18n key for the group header. */
  groupTitleKey?: string;
  /** Dev-only group (FE demos, no server-menu row; gated on import.meta.env.DEV). */
  dev?: boolean;
}

export const APP_ROUTES: AppRoute[] = [
  // -- workspace (standalone leaf, main rail) --------------------------------
  {
    name: "Dashboard", path: "/dashboard",
    component: () => import("@/views/DashboardView.vue"),
    permission: null, titleKey: "nav.dashboard", titleFallback: "Dashboard",
    icon: markRaw(Odometer), realm: "main",
  },
  // -- main · build ----------------------------------------------------------
  {
    name: "Generator", path: "/generator",
    component: () => import("@/views/GeneratorView.vue"),
    permission: "generator:table:list", titleKey: "nav.codeGenerator", titleFallback: "Code Generator",
    icon: markRaw(MagicStick), realm: "main", group: "build", groupTitleKey: "nav.build",
  },
  {
    name: "Assets", path: "/assets",
    component: () => import("@/views/AssetsView.vue"),
    permission: "asset:asset:list", titleKey: "nav.assets", titleFallback: "Assets",
    icon: markRaw(Picture), realm: "main", group: "build", groupTitleKey: "nav.build",
  },
  {
    name: "Tasks", path: "/tasks",
    component: () => import("@/features/task/TaskList.vue"),
    permission: "task:task:list", titleKey: "nav.asyncTasks", titleFallback: "Async Tasks",
    icon: markRaw(Clock), realm: "main", group: "build", groupTitleKey: "nav.build",
  },
  // -- main · examples (dev-only) --------------------------------------------
  {
    name: "Tickets", path: "/demo/tickets",
    component: () => import("@/features/ticket/TicketList.vue"),
    permission: "ticket:ticket:list", titleKey: "nav.tickets", titleFallback: "Tickets",
    icon: markRaw(List), realm: "main", group: "examples", groupTitleKey: "nav.examples", dev: true,
  },
  {
    name: "DesignSystem", path: "/design-system",
    component: () => import("@/views/DesignSystemView.vue"),
    permission: null, titleKey: "nav.designSystem", titleFallback: "Design System",
    icon: markRaw(Brush), realm: "main", group: "examples", groupTitleKey: "nav.examples", dev: true,
  },
  // -- settings · org --------------------------------------------------------
  {
    name: "Users", path: "/system/users",
    component: () => import("@/views/UsersView.vue"),
    permission: "system:user:list", titleKey: "nav.users", titleFallback: "Users",
    icon: markRaw(User), realm: "settings", group: "org", groupTitleKey: "nav.organization",
  },
  {
    name: "Roles", path: "/system/roles",
    component: () => import("@/views/RolesView.vue"),
    permission: "system:role:list", titleKey: "nav.roles", titleFallback: "Roles",
    icon: markRaw(Lock), realm: "settings", group: "org", groupTitleKey: "nav.organization",
  },
  {
    name: "Depts", path: "/system/depts",
    component: () => import("@/views/DeptTreeView.vue"),
    permission: "system:dept:list", titleKey: "nav.departments", titleFallback: "Departments",
    icon: markRaw(Folder), realm: "settings", group: "org", groupTitleKey: "nav.organization",
  },
  {
    name: "Posts", path: "/system/posts",
    component: () => import("@/views/PostsView.vue"),
    permission: "system:post:list", titleKey: "nav.posts", titleFallback: "Posts",
    icon: markRaw(Suitcase), realm: "settings", group: "org", groupTitleKey: "nav.organization",
  },
  // -- settings · platform configuration -------------------------------------
  {
    name: "Menus", path: "/system/menus",
    component: () => import("@/views/MenusView.vue"),
    permission: "system:menu:list", titleKey: "nav.menus", titleFallback: "Menus",
    icon: markRaw(MenuIcon), realm: "settings", group: "platformCfg", groupTitleKey: "nav.platform",
  },
  {
    name: "Dicts", path: "/system/dicts",
    component: () => import("@/views/DictsView.vue"),
    permission: "system:dict:list", titleKey: "nav.dictionaries", titleFallback: "Dictionaries",
    icon: markRaw(Notebook), realm: "settings", group: "platformCfg", groupTitleKey: "nav.platform",
  },
  {
    name: "Params", path: "/system/params",
    component: () => import("@/views/ParamsView.vue"),
    permission: "system:param:list", titleKey: "nav.parameters", titleFallback: "Parameters",
    icon: markRaw(Operation), realm: "settings", group: "platformCfg", groupTitleKey: "nav.platform",
  },
  // -- settings · audit ------------------------------------------------------
  {
    name: "AuditOperations", path: "/audit/operations",
    component: () => import("@/views/AuditOperationsView.vue"),
    permission: "audit:operation:list", titleKey: "nav.operationLogs", titleFallback: "Operation Logs",
    icon: markRaw(List), realm: "settings", group: "audit", groupTitleKey: "nav.audit",
  },
  {
    name: "AuditLogins", path: "/audit/logins",
    component: () => import("@/views/AuditLoginsView.vue"),
    permission: "audit:login:list", titleKey: "nav.loginLogs", titleFallback: "Login Logs",
    icon: markRaw(SwitchButton), realm: "settings", group: "audit", groupTitleKey: "nav.audit",
  },
  {
    name: "AuditExceptions", path: "/audit/exceptions",
    component: () => import("@/views/AuditExceptionsView.vue"),
    permission: "audit:exception:list", titleKey: "nav.exceptionLogs", titleFallback: "Exception Logs",
    icon: markRaw(Warning), realm: "settings", group: "audit", groupTitleKey: "nav.audit",
  },
];
