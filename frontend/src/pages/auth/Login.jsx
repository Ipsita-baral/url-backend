import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { ShieldCheck, Heart, Zap, Globe } from 'lucide-react';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const result = await login(formData.email, formData.password);
      if (result.success) {
        toast.success('Access Granted. Workspace Unlocked.');
        navigate('/dashboard');
      } else {
        toast.error(result.message || 'Authentication Failed');
      }
    } catch (error) {
      toast.error('System Integrity Error: Authentication server unreachable');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4 relative overflow-hidden font-sans">
      
      {/* Background Aesthetic Elements */}
      <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-blue-600/10 rounded-full blur-[120px] -mr-96 -mt-96" />
      <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-indigo-600/10 rounded-full blur-[120px] -ml-72 -mb-72" />
      
      <div className="w-full max-w-[1200px] grid grid-cols-1 lg:grid-cols-2 bg-white/5 backdrop-blur-2xl rounded-[40px] border border-white/10 shadow-[0_0_100px_rgba(0,0,0,0.3)] overflow-hidden animate-in fade-in zoom-in-95 duration-700">
        
        {/* Left Side: Branding & Trust */}
        <div className="hidden lg:flex flex-col justify-between p-16 bg-gradient-to-br from-[#143E78] to-[#0f172a] relative">
           <div className="relative z-10">
              <div className="flex items-center gap-3 mb-12">
                 <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center backdrop-blur-md border border-white/10">
                    <ShieldCheck className="text-blue-400 w-6 h-6" />
                 </div>
                 <span className="text-2xl font-black text-white tracking-tighter">DOXEZ<span className="text-blue-400">.</span></span>
              </div>
              
              <h1 className="text-5xl font-black text-white leading-[1.1] mb-6 italic tracking-tight">
                Surgical Precision In <br /> <span className="text-blue-400 underline decoration-blue-400/30 underline-offset-8">Every Workflow.</span>
              </h1>
              <p className="text-blue-100/60 text-lg font-medium leading-relaxed max-w-md">
                 Integrated surgical management, financial transparency, and real-time patient lifecycle tracking.
              </p>
           </div>

           <div className="relative z-10 grid grid-cols-2 gap-8">
              <div>
                 <div className="flex items-center gap-2 text-blue-400 mb-2">
                    <Heart className="w-4 h-4 fill-blue-400/20" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Patient Focus</span>
                 </div>
                 <p className="text-white/80 text-sm font-bold">Data-driven outcomes for every case.</p>
              </div>
              <div>
                 <div className="flex items-center gap-2 text-blue-400 mb-2">
                    <Globe className="w-4 h-4" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Global Sync</span>
                 </div>
                 <p className="text-white/80 text-sm font-bold">Real-time hospital-to-doctor handoff.</p>
              </div>
           </div>

           {/* Decor */}
           <div className="absolute -bottom-20 -right-20 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl" />
        </div>

        {/* Right Side: Login Form */}
        <div className="p-10 sm:p-20 flex flex-col justify-center bg-white">
           <div className="mb-10 text-center lg:text-left">
              <div className="flex items-center gap-2 mb-2 justify-center lg:justify-start">
                 <Zap className="w-4 h-4 text-amber-500 fill-amber-500" />
                 <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em]">Identity Gateway</span>
              </div>
              <h2 className="text-4xl font-black text-[#143E78] tracking-tight mb-2">Welcome Back</h2>
              <p className="text-gray-400 font-medium italic">Authenticate to access your surgical workspace.</p>
           </div>

           <form className="space-y-6" onSubmit={handleSubmit}>
              <div className="space-y-2">
                 <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Institutional Email</label>
                 <input
                    type="email"
                    name="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full px-6 py-4 bg-gray-50 border-2 border-gray-50 rounded-2xl text-gray-900 font-bold focus:bg-white focus:border-blue-100 focus:outline-none transition-all placeholder:text-gray-300"
                    placeholder="name@doxez.com"
                 />
              </div>

              <div className="space-y-2">
                 <div className="flex items-center justify-between px-1">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Verification Password</label>
                    <button type="button" className="text-[10px] font-black text-blue-600 uppercase hover:underline">Forgot?</button>
                 </div>
                 <input
                    type="password"
                    name="password"
                    required
                    value={formData.password}
                    onChange={handleChange}
                    className="w-full px-6 py-4 bg-gray-50 border-2 border-gray-50 rounded-2xl text-gray-900 font-bold focus:bg-white focus:border-blue-100 focus:outline-none transition-all placeholder:text-gray-300"
                    placeholder="••••••••"
                 />
              </div>

              <button
                 type="submit"
                 disabled={loading}
                 className="w-full bg-[#143E78] text-white py-5 rounded-2xl font-black text-sm uppercase tracking-[0.2em] shadow-2xl shadow-blue-900/20 hover:bg-[#0f2c56] active:scale-95 transition-all disabled:opacity-50 mt-4 flex items-center justify-center gap-3"
              >
                 {loading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                 ) : (
                    <>Unlock Workspace <ShieldCheck className="w-4 h-4" /></>
                 )}
              </button>
           </form>

           <div className="mt-12 pt-8 border-t border-gray-100 text-center">
              <p className="text-gray-400 text-sm font-bold">
                 Secured by DOXEZ Bi-Layer Encryption.
              </p>
           </div>
        </div>

      </div>

      {/* Footer Text */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-center pointer-events-none">
         <p className="text-white/20 text-xs font-black uppercase tracking-[0.5em]">DOXEZ HEALTHTECH v2.0</p>
      </div>
    </div>
  );
};

export default Login;
