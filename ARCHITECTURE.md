# Deeda-Mart Client Architecture Document

## 1. Executive Summary

**Deeda-Mart Client** is a multi-role e-commerce web application built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, and **Tailwind CSS v4**. It interfaces with the Deeda-Mart Express/Supabase backend to provide targeted experiences for four primary user personas:
1. **Public / Customer:** Direct access to browse, search, and filter marketplace products on the root home page (`/`).
2. **Shopkeeper / Merchant:** Dedicated merchant portal to manage product inventory, track store performance, update existing listings, and manage registered retail outlets (`/shopkeeper/*`).
3. **Wholesaler / Supplier:** Bulk trade partner directory and supplier moderation (`/admin/wholesalers/*`).
4. **Platform Administrator:** Central governance console to moderate products, manage stores, administer user accounts, and oversee platform health (`/admin/*`).

### Core Architectural Principles
- **Strict Feature-Driven Modularity:** All domain-specific UI components, forms, list views, and domain Zustand stores reside strictly within their respective feature folders under `src/features/<domain>/`.
- **Thin App Router Wrappers:** Every file under `src/app/**/page.tsx` contains only a 3–5 line wrapper that imports and mounts the corresponding feature view component.
- **Zero Monolithic Stores:** Admin, Shopkeeper, Marketplace, and Auth each maintain their own dedicated Zustand stores with decoupled API endpoints and state.
- **Pure Database Column Integrity:** Product images are directly resolved from the database `products.image_url` column without synthetic or hardcoded dummy image fallbacks.
- **Relational Schema Synchronization:** All entity models (`Product`, `Shop`, `Wholesaler`, `User`) strictly mirror the backend PostgreSQL schema using UUID string types for relational identifiers (`owner_id`, `id`).
- **Defensive Data Normalization:** Standardized data normalization utilities eliminate runtime errors from unpopulated or nullable database fields.

---

## 2. Technology Stack & Ecosystem

| Layer | Technology | Version | Purpose / Architecture Rationale |
| :--- | :--- | :--- | :--- |
| **Framework** | Next.js (App Router) | `16.1.6` | Server & client rendering, nested routing, layouts, and route grouping via Turbopack. |
| **UI Library** | React | `19.2.3` | Core component model with concurrent features and Server/Client Component split. |
| **Language** | TypeScript | `^5` | Strict static typing for state stores, models, and component props. |
| **Styling** | Tailwind CSS & PostCSS | `@tailwindcss/postcss ^4`, `tailwindcss ^4` | Modern CSS token pipeline with direct inline styling and responsive modifiers. |
| **State Management** | Zustand | `^5.0.12` | Unopinionated, lightweight, decoupled modular client stores co-located per feature. |
| **HTTP Client** | Axios | `^1.14.0` | Centralized API client configured with `withCredentials: true` for cookie sessions. |
| **Icons** | Lucide React | `^1.7.0` | Consistent iconography across dashboards, storefronts, and controls. |
| **Notifications** | React-Toastify | `^11.1.0` | Global toaster alerts for mutations, feedback, and error reporting. |

---

## 3. Directory Structure & File Map

