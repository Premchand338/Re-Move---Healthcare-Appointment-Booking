import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Users, Calendar, Stethoscope, ClipboardList, LayoutDashboard, LogOut, Menu, X, PhoneCall } from 'lucide-react';

// Ordered by how often the desk uses them: today's work first, setup last.
const sidebarItems = [
  { label: 'Today', icon: LayoutDashboard, path: '/admin', enabled: true },
  { label: 'Appointments', icon: Calendar, path: '/admin/appointments', enabled: true },
  { label: 'Call-back requests', icon: PhoneCall, path: '/admin/inquiries', enabled: true },
  { label: 'Patients', icon: Users, path: '/admin/patients', enabled: true },
  { label: 'Physiotherapists', icon: Stethoscope, path: '/admin/therapists', enabled: true },
  { label: 'Services', icon: ClipboardList, path: '/admin/services', enabled: true },
];

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('email');
    window.location.href = '/';  
  };

   const handleNavClick = (path: string) => {
    navigate(path);
    setSidebarOpen(false); // link-click-pe mobile-sidebar-auto-close
  };

  return (
    <div className="min-h-screen bg-[#F7F4EE] flex">

         {/* Mobile top-bar — sirf small-screens-pe dikhega */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-white border-b border-[#E3DED3] h-14 flex items-center px-4 gap-3">
        <button
          onClick={() => setSidebarOpen((open) => !open)}
          className="p-2 text-[#4A4843] hover:bg-[#EFECE3] rounded-xl transition-colors"
          aria-label={sidebarOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={sidebarOpen}
        >
          {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
        <span className="font-editorial-serif text-lg font-bold text-[#181816] tracking-widest">
          RE-MOVE
        </span>
      </div>

      {/* Overlay — sidebar-open-hone-pe background-dim */}
      {sidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      {/* Sidebar */}
      <aside
        className={`w-64 shrink-0 bg-white border-r border-[#E3DED3] flex flex-col fixed inset-y-0 left-0 z-50 transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
       <div className="px-6 py-5 border-b border-[#E5E1D8] flex items-center justify-between">
          <div>
            <span className="font-editorial-serif text-xl font-bold text-[#181816] tracking-widest">
              RE-MOVE
            </span>
            <p className="text-[10px] font-clinical-mono uppercase tracking-wider text-[#7A766E] mt-0.5">
              Admin Panel
            </p>
          </div>
          {/* Close-button sirf-mobile-pe */}
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 text-[#4A4843] hover:bg-[#EFECE3] rounded-lg transition-colors"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {sidebarItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => item.enabled && handleNavClick(item.path)}
                disabled={!item.enabled}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#181816] text-white'
                    : item.enabled
                    ? 'text-[#4A4843] hover:bg-[#EFECE3]'
                    : 'text-neutral-300 cursor-not-allowed'
                }`}
              >
                <item.icon size={18} />
                <span>{item.label}</span>
                {!item.enabled && (
                  <span className="ml-auto text-[9px] font-clinical-mono uppercase text-neutral-300">Soon</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#E5E1D8]">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
       <main className="flex-1 overflow-y-auto pt-14 lg:pt-0">{children}</main>
    </div>
  );
}
