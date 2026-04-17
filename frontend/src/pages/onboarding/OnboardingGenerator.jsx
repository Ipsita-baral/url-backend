import { useState } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { Link2, Copy, Send, CheckCircle2, UserPlus, ShieldCheck } from 'lucide-react';

const OnboardingGenerator = () => {
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        role: 'doctor',
        email: '',
        firstName: '',
        lastName: '',
        phone: '',
        alternativePhone: ''
    });
    const [generatedLink, setGeneratedLink] = useState(null);

    const handleGenerate = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const response = await api.post('/onboarding/generate-link', formData);
            if (response.data.success) {
                setGeneratedLink(response.data.data.link);
                toast.success('Onboarding link generated!');
            }
        } catch (err) {
            toast.error(err.response?.data?.message || 'Generation failed');
        } finally {
            setLoading(false);
        }
    };

    const copyToClipboard = () => {
        navigator.clipboard.writeText(generatedLink);
        toast.success('Link copied to clipboard!');
    };

    return (
        <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-white rounded-[40px] shadow-2xl shadow-blue-900/10 border border-gray-100 overflow-hidden">
                <div className="bg-[#143E78] p-10 text-white relative">
                    <div className="relative z-10">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-md border border-white/10">
                                <UserPlus className="w-6 h-6 text-blue-300" />
                            </div>
                            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-200">Expansion Engine</span>
                        </div>
                        <h1 className="text-4xl font-black tracking-tight mb-2">Invite New Partners</h1>
                        <p className="text-blue-100/70 font-medium max-w-xl">Generate a secure onboarding gateway for surgeons, hospitals, or marketing agents to join the DOXEZ ecosystem.</p>
                    </div>
                    
                    {/* Background decor */}
                    <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-20 -mt-20"></div>
                </div>

                <div className="p-10">
                    <form onSubmit={handleGenerate} className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest px-1">Partner Category</label>
                            <select 
                                className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-5 py-4 font-bold text-gray-700 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all appearance-none cursor-pointer"
                                value={formData.role}
                                onChange={(e) => setFormData({...formData, role: e.target.value})}
                            >
                                <option value="doctor">Surgeon / Specialist</option>
                                <option value="hospital">Medical Center / Hospital</option>
                                <option value="marketing_agent">Marketing Agent / Partner</option>
                            </select>
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest px-1">Primary Email</label>
                            <input 
                                type="email"
                                required
                                placeholder="partner@example.com"
                                className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-5 py-4 font-bold text-gray-700 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all"
                                value={formData.email}
                                onChange={(e) => setFormData({...formData, email: e.target.value})}
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest px-1">First Name (Optional)</label>
                            <input 
                                type="text"
                                placeholder="Candidate First Name"
                                className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-5 py-4 font-bold text-gray-700 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all"
                                value={formData.firstName}
                                onChange={(e) => setFormData({...formData, firstName: e.target.value})}
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest px-1">Last Name</label>
                            <input 
                                type="text"
                                placeholder="Candidate Surname"
                                className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-5 py-4 font-bold text-gray-700 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all"
                                value={formData.lastName}
                                onChange={(e) => setFormData({...formData, lastName: e.target.value})}
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest px-1">Primary Phone</label>
                            <input 
                                type="text"
                                placeholder="10-digit mobile"
                                className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-5 py-4 font-bold text-gray-700 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all"
                                value={formData.phone}
                                onChange={(e) => setFormData({...formData, phone: e.target.value})}
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest px-1">Alternative Phone (WhatsApp)</label>
                            <input 
                                type="text"
                                placeholder="Secondary contact"
                                className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-5 py-4 font-bold text-gray-700 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all"
                                value={formData.alternativePhone}
                                onChange={(e) => setFormData({...formData, alternativePhone: e.target.value})}
                            />
                        </div>

                        <div className="md:col-span-2 pt-4">
                            <button 
                                type="submit"
                                disabled={loading}
                                className="w-full bg-[#143E78] hover:bg-blue-800 text-white font-black py-5 rounded-2xl flex items-center justify-center gap-3 shadow-xl shadow-blue-900/10 hover:-translate-y-1 transition-all disabled:opacity-50"
                            >
                                <Link2 className="w-5 h-5" />
                                {loading ? 'GENERATING SECURE LINK...' : 'GENERATE ENROLLMENT GATEWAY'}
                            </button>
                        </div>
                    </form>

                    {generatedLink && (
                        <div className="mt-10 p-8 bg-blue-50 rounded-[32px] border border-blue-100 animate-in zoom-in-95 duration-500">
                            <div className="flex items-center gap-2 mb-4">
                                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                                <span className="text-[10px] font-black uppercase text-emerald-600 tracking-[0.2em]">Live Secure URL</span>
                            </div>
                            <div className="flex flex-col md:flex-row gap-4 items-center">
                                <div className="flex-1 bg-white border border-blue-100 rounded-2xl px-6 py-4 font-mono text-sm text-blue-900 overflow-x-auto w-full">
                                    {generatedLink}
                                </div>
                                <div className="flex gap-2 w-full md:w-auto">
                                    <button 
                                        onClick={copyToClipboard}
                                        className="flex-1 md:flex-none bg-white hover:bg-blue-100 text-[#143E78] border border-blue-200 font-bold px-6 py-4 rounded-2xl flex items-center justify-center gap-2 transition-all"
                                    >
                                        <Copy className="w-4 h-4" /> Copy
                                    </button>
                                    <button 
                                        disabled={loading}
                                        className="flex-1 md:flex-none bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-6 py-4 rounded-2xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50"
                                        onClick={async () => {
                                            setLoading(true);
                                            try {
                                                await api.post('/onboarding/resend-link', { email: formData.email });
                                                toast.success('Dispatched via Cloud');
                                            } catch (err) {
                                                toast.error('Dispatch failed');
                                            } finally {
                                                setLoading(false);
                                            }
                                        }}
                                    >
                                        <Send className="w-4 h-4" /> {loading ? 'Sending...' : 'Send via Cloud'}
                                    </button>
                                </div>
                            </div>
                            <p className="mt-4 text-[10px] text-gray-400 font-bold italic text-center underline decoration-blue-100 underline-offset-4">This link will allow the candidate to submit their credentials for review.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default OnboardingGenerator;