```text
client/
├── public/                         # Static assets (logos, icons, placeholders)
├── src/
│   ├── app/                        # Next.js App Router (Thin Route Wrappers & Layouts)
│   │   ├── favicon.ico             # Application favicon
│   │   ├── globals.css             # Tailwind v4 import, font definitions & CSS resets
│   │   ├── layout.tsx              # Root HTML wrapper mounting AuthWrapper & ToastContainer
│   │   ├── page.tsx                # Thin wrapper mounting <MarketplaceView /> (at '/')
│   │   │
│   │   ├── admin/                  # Admin App Router Subtree (Viewport-Locked Layout)
│   │   │   ├── layout.tsx          # Admin layout with AdminGuard, fixed Sidebar, topbar, and scrollable body
│   │   │   ├── page.tsx            # Thin wrapper mounting <AdminOverviewView />
│   │   │   ├── products/
│   │   │   │   ├── page.tsx        # Thin wrapper mounting <AdminProductsView />
│   │   │   │   ├── add/page.tsx    # Thin wrapper mounting <AdminAddProductView />
│   │   │   │   └── edit/[id]/page.tsx # Thin wrapper mounting <AdminEditProductView />
│   │   │   ├── shops/
│   │   │   │   ├── page.tsx        # Thin wrapper mounting <AdminShopsView />
│   │   │   │   ├── add/page.tsx    # Thin wrapper mounting <AdminAddShopView />
│   │   │   │   └── edit/[id]/page.tsx # Thin wrapper mounting <AdminEditShopView />
│   │   │   ├── users/
│   │   │   │   ├── page.tsx        # Thin wrapper mounting <AdminUsersView />
│   │   │   │   ├── add/page.tsx    # Thin wrapper mounting <AdminAddUserView />
│   │   │   │   └── edit/[id]/page.tsx # Thin wrapper mounting <AdminEditUserView />
│   │   │   └── wholesalers/
│   │   │       ├── page.tsx        # Thin wrapper mounting <AdminWholesalersView />
│   │   │       ├── add/page.tsx    # Thin wrapper mounting <AdminAddWholesalerView />
│   │   │       └── edit/[id]/page.tsx # Thin wrapper mounting <AdminEditWholesalerView />
│   │   │
│   │   └── shopkeeper/             # Shopkeeper App Router Subtree (Viewport-Locked Layout)
│   │       ├── layout.tsx          # Shopkeeper layout with RoleGuard (['shopkeeper', 'admin'])
│   │       ├── page.tsx            # Thin wrapper mounting <ShopkeeperOverviewView />
│   │       ├── products/
│   │       │   ├── page.tsx        # Thin wrapper mounting <ShopkeeperProductsView />
│   │       │   ├── add/page.tsx    # Thin wrapper mounting <ShopkeeperAddProductView />
│   │       │   └── edit/[id]/page.tsx # Thin wrapper mounting <ShopkeeperEditProductView />
│   │       └── shops/
│   │           ├── page.tsx        # Thin wrapper mounting <ShopkeeperShopsView />
│   │           └── add/page.tsx    # Thin wrapper mounting <ShopkeeperAddShopView />
│   │
│   ├── components/                 # Global Shared UI & Guard Components
│   │   ├── AdminGuard.tsx          # Admin route protection guard (verifies role === 'admin')
│   │   ├── AuthModal.tsx           # Modal overlay for User Login & Registration
│   │   ├── AuthWrapper.tsx         # Root session hydration on application boot
│   │   ├── Footer.tsx              # Global marketplace footer with value propositions & links
│   │   ├── Header.tsx              # Global marketplace navigation bar with search & account dropdown
│   │   ├── Loader.tsx              # Accessible visual loading spinner
│   │   ├── RoleGuard.tsx           # Multi-role route protection guard
│   │   ├── Sidebar.tsx             # Collapsible portal sidebar with hover-swap expand button
│   │   │
│   │   └── ui/                     # Design System Shared UI Primitives
│   │       ├── Badge.tsx           # Semantic status and role badge component
│   │       ├── Button.tsx          # Multi-variant, accessible button component with loading states
│   │       ├── DataTable.tsx       # Standardized table wrapper with header, rows & pagination
│   │       ├── EmptyState.tsx      # Visual empty state fallback with action CTA
│   │       ├── PageHeader.tsx      # Standardized page title, breadcrumbs & actions bar
│   │       ├── Skeleton.tsx        # Skeletons for cards, stats, tables, and product items
│   │       └── StatsCard.tsx       # KPI stat metrics card with trend badges
│   │
│   ├── data/                       # Static Application Data & Navigation Menus
│   │   └── sidebarData.ts          # Declarative configuration for portal sidebar links & RBAC
│   │
│   ├── features/                   # Strict Feature-Driven Modules
│   │   ├── admin/                  # Admin Domain Module
│   │   │   ├── components/
│   │   │   │   └── AdminFormShell.tsx # Reusable card shell for admin forms
│   │   │   ├── overview/
│   │   │   │   └── components/AdminOverviewView.tsx # Full Admin Dashboard Overview view
│   │   │   ├── products/
│   │   │   │   ├── store/useAdminProductStore.ts    # Admin products state & CRUD actions
│   │   │   │   └── components/
│   │   │   │       ├── AdminProductsView.tsx        # Products table & moderation list view
│   │   │   │       ├── AdminAddProductView.tsx      # Product creation view
│   │   │   │       ├── AdminEditProductView.tsx     # Product edit view
│   │   │   │       └── ProductForm.tsx              # Reusable product form (URL & File Upload)
│   │   │   ├── shops/
│   │   │   │   ├── store/useAdminShopStore.ts       # Admin shops state & CRUD actions
│   │   │   │   └── components/
│   │   │   │       ├── AdminShopsView.tsx           # Shops list view
│   │   │   │       ├── AdminAddShopView.tsx         # Shop creation view
│   │   │   │       ├── AdminEditShopView.tsx        # Shop edit view
│   │   │   │       └── ShopForm.tsx                 # Reusable shop form
│   │   │   ├── users/
│   │   │   │   ├── store/useAdminUserStore.ts       # Admin users state & CRUD actions
│   │   │   │   └── components/
│   │   │   │       ├── AdminUsersView.tsx           # Users list view
│   │   │   │       ├── AdminAddUserView.tsx         # User creation view
│   │   │   │       ├── AdminEditUserView.tsx        # User edit view
│   │   │   │       └── UserForm.tsx                 # Reusable user form
│   │   │   └── wholesalers/
│   │   │       ├── store/useAdminWholesalerStore.ts # Admin wholesalers state & CRUD actions
│   │   │       └── components/
│   │   │           ├── AdminWholesalersView.tsx     # Wholesalers list view
│   │   │           ├── AdminAddWholesalerView.tsx   # Wholesaler onboard view
│   │   │           ├── AdminEditWholesalerView.tsx  # Wholesaler edit view
│   │   │           └── WholesalerForm.tsx           # Reusable wholesaler form
│   │   │
│   │   ├── auth/                   # Authentication Domain Module
│   │   │   └── store/useAuthStore.ts                # Session state & Auth actions (login, register, me, logout)
│   │   │
│   │   ├── marketplace/            # Public Marketplace Domain Module
│   │   │   ├── store/useMarketplaceStore.ts         # Public catalog state, search, & category filtering
│   │   │   └── components/
│   │   │       ├── MarketplaceView.tsx              # Root Home page marketplace view
│   │   │       └── ProductCard.tsx                  # Marketplace product card component
│   │   │
│   │   └── shopkeeper/             # Shopkeeper Domain Module
│   │       ├── overview/
│   │       │   └── components/ShopkeeperOverviewView.tsx # Merchant operations overview view
│   │       ├── products/
│   │       │   ├── store/useShopkeeperProductStore.ts    # Merchant products store (CRUD)
│   │       │   └── components/
│   │       │       ├── ShopkeeperProductsView.tsx        # Merchant products list view
│   │       │       ├── ShopkeeperAddProductView.tsx      # Merchant add product view
│   │       │       └── ShopkeeperEditProductView.tsx     # Merchant edit product view
│   │       └── shops/
│   │           ├── store/useShopkeeperShopStore.ts       # Merchant shops store
│   │           └── components/
│   │               ├── ShopkeeperShopsView.tsx           # Merchant outlets list view
│   │               └── ShopkeeperAddShopView.tsx         # Merchant add outlet view
│   │
│   └── lib/                        # Infrastructure & Utilities
│       ├── api-client.ts           # Central Axios singleton configured for cookie auth
│       └── data-normalizers.ts     # Defensive data normalizers (roles, prices, dates, exact image_url, strings)
```

