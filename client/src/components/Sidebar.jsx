import React from 'react';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Kanban,
  Calendar,
  FileText,
  FileCheck,
  MessageSquare,
  Settings,
  FolderKanban,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Hexagon
} from 'lucide-react';

const Sidebar = ({ currentPage, setCurrentPage, isCollapsed, setIsCollapsed, isOpen, setIsOpen }) => {
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    if (window.confirm('Are you sure you want to sign out?')) {
      await logout();
    }
  };

  // Define navigation items based on role
  const getNavItems = () => {
    const role = user?.role;
    if (role === 'psm') {
      return [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'pipeline', label: 'Pipeline', icon: Kanban },
        { id: 'meetings', label: 'Meetings', icon: Calendar },
        { id: 'invoices', label: 'Invoices & Billing', icon: FileText },
        { id: 'agreements', label: 'Agreements', icon: FileCheck },
        { id: 'settings', label: 'Settings', icon: Settings },
      ];
    } else if (role === 'partner') {
      return [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'pipeline', label: 'My Pipeline', icon: Kanban },
        { id: 'chat', label: 'Lead Chat', icon: MessageSquare },
        { id: 'agreements', label: 'Partner Agreement', icon: FileCheck },
        { id: 'settings', label: 'Settings', icon: Settings },
      ];
    } else if (role === 'client') {
      return [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'projects', label: 'Project Status', icon: FolderKanban },
        { id: 'invoices', label: 'Invoices', icon: FileText },
        { id: 'settings', label: 'Settings', icon: Settings },
      ];
    }
    return [];
  };

  const navItems = getNavItems();

  return (
    <>
      {/* Mobile Drawer Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      <aside
        className={`fixed md:sticky top-0 left-0 h-screen z-40 bg-gray-900 border-r border-gray-800 text-white flex flex-col justify-between transition-all duration-300 ${
          isCollapsed ? 'w-20' : 'w-64'
        } ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-gray-800">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="relative w-9 h-9 flex items-center justify-center bg-primary/10 border border-primary/30 rounded-lg text-primary flex-shrink-0">
              <Hexagon className="w-6 h-6 stroke-[1.5]" />
              <span className="absolute font-bold text-[13px]">B</span>
            </div>
            {!isCollapsed && (
              <span className="font-bold text-lg tracking-wider text-gray-100 flex items-center gap-1">
                Betopia<span className="text-[11px] font-medium text-primary uppercase bg-primary/10 px-1.5 py-0.5 rounded border border-primary/20">Portal</span>
              </span>
            )}
          </div>
          
          {/* Collapse Toggle Button (Desktop) */}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden md:flex p-1.5 rounded-lg hover:bg-gray-800 text-gray-400 hover:text-white cursor-pointer"
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 py-6 px-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;

            return (
              <button
                key={item.id}
                onClick={() => {
                  setCurrentPage(item.id);
                  setIsOpen(false); // Close mobile drawer on selection
                }}
                className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-primary/10 text-primary border-l-4 border-primary'
                    : 'text-gray-400 hover:bg-gray-800 hover:text-white border-l-4 border-transparent'
                }`}
                title={isCollapsed ? item.label : undefined}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-primary' : 'text-gray-400 group-hover:text-white'}`} />
                {!isCollapsed && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Footer info & Logout */}
        <div className="p-4 border-t border-gray-800 space-y-4">
          {!isCollapsed && user && (
            <div className="flex items-center gap-3 bg-gray-950/40 p-2 rounded-xl border border-gray-800/30">
              <div className="w-8 h-8 rounded-full bg-gray-800 border border-gray-700 flex items-center justify-center text-xs font-semibold text-gray-300">
                {user.name.split(' ').map(n => n[0]).join('').toUpperCase()}
              </div>
              <div className="text-left overflow-hidden">
                <p className="text-xs font-semibold text-gray-200 truncate">{user.name}</p>
                <p className="text-[10px] text-gray-500 truncate">{user.email}</p>
              </div>
            </div>
          )}

          <button
            onClick={handleLogout}
            className={`w-full flex items-center gap-4 px-4 py-3 text-sm font-medium text-red-400 hover:bg-red-500/10 rounded-xl cursor-pointer transition-colors duration-200`}
            title={isCollapsed ? 'Sign Out' : undefined}
          >
            <LogOut className="w-5 h-5 text-red-400" />
            {!isCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
