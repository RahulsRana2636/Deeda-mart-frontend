import {
  LayoutDashboard,
  ShoppingBag,
  Users,
  Store,
  Truck,
  Package,
  Bell,
  Boxes,
  RotateCcw,
  Wallet,
  ShieldAlert,
  Receipt,
  FileText,
  Star,
  TicketPercent,
  Flame,
  Coins,
  Landmark,
  CreditCard,
  Tags,
  Award,
  Settings,
  UserCheck,
  ShieldCheck,
  Image as ImageIcon,
  LayoutTemplate,
  LucideIcon,
} from 'lucide-react';

export interface SidebarSubItem {
  name: string;
  href: string;
}

export interface SidebarItem {
  name: string;
  href: string;
  icon: LucideIcon;
  roles: string[];
  section?: 'CORE' | 'MANAGEMENT' | 'ECOSYSTEM' | 'ACCOUNT';
  subItems?: SidebarSubItem[];
}

export const sidebarData: SidebarItem[] = [
  {
    name: 'Analytics & Overview',
    href: '/admin',
    icon: LayoutDashboard,
    roles: ['admin', 'shopkeeper'],
    section: 'CORE',
  },
  {
    name: 'Products',
    href: '/admin/products',
    icon: ShoppingBag,
    roles: ['admin', 'shopkeeper'],
    section: 'MANAGEMENT',
    subItems: [
      { name: 'All Products', href: '/admin/products' },
      { name: 'Product Moderation', href: '/admin/products/moderation' },
      { name: 'Add Product', href: '/admin/products/add' },
    ],
  },
  {
    name: 'Categories',
    href: '/admin/categories',
    icon: Tags,
    roles: ['admin'],
    section: 'MANAGEMENT',
  },
  {
    name: 'Brands',
    href: '/admin/brands',
    icon: Award,
    roles: ['admin'],
    section: 'MANAGEMENT',
  },
  {
    name: 'Inventory',
    href: '/admin/inventory',
    icon: Boxes,
    roles: ['admin', 'shopkeeper'],
    section: 'MANAGEMENT',
    subItems: [
      { name: 'Stock Monitor', href: '/admin/inventory' },
      { name: 'Movement Ledger', href: '/admin/inventory/movements' },
    ],
  },
  {
    name: 'Shops & Verification',
    href: '/admin/shops',
    icon: Store,
    roles: ['admin', 'shopkeeper'],
    section: 'MANAGEMENT',
    subItems: [
      { name: 'All Shops', href: '/admin/shops' },
      { name: 'Shop Verification', href: '/admin/shops/verification' },
      { name: 'Add Shop', href: '/admin/shops/add' },
    ],
  },
  {
    name: 'Shopkeepers',
    href: '/admin/shopkeepers',
    icon: UserCheck,
    roles: ['admin'],
    section: 'MANAGEMENT',
  },
  {
    name: 'Orders',
    href: '/admin/orders',
    icon: Package,
    roles: ['admin', 'shopkeeper'],
    section: 'MANAGEMENT',
    subItems: [
      { name: 'Marketplace Orders', href: '/admin/orders' },
      { name: 'Shipments & Tracking', href: '/admin/shipments' },
    ],
  },
  {
    name: 'Payment Monitoring',
    href: '/admin/payments',
    icon: CreditCard,
    roles: ['admin'],
    section: 'MANAGEMENT',
  },
  {
    name: 'Shipments',
    href: '/admin/shipments',
    icon: Truck,
    roles: ['shopkeeper'],
    section: 'MANAGEMENT',
  },
  {
    name: 'Returns & Exchanges',
    href: '/shopkeeper/returns',
    icon: RotateCcw,
    roles: ['shopkeeper'],
    section: 'MANAGEMENT',
  },
  {
    name: 'Returns Management',
    href: '/admin/returns',
    icon: RotateCcw,
    roles: ['admin'],
    section: 'MANAGEMENT',
  },
  {
    name: 'Disputes & Overrides',
    href: '/admin/disputes',
    icon: ShieldAlert,
    roles: ['admin'],
    section: 'MANAGEMENT',
  },
  {
    name: 'Refund Management',
    href: '/admin/refunds',
    icon: Receipt,
    roles: ['admin'],
    section: 'MANAGEMENT',
  },
  {
    name: 'Earnings & Ledger',
    href: '/shopkeeper/earnings',
    icon: Wallet,
    roles: ['shopkeeper'],
    section: 'MANAGEMENT',
  },
  {
    name: 'Finance & Settlements',
    href: '/admin/finance',
    icon: Landmark,
    roles: ['admin'],
    section: 'MANAGEMENT',
    subItems: [
      { name: 'Settlements & Payouts', href: '/admin/finance?tab=settlements' },
      { name: 'Commission Management', href: '/admin/finance?tab=commissions' },
      { name: 'Seller Balances', href: '/admin/finance?tab=balances' },
      { name: 'Platform Ledger', href: '/admin/finance?tab=platform_ledger' },
      { name: 'Transactions Audit', href: '/admin/finance?tab=transactions' },
    ],
  },
  {
    name: 'Documents & GST',
    href: '/admin/documents',
    icon: FileText,
    roles: ['admin', 'shopkeeper'],
    section: 'MANAGEMENT',
  },
  {
    name: 'Reviews & Ratings',
    href: '/admin/reviews',
    icon: Star,
    roles: ['admin', 'shopkeeper'],
    section: 'MANAGEMENT',
  },
  {
    name: 'Discounts & Coupons',
    href: '/admin/coupons',
    icon: TicketPercent,
    roles: ['admin', 'shopkeeper'],
    section: 'MANAGEMENT',
  },
  {
    name: 'Promotions & Campaigns',
    href: '/admin/promotions',
    icon: Flame,
    roles: ['admin', 'shopkeeper'],
    section: 'MANAGEMENT',
  },
  {
    name: 'Loyalty & Referrals',
    href: '/admin/loyalty',
    icon: Coins,
    roles: ['admin'],
    section: 'ECOSYSTEM',
  },
  {
    name: 'Notifications',
    href: '/admin/notifications',
    icon: Bell,
    roles: ['admin', 'shopkeeper'],
    section: 'ECOSYSTEM',
  },
  {
    name: 'Wholesale Partners',
    href: '/admin/wholesalers',
    icon: ShieldCheck,
    roles: ['admin'],
    section: 'ECOSYSTEM',
    subItems: [
      { name: 'Directory', href: '/admin/wholesalers' },
      { name: 'Onboard Wholesaler', href: '/admin/wholesalers/add' },
    ],
  },
  {
    name: 'User Accounts',
    href: '/admin/users',
    icon: Users,
    roles: ['admin'],
    section: 'ECOSYSTEM',
    subItems: [
      { name: 'All Users', href: '/admin/users' },
      { name: 'Create User', href: '/admin/users/add' },
    ],
  },
  {
    name: 'Content & CMS',
    href: '/admin/cms',
    icon: LayoutTemplate,
    roles: ['admin'],
    section: 'ECOSYSTEM',
  },
  {
    name: 'Media Library',
    href: '/admin/media',
    icon: ImageIcon,
    roles: ['admin'],
    section: 'ECOSYSTEM',
  },
  {
    name: 'Platform Settings',
    href: '/admin/settings',
    icon: Settings,
    roles: ['admin'],
    section: 'ECOSYSTEM',
  },
];