---

## 4. Architectural Patterns & Core Layers

### 4.1. Domain-Driven Feature Modularization

```mermaid
graph TD
    AppRouter["Next.js App Router (src/app/**/page.tsx)"] -->|Mounts Thin Wrapper| Views["Feature Views (src/features/**/components/*View.tsx)"]
    Views --> Guards["Route Guards (AdminGuard / RoleGuard)"]
    Views --> Normalizers["Data Normalizers (src/lib/data-normalizers.ts)"]
    Views --> Stores["Feature Zustand Stores (src/features/**/store/*)"]
    Views --> UIPrimitives["UI Primitives (src/components/ui/*)"]
    Stores --> ApiClient["Axios Client (src/lib/api-client.ts)"]
    ApiClient --> BackendAPI["Express Backend (:5000)"]
```

### 4.2. Routing & Feature View Mapping

Every page in the Next.js App Router delegates completely to its corresponding feature view:

| Route Path | App Route File | Mounted Feature Component | Primary Feature Store |
| :--- | :--- | :--- | :--- |
| `/` | `src/app/page.tsx` | `<MarketplaceView />` | `useMarketplaceStore` |
| `/admin` | `src/app/admin/page.tsx` | `<AdminOverviewView />` | `useAdminProductStore`, `useAdminShopStore`, `useAdminUserStore` |
| `/admin/products` | `src/app/admin/products/page.tsx` | `<AdminProductsView />` | `useAdminProductStore` |
| `/admin/products/add` | `src/app/admin/products/add/page.tsx` | `<AdminAddProductView />` | `useAdminProductStore` |
| `/admin/products/edit/[id]` | `src/app/admin/products/edit/[id]/page.tsx` | `<AdminEditProductView />` | `useAdminProductStore` |
| `/admin/shops` | `src/app/admin/shops/page.tsx` | `<AdminShopsView />` | `useAdminShopStore` |
| `/admin/shops/add` | `src/app/admin/shops/add/page.tsx` | `<AdminAddShopView />` | `useAdminShopStore` |
| `/admin/shops/edit/[id]` | `src/app/admin/shops/edit/[id]/page.tsx` | `<AdminEditShopView />` | `useAdminShopStore` |
| `/admin/users` | `src/app/admin/users/page.tsx` | `<AdminUsersView />` | `useAdminUserStore` |
| `/admin/users/add` | `src/app/admin/users/add/page.tsx` | `<AdminAddUserView />` | `useAdminUserStore` |
| `/admin/users/edit/[id]` | `src/app/admin/users/edit/[id]/page.tsx` | `<AdminEditUserView />` | `useAdminUserStore` |
| `/admin/wholesalers` | `src/app/admin/wholesalers/page.tsx` | `<AdminWholesalersView />` | `useAdminWholesalerStore` |
| `/admin/wholesalers/add` | `src/app/admin/wholesalers/add/page.tsx` | `<AdminAddWholesalerView />` | `useAdminWholesalerStore` |
| `/admin/wholesalers/edit/[id]` | `src/app/admin/wholesalers/edit/[id]/page.tsx` | `<AdminEditWholesalerView />` | `useAdminWholesalerStore` |
| `/shopkeeper` | `src/app/shopkeeper/page.tsx` | `<ShopkeeperOverviewView />` | `useShopkeeperProductStore`, `useShopkeeperShopStore` |
| `/shopkeeper/products` | `src/app/shopkeeper/products/page.tsx` | `<ShopkeeperProductsView />` | `useShopkeeperProductStore` |
| `/shopkeeper/products/add` | `src/app/shopkeeper/products/add/page.tsx` | `<ShopkeeperAddProductView />` | `useShopkeeperProductStore` |
| `/shopkeeper/products/edit/[id]` | `src/app/shopkeeper/products/edit/[id]/page.tsx` | `<ShopkeeperEditProductView />` | `useShopkeeperProductStore` |
| `/shopkeeper/shops` | `src/app/shopkeeper/shops/page.tsx` | `<ShopkeeperShopsView />` | `useShopkeeperShopStore` |
| `/shopkeeper/shops/add` | `src/app/shopkeeper/shops/add/page.tsx` | `<ShopkeeperAddShopView />` | `useShopkeeperShopStore` |

