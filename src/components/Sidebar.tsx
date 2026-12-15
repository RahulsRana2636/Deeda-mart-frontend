'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LogOut, 
  ChevronDown, 
  ChevronRight, 
  Store,
  X,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { sidebarData } from '@/data/sidebarData';
import { safeString, normalizeUserRole, formatRoleLabel } from '@/lib/data-normalizers';

interface SidebarProps {
  isSidebarOpen: boolean;
  setIsSidebarOpen: (isOpen: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isSidebarOpen, setIsSidebarOpen }) => {
  const pathname = usePathname();
  const { logout, user } = useAuthStore();
  const [openMenus, setOpenMenus] = useState<string[]>(['Products', 'Shops & Outlets']);

  const toggleSubMenu = (name: string) => {
    setOpenMenus((prev) =>
      prev.includes(name) ? prev.filter((i) => i !== name) : [...prev, name]
    );
  };

  const userRole = normalizeUserRole(user?.role);

  const filteredMenu = sidebarData.filter(
    (item) => item.roles.includes(userRole)
  );

  const getHref = (href: string) => {
    if (userRole === 'shopkeeper' && href.startsWith('/admin')) {
      return href.replace('/admin', '/shopkeeper');
    }
    return href;
  };

  const sections: ('CORE' | 'MANAGEMENT' | 'ECOSYSTEM' | 'ACCOUNT')[] = [
    'CORE',
    'MANAGEMENT',
    'ECOSYSTEM',
  ];

  const userName = safeString(user?.name, safeString(user?.email, 'User'));
  const userInitial = (userName.charAt(0) || 'U').toUpperCase();

  const renderSidebarBody = (isExpanded: boolean, isMobile = false) => (
    <div className="flex flex-col h-full select-none">
      {/* Brand Header */}
      <div
        className={`h-16 flex items-center border-b border-slate-200 shrink-0 ${
          isExpanded ? 'px-4 justify-between' : 'justify-center px-0'
        }`}
      >
        {isExpanded ? (
          <>
            <Link
              href={userRole === 'shopkeeper' ? '/shopkeeper' : '/admin'}
              className="flex items-center gap-2.5 overflow-hidden"
              title="DeedaMart Console"
            >
              <div className="w-9 h-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 font-bold shadow-xs">
                <Store size={19} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-extrabold text-sm tracking-tight text-slate-900 leading-tight truncate">
                  Deeda<span className="text-indigo-600">Mart</span>
                </span>
              </div>
            </Link>

            {/* Minimize button on desktop */}
            {!isMobile ? (
              <button
                onClick={() => setIsSidebarOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 transition-colors cursor-pointer"
                title="Minimize sidebar (Collapse)"
                aria-label="Minimize sidebar"
              >
                <PanelLeftClose size={18} />
              </button>
            ) : (
              <button
                onClick={() => setIsSidebarOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Close drawer"
              >
                <X size={18} />
              </button>
            )}
          </>
        ) : (
          /* Collapsed State: Logo smoothly swaps to Expand Button on Hover */
          <div className="relative group w-10 h-10 flex items-center justify-center">
            {/* Default Logo Icon (Zero clipping) */}
            <div
              className="w-10 h-10 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold shadow-xs group-hover:opacity-0 group-hover:scale-75 transition-all duration-150"
              title="DeedaMart Console"
            >
              <Store size={20} />
            </div>

            {/* Expand button that reveals in exact same spot on hover */}
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="absolute inset-0 w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-200 shadow-xs opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 transition-all duration-150 flex items-center justify-center cursor-pointer hover:bg-indigo-100"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen size={20} />
            </button>
          </div>
        )}
      </div>

      {/* Navigation List */}
      <div className="flex-1 overflow-y-auto px-2.5 py-4 space-y-4 no-scrollbar">
        {sections.map((section) => {
          const sectionItems = filteredMenu.filter((item) => item.section === section);
          if (sectionItems.length === 0) return null;

          return (
            <div key={section} className="space-y-1">
              {isExpanded ? (
                <p className="px-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  {section}
                </p>
              ) : (
                <div className="h-px bg-slate-200 my-2 mx-1" />
              )}

              {sectionItems.map((item) => {
                const itemHref = getHref(item.href);
                const hasSubItems = Boolean(item.subItems && item.subItems.length > 0);
                const isSubActive = item.subItems?.some((sub) => pathname === getHref(sub.href));
                const isActive = pathname === itemHref || isSubActive;
                const isMenuOpen = openMenus.includes(item.name);

                return (
                  <div key={item.name} className="space-y-0.5">
                    {hasSubItems ? (
                      <button
                        onClick={() => {
                          if (!isExpanded && !isMobile) {
                            setIsSidebarOpen(true);
                          }
                          toggleSubMenu(item.name);
                        }}
                        className={`w-full flex items-center ${
                          isExpanded ? 'gap-2.5 px-2.5 justify-start' : 'justify-center px-0'
                        } py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-indigo-50 text-indigo-700 font-semibold'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                        title={!isExpanded ? item.name : undefined}
                      >
                        <item.icon
                          size={18}
                          className={`shrink-0 ${
                            isActive ? 'text-indigo-600' : 'text-slate-400'
                          }`}
                        />
                        {isExpanded && (
                          <>
                            <span className="flex-1 text-left truncate">{item.name}</span>
                            {isMenuOpen ? (
                              <ChevronDown size={14} className="text-slate-400 shrink-0" />
                            ) : (
                              <ChevronRight size={14} className="text-slate-400 shrink-0" />
                            )}
                          </>
                        )}
                      </button>
                    ) : (
                      <Link
                        href={itemHref}
                        className={`flex items-center ${
                          isExpanded ? 'gap-2.5 px-2.5 justify-start' : 'justify-center px-0'
                        } py-2 rounded-lg text-xs font-medium transition-colors ${
                          isActive
                            ? 'bg-indigo-50 text-indigo-700 font-semibold'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                        title={!isExpanded ? item.name : undefined}
                      >
                        <item.icon
                          size={18}
                          className={`shrink-0 ${
                            isActive ? 'text-indigo-600' : 'text-slate-400'
                          }`}
                        />
                        {isExpanded && <span className="truncate">{item.name}</span>}
                      </Link>
                    )}

                    {/* Sub-items */}
                    {isExpanded && hasSubItems && isMenuOpen && (
                      <div className="ml-5 pl-2.5 border-l border-slate-200 space-y-0.5 py-1">
                        {item.subItems?.map((sub) => {
                          const subHref = getHref(sub.href);
                          const isCurrentSubActive = pathname === subHref;
                          return (
                            <Link
                              key={sub.name}
                              href={subHref}
                              className={`block px-2 py-1.5 text-xs rounded transition-colors ${
                                isCurrentSubActive
                                  ? 'text-indigo-700 font-semibold bg-indigo-50/60'
                                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                              }`}
                            >
                              {sub.name}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* User Profile & Logout */}
      <div className="p-3 border-t border-slate-200 bg-slate-50/60 shrink-0">
        <div className={`flex items-center ${isExpanded ? 'justify-between gap-2' : 'flex-col gap-2 justify-center'}`}>
          <div className={`flex items-center ${isExpanded ? 'gap-2.5 overflow-hidden' : 'justify-center'}`}>
            <div
              className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-xs shrink-0 border border-indigo-200"
              title={`${userName} (${formatRoleLabel(user?.role)})`}
            >
              {userInitial}
            </div>
            {isExpanded && (
              <div className="overflow-hidden min-w-0">
                <p className="text-xs font-semibold text-slate-900 truncate leading-tight">
                  {userName}
                </p>
                <p className="text-[10px] text-slate-500 capitalize truncate">
                  {formatRoleLabel(user?.role)}
                </p>
              </div>
            )}
          </div>

          <button
            onClick={logout}
            className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
            title="Sign Out"
            aria-label="Sign out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Drawer (Only visible on small screens < 768px) */}
      <div className="md:hidden">
        {isSidebarOpen && (
          <div
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40"
            aria-hidden="true"
          />
        )}
        <aside
          className={`
            fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 text-slate-600 shadow-2xl transition-transform duration-200 ease-in-out
            ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full pointer-events-none'}
          `}
        >
          {renderSidebarBody(true, true)}
        </aside>
      </div>

      {/* Desktop Sidebar (Rendered as in-flow flex child on screens >= 768px - Never overlaps content) */}
      <aside
        className={`
          hidden md:flex flex-col h-full bg-white border-r border-slate-200 text-slate-600 transition-[width] duration-200 ease-in-out shrink-0 z-30
          ${isSidebarOpen ? 'w-64 min-w-[16rem] max-w-[16rem]' : 'w-16 min-w-[4rem] max-w-[4rem]'}
        `}
      >
        {renderSidebarBody(isSidebarOpen, false)}
      </aside>
    </>
  );
};

export default Sidebar;
