import { useState, useEffect, useRef } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { SocketContext } from '../context/SocketContextInstance';
import { useSocket } from '../hooks/useSocket';
import { 
  LayoutDashboard, UserCircle, Users, UserPlus, ClipboardList, 
  Activity, CreditCard, Banknote, PhoneCall, Key, ClipboardCheck, 
  LogOut, Menu, X, Bell, Search, Hexagon, User 
} from 'lucide-react';

const Layout = () => {
  const { user, logout } = useAuth();
  const { notifications, unreadCount, markAllRead, markAsRead } = useSocket() || { notifications: [], unreadCount: 0, markAllRead: () => {}, markAsRead: () => {} };
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const notificationRef = useRef(null);
  const userMenuRef = useRef(null);

  // Click Outside to Close Logic
  useEffect(() => {
    const handleClickOutside = (event) => {
      // Close notifications if clicked outside
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setNotificationsOpen(false);
      }
      // Close user menu if clicked outside
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
    };

    if (notificationsOpen || userMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [notificationsOpen, userMenuOpen]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getNavItems = () => {
    const baseItems = [
      { path: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
    ];

    const roleBasedItems = {
      admin: [
        { path: '/leads', label: 'Leads', icon: <ClipboardList size={18} /> },
        { path: '/surgeries', label: 'Surgeries', icon: <Activity size={18} /> },
        { path: '/payments', label: 'Payments', icon: <CreditCard size={18} /> },
        { path: '/payouts', label: 'Payouts', icon: <Banknote size={18} /> },
        { path: '/onboarding', label: 'Review Applications', icon: <ClipboardCheck size={18} /> },
        { path: '/onboarding/generate', label: 'Invite Partners', icon: <UserPlus size={18} /> },
        { path: '/users', label: 'System Users', icon: <Users size={18} /> },
      ],
      customer_care: [
        { path: '/leads', label: 'Active Leads', icon: <ClipboardList size={18} /> },
        { path: '/onboarding', label: 'Review Partners', icon: <ClipboardCheck size={18} /> },
        { path: '/onboarding/generate', label: 'Invite Partners', icon: <UserPlus size={18} /> },
        { path: '/follow-ups', label: 'Follow-ups', icon: <PhoneCall size={18} /> },
        { path: '/otp', label: 'OTP Center', icon: <Key size={18} /> },
      ],
      doctor: [
        { path: '/leads', label: 'Leads', icon: <ClipboardList size={18} /> },
        { path: '/surgeries', label: 'Surgical Cases', icon: <Activity size={18} /> },
        { path: '/payouts', label: 'Earnings', icon: <Banknote size={18} /> },
      ],
      hospital: [
        { path: '/leads', label: 'Leads', icon: <ClipboardList size={18} /> },
        { path: '/surgeries', label: 'Theater Schedule', icon: <Activity size={18} /> },
        { path: '/payments', label: 'Collections', icon: <CreditCard size={18} /> }
      ],
      marketing_agent: [
        { path: '/leads', label: 'Leads', icon: <ClipboardList size={18} /> },
      ],
      accountant: [
        { path: '/payouts/action-center', label: 'Payout Center', icon: <Banknote size={18} /> },
        { path: '/payments', label: 'Audit Log', icon: <CreditCard size={18} /> }
      ]
    };

    return [...baseItems, ...(roleBasedItems[user?.role] || [])];
  };

  const navItems = getNavItems();
  const currentRouteName = navItems.find(
    (item) => location.pathname === item.path || location.pathname.startsWith(item.path + '/')
  )?.label || 'Workspace';

  return (
    <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-0 sm:p-4 lg:p-6 font-sans selection:bg-blue-100 selection:text-blue-900">
      
      {/* OS Window Frame */}
      <div className="w-full max-w-[1600px] h-[100vh] sm:h-[92vh] bg-[#F8FAFC] sm:rounded-[32px] shadow-[0_0_100px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col border border-white/10 relative">
        
        {/* Top Command Bar */}
        <header className="h-16 bg-white/80 backdrop-blur-md border-b border-gray-100 flex items-center justify-between px-4 sm:px-6 z-30 flex-shrink-0">
          <div className="flex items-center gap-3">
            {/* Mobile Hamburger */}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 rounded-xl text-gray-500 hover:bg-gray-100 transition-all"
            >
              {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-[#143E78] to-[#2B5CA6] rounded-xl flex items-center justify-center shadow-lg shadow-blue-900/20">
                <Hexagon className="text-white w-5 h-5 animate-pulse" />
              </div>
              <span className="text-xl font-black text-[#143E78] tracking-tighter">DOXEZ<span className="text-blue-400">.</span></span>
            </div>
            <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-gray-100 rounded-full">
              <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none">System Live</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden lg:flex items-center gap-1 px-4 py-2 bg-gray-50 border border-gray-100 rounded-2xl text-gray-400 focus-within:text-blue-600 focus-within:border-blue-100 transition-all">
              <Search size={16} />
              <input placeholder="Command + K" className="bg-transparent border-none outline-none text-xs font-bold w-40" />
            </div>
            
            <div className="relative" ref={notificationRef}>
              <button 
                onClick={() => {
                  setNotificationsOpen(!notificationsOpen);
                  setUserMenuOpen(false);
                }}
                className="p-2 text-gray-400 hover:text-blue-600 transition-colors relative"
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 bg-red-500 border-2 border-white rounded-full flex items-center justify-center text-[8px] font-black text-white px-0.5">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-3 w-80 bg-white rounded-[24px] shadow-2xl border border-gray-100 p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="px-4 py-3 border-b border-gray-50 flex items-center justify-between">
                    <h3 className="text-sm font-black text-[#143E78]">Notifications</h3>
                    <button 
                      onClick={() => {
                        markAllRead();
                        setNotificationsOpen(false);
                      }}
                      className="text-[10px] font-black text-blue-500 hover:text-blue-700 uppercase tracking-tighter"
                    >
                      Clear All
                    </button>
                  </div>
                  <div className="max-h-[400px] overflow-y-auto p-1 py-2">
                    {notifications.length === 0 ? (
                      <div className="py-8 text-center">
                        <Bell className="mx-auto w-8 h-8 text-gray-200 mb-2" />
                        <p className="text-xs font-bold text-gray-400">All clear!</p>
                      </div>
                    ) : (
                      notifications.map((notif) => (
                        <div 
                          key={notif._id || notif.id}
                          onClick={() => {
                            if (!notif.read) markAsRead(notif._id || notif.id);
                            if (notif.entityType === 'lead') navigate(`/leads/${notif.entityId}`);
                            if (notif.entityType === 'surgery') navigate(`/surgeries/${notif.entityId}`);
                            if (notif.entityType === 'payment') navigate(`/payments/${notif.entityId}`);
                            setNotificationsOpen(false);
                          }}
                          className={`p-3 rounded-2xl mb-1 cursor-pointer transition-all hover:bg-blue-100/50 hover:shadow-sm ${notif.read ? 'opacity-60 grayscale-[0.3]' : 'bg-blue-50 border border-blue-200 shadow-sm'}`}
                        >
                          <div className="flex items-start gap-3">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${notif.entityType === 'lead' ? 'bg-blue-100 text-blue-600' : 'bg-emerald-100 text-emerald-600'}`}>
                              {notif.entityType === 'lead' ? <ClipboardList size={14} /> : <Activity size={14} />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-black text-gray-900 truncate uppercase tracking-tighter">
                                {notif.action?.replace(/_/g, ' ')}
                              </p>
                              <p className="text-[11px] font-bold text-gray-500 line-clamp-2 leading-relaxed">
                                {notif.description}
                              </p>
                              <p className="text-[9px] font-black text-gray-400 mt-1 uppercase">
                                {new Date(notif.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="h-8 w-[1px] bg-gray-100 mx-2"></div>

            <div className="relative" ref={userMenuRef}>
              <button 
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-3 p-1 pr-3 hover:bg-gray-50 rounded-full transition-all"
              >
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-50 to-blue-100 border border-blue-200 flex items-center justify-center text-blue-700 font-black">
                   {user?.firstName?.charAt(0)}
                </div>
                <div className="hidden sm:block text-left">
                   <p className="text-xs font-black text-[#143E78] leading-none mb-1">{user?.firstName}</p>
                   <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">{user?.role}</p>
                </div>
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-3 w-56 bg-white rounded-[24px] shadow-2xl border border-gray-100 p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                   <Link to="/profile" className="flex items-center gap-3 px-4 py-3 text-sm font-bold text-gray-600 hover:bg-blue-50 hover:text-blue-700 rounded-2xl transition-all" onClick={() => setUserMenuOpen(false)}>
                      <User size={18} /> My Profile
                   </Link>
                   <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-red-500 hover:bg-red-50 rounded-2xl transition-all">
                      <LogOut size={18} /> Sign Out
                   </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="flex flex-1 overflow-hidden relative">
          
          {/* Mobile sidebar overlay backdrop */}
          {sidebarOpen && (
            <div 
              className="fixed inset-0 bg-black/40 z-20 lg:hidden"
              onClick={() => setSidebarOpen(false)}
            />
          )}

          {/* Glass Sidebar */}
          <aside className={`
            fixed lg:relative inset-y-0 left-0 z-30
            w-72 bg-white flex flex-col border-r border-gray-100/50
            transition-transform duration-300 ease-in-out
            ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
            top-16 lg:top-0 h-[calc(100vh-4rem)] lg:h-auto
          `}>
             <div className="flex-1 overflow-y-auto px-4 py-6">
                <nav className="space-y-1">
                   <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] px-4 mb-4">Operations</p>
                    {navItems.map((item) => {
                      // Fix: If we are on /onboarding/generate, we shouldn't highlight /onboarding
                      const isActive = location.pathname === item.path || (
                        item.path !== '/dashboard' && 
                        item.path !== '/onboarding' && 
                        location.pathname.startsWith(item.path + '/')
                      );
                      return (
                        <Link
                          key={item.path}
                          to={item.path}
                          className={`group flex items-center px-4 py-3.5 rounded-2xl text-sm font-bold transition-all duration-300 ${
                            isActive 
                              ? 'bg-[#143E78] text-white shadow-xl shadow-blue-900/20 translate-x-1' 
                              : 'text-gray-500 hover:bg-gray-50 hover:text-[#143E78]'
                          }`}
                        >
                           <span className={`mr-4 transition-transform group-hover:scale-110 ${isActive ? 'text-blue-300' : 'text-gray-400'}`}>
                              {item.icon}
                           </span>
                           {item.label}
                        </Link>
                      );
                   })}
                </nav>
             </div>

             {/* Sidebar Info Card */}
             <div className="p-4 border-t border-gray-50">
                <div className="bg-gradient-to-br from-gray-900 to-[#1e293b] rounded-[24px] p-5 text-white relative overflow-hidden group">
                   <div className="absolute -right-4 -top-4 w-20 h-20 bg-blue-500/10 rounded-full blur-2xl group-hover:bg-blue-500/20 transition-all" />
                   <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-1">System Health</p>
                   <p className="text-sm font-bold mb-3 italic">"Standard Operations"</p>
                   <div className="flex items-center gap-1.5">
                      {[1,2,3,4,5].map(i => <div key={i} className="h-4 w-1 bg-blue-400/30 rounded-full overflow-hidden relative"><div className="absolute bottom-0 left-0 right-0 bg-blue-400 animate-pulse" style={{height: `${Math.random()*100}%`, animationDelay: `${i*200}ms`}} /></div>)}
                      <span className="text-[10px] font-black text-gray-400 ml-auto tracking-tighter">99.9% Uptime</span>
                   </div>
                </div>
             </div>
          </aside>

          {/* Main Stage */}
          <main className="flex-1 overflow-y-auto bg-[#F8FAFC] flex flex-col relative min-w-0">
             <div className="flex-shrink-0 px-4 sm:px-6 lg:px-8 pt-5 sm:pt-8 pb-4 flex items-center justify-between pointer-events-none sticky top-0 bg-[#F8FAFC]/80 backdrop-blur-sm z-10">
                <div>
                   <h2 className="text-[10px] font-black text-blue-500 uppercase tracking-[0.3em] mb-1">{currentRouteName}</h2>
                   <div className="h-1 w-12 bg-blue-500 rounded-full"></div>
                </div>
             </div>
             <div className="px-4 sm:px-6 lg:px-8 pb-8 flex-1 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <Outlet />
             </div>
          </main>

        </div>
      </div>
    </div>
  );
};

export default Layout;