---

### 4.3. State Management Inventory (Zustand Stores)

All stores are strictly co-located per feature domain under `src/features/<domain>/store/`:

| Store | File Location | Key State Variables | Core Actions | Backend Endpoint |
| :--- | :--- | :--- | :--- | :--- |
| **`useAuthStore`** | `src/features/auth/store/useAuthStore.ts` | `user`, `loading`, `isInitialized`, `error` | `login(credentials)`, `register(userData)`, `checkAuth()`, `logout()` | `/api/auth/*` |
| **`useMarketplaceStore`** | `src/features/marketplace/store/useMarketplaceStore.ts` | `products`, `loading`, `error` | `fetchProducts()` | `/api/products/get-all-products` |
| **`useAdminProductStore`** | `src/features/admin/products/store/useAdminProductStore.ts` | `products`, `loading`, `error`, `success`, `submitting`, `isDeleting`, `adminPagination` | `fetchAdminProducts(page, limit)`, `createProduct(data)`, `updateProduct(id, data)`, `deleteProduct(id)` | `/api/admin/product/getallproducts`, `/api/products/*` |
| **`useAdminShopStore`** | `src/features/admin/shops/store/useAdminShopStore.ts` | `shops`, `loading`, `error`, `success`, `submitting`, `isDeleting` | `fetchAdminShops()`, `createShop(data)`, `updateShop(id, data)`, `deleteShop(id)` | `/api/admin/shop/getallshops`, `/api/shops/*` |
| **`useAdminUserStore`** | `src/features/admin/users/store/useAdminUserStore.ts` | `users`, `loading`, `error`, `success`, `submitting`, `isDeleting` | `fetchAdminUsers()`, `createUser(userData)`, `updateUser(id, userData)`, `deleteUser(id)` | `/api/admin/user/getallusers`, `/api/users/*` |
| **`useAdminWholesalerStore`** | `src/features/admin/wholesalers/store/useAdminWholesalerStore.ts` | `wholesalers`, `loading`, `error`, `success`, `submitting`, `isDeleting` | `fetchAdminWholesalers()`, `createWholesaler(data)`, `updateWholesaler(id, data)`, `deleteWholesaler(id)` | `/api/wholesale/*` |
| **`useShopkeeperProductStore`** | `src/features/shopkeeper/products/store/useShopkeeperProductStore.ts` | `products`, `loading`, `error`, `success`, `submitting`, `isDeleting` | `fetchShopkeeperProducts()`, `createProduct(data)`, `updateProduct(id, data)`, `deleteProduct(id)` | `/api/shops/products`, `/api/products/*` |
| **`useShopkeeperShopStore`** | `src/features/shopkeeper/shops/store/useShopkeeperShopStore.ts` | `shops`, `loading`, `error`, `success`, `submitting`, `isDeleting` | `fetchShopkeeperShops()`, `createShop(data)`, `deleteShop(id)` | `/api/shops/shops`, `/api/shops/*` |

---

### 4.4. Layout Architecture & Viewport Management

The management consoles (`/admin` and `/shopkeeper`) employ a **viewport-locked flex layout**:

1. **Outer Viewport Lock (`fixed inset-0 overflow-hidden flex flex-row bg-slate-50`):**
   - The browser window / `body` scroll is completely locked. The entire UI fits precisely into the viewport bounds without window-level scrollbars.
2. **Permanently Fixed Sidebar (`h-full shrink-0`):**
   - Sits in normal flex flow and never overlaps main content.
   - Expanded state: `w-64` (256px) with categorized navigation groups.
   - Collapsed state: `w-16` (64px) with centered icons and tooltip cues.
   - **Hover-Swap Expand Button:** In collapsed mode, the Store logo is shown by default. When the cursor hovers over the logo area, the logo smoothly hides and the expand button (`<PanelLeftOpen>`) reveals itself in the exact same spot.
   - Internal menu list has `overflow-y-auto`, enabling smooth scrolling only when items exceed vertical height.
3. **Permanently Fixed Top Bar Header (`h-16 shrink-0 z-20 bg-white border-b`):**
   - Positioned at the top of the right column, remaining permanently stationary.
4. **Isolated Scroll Container (`<main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">`):**
   - Main page content is the single scrolling element. Scrolling through long tables or product forms never shifts the header or sidebar.

---

### 4.5. Data Normalization & Defensive Stability Layer

To prevent client crashes caused by `null` or unpopulated database fields, the application routes dynamic database payloads through `src/lib/data-normalizers.ts`:

- `getProductImageUrl(product)`: Extracts the exact database string from `product.image_url` (or `product.image` / `product.images[0]`). Returns `null` if empty or missing so the UI can render the standard `<Package />` placeholder.
- `normalizeUserRole(role)`: Normalizes casing and falls back to `'user'`.
- `getRoleBadgeVariant(role)`: Maps roles to semantic UI color tokens (`admin` -> red/rose, `shopkeeper` -> primary/indigo, `wholesaler` -> warning/amber, `user` -> neutral/slate).
- `formatRoleLabel(role)`: Outputs user-facing capitalized role titles.
- `formatPrice(price)`: Safe numeric formatting supporting currency symbols with NaN protection.
- `formatDate(date)`: Safe timestamp formatting with `'Recent'` fallback.
- `safeString(val, fallback)` & `safeNumber(val, fallback)`: General null/undefined coalescing.

---

### 4.6. Authentication & Session Lifecycle

Authentication is cookie-based with HTTP-only JWTs:

1. **Boot Hydration:** `src/components/AuthWrapper.tsx` executes `checkAuth()` on mount.
2. **Session Verification:** `checkAuth()` sends a GET request to `/api/auth/me`. The browser automatically attaches the HTTP-only cookie.
3. **State Population:** `useAuthStore` stores the returned user profile (`id`, `name`, `email`, `role`, `avatar_url`) and marks `isInitialized = true`.
4. **Route Guard Resolution:** Guards display an accessible spinner until `isInitialized === true`, preventing premature redirection flashes.

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Browser as Browser Client
    participant AuthWrapper as AuthWrapper
    participant Store as useAuthStore
    participant API as Backend API (/api/auth/me)
    participant Guard as AdminGuard / RoleGuard

    User->>Browser: Opens Application URL
    Browser->>AuthWrapper: Mounts in Root Layout
    AuthWrapper->>Store: Calls checkAuth()
    Store->>API: GET /api/auth/me (Cookie attached)
    alt Session Valid
        API-->>Store: 200 OK + User Object
        Store-->>Guard: isInitialized: true, user: {...}
        Guard-->>Browser: Render Protected View
    else Session Expired / Missing
        API-->>Store: 401 Unauthorized
        Store-->>Guard: isInitialized: true, user: null
        Guard-->>Browser: Redirect to '/' or Show AuthModal
    end
```

---

### 4.7. Tailwind CSS v4 Content Scanning & Source Directives

Deeda-Mart Client uses **Tailwind CSS v4** (`@tailwindcss/postcss`).
Because the codebase adheres to strict feature modularity (`src/features/**`, `src/components/**`) and the global stylesheet lives at `src/app/globals.css`, Tailwind v4's default relative scanner would only watch `src/app/` by default.

To ensure classes in all current and newly added pages, features, and components are automatically discovered by the compiler, `src/app/globals.css` explicitly includes:

```css
@import "tailwindcss";

@source "../";
@source "../../src";
```

> [!IMPORTANT]
> Never remove the `@source` directives from `globals.css`. They guarantee that whenever any new feature view, component, or page is added under `src/`, Tailwind v4 immediately scans and compiles its CSS utilities without layout degradation.

---

## 5. UI & Layout Hierarchy

### 5.1. Global Root Layout (`src/app/layout.tsx`)
- Configures global typography (Inter variable font) and Tailwind base resets.
- Wraps application tree in `AuthWrapper` for global session hydration.
- Mounts `ToastContainer` for uniform system notifications.

### 5.2. Admin Portal (`src/app/admin/layout.tsx`)
- Protected by `AdminGuard`.
- Viewport-locked layout (`fixed inset-0 overflow-hidden`).
- Includes collapsible `Sidebar` reading navigation items dynamically from `src/data/sidebarData.ts`.
- Pinned top bar with marketplace shortcut and superadmin identity badge.
- Dedicated scrollable canvas hosting sub-routes for products, shops, users, and wholesalers management.

### 5.3. Shopkeeper Portal (`src/app/shopkeeper/layout.tsx`)
- Protected by `RoleGuard` (`allowedRoles={['shopkeeper', 'admin']}`).
- Viewport-locked layout with fixed merchant navigation sidebar and quick action buttons.
- Manages inventory and retail outlets linked directly to the authenticated merchant ID.

### 5.4. Direct Public Marketplace (`src/app/page.tsx` - `/`)
- Accessible directly on the root URL `/` to all visitors (authenticated and anonymous) without URL redirects.
- Features sticky `Header` (`sticky top-0 z-40`) with category dropdown, search input, and authentication triggers.
- Optimized horizontal canvas (`max-w-[1700px]`) with balanced padding.
- Uses `ProductCard` rendering direct `image_url` from PostgreSQL database with `<Package />` placeholder on empty/error, skeleton loading states, and category filtering.

---

## 6. HTTP & Network Configuration

The HTTP transport layer is centralized in `src/lib/api-client.ts`:

```typescript
import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000',
  withCredentials: true, // Guarantees that cookies are sent and received on all cross-origin requests
  headers: {
    'Content-Type': 'application/json',
  },
});

export function getApiErrorMessage(error: unknown, defaultMessage: string = 'An unexpected error occurred'): string {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message || error.response?.data?.error || error.message || defaultMessage;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return defaultMessage;
}

export default api;
```

---

## 7. Developer & Build Workflows

### Prerequisites
- Node.js `^20.0.0` or higher
- Running instance of Deeda-Mart Backend (`http://localhost:5000`)

### Scripts
```bash
# Install dependencies
npm install

# Start local Next.js development server (default port: 3000)
npm run dev

# Build production bundle (Turbopack)
npm run build

# Start production server
npm run start

# Run ESLint validation
npm run lint
```
