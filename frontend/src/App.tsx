import React, { useState } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from './store';
import UserForm from './components/UserForm';
import TimelineSlider from './components/TimelineSlider';
import IdentityCard from './components/IdentityCard';

function App() {
    const { hasEntered, hometown, age } = useAppStore();
    const [eastDesc, setEastDesc] = useState('...');
    const [westDesc, setWestDesc] = useState('...');
    const [isLoading, setIsLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    const fetchIdentity = async (year: number) => {
        setIsLoading(true);
        setErrorMsg('');
        try {
            const res = await axios.post('http://localhost:3000/api/generate', {
                hometown,
                age,
                year
            });
            setEastDesc(res.data.eastIdentity || '未找到记录');
            setWestDesc(res.data.westIdentity || '未找到记录');
        } catch (err: any) {
            setErrorMsg(err.response?.data?.error || '时空扭曲，加载失败');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#0a0a0c] text-white flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans">
            {/* Background elements */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.05)_0%,transparent_70%)] pointer-events-none" />
            <motion.div 
                className="absolute text-[20vw] font-black text-white/[0.02] tracking-tighter select-none z-0"
                animate={{ x: [-20, 20, -20] }}
                transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
            >
                CHRONICLE
            </motion.div>

            <AnimatePresence mode="wait">
                {!hasEntered ? (
                    <motion.div
                        key="form"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, y: -50, filter: 'blur(10px)' }}
                        className="z-10 w-full"
                    >
                        <UserForm />
                    </motion.div>
                ) : (
                    <motion.div
                        key="main"
                        initial={{ opacity: 0, y: 50 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="z-10 w-full max-w-5xl flex flex-col gap-8"
                    >
                        <div className="text-center">
                            <h2 className="text-3xl font-serif text-[#d4af37] mb-2">时空坐标已确立</h2>
                            <p className="text-gray-400">观测者：{age}岁的{hometown}人</p>
                        </div>

                        <TimelineSlider onYearSettle={fetchIdentity} />

                        {errorMsg && (
                            <div className="text-red-400 text-center border border-red-500/20 bg-red-500/10 py-2 px-4 rounded-lg backdrop-blur-sm self-center">
                                {errorMsg}
                            </div>
                        )}

                        <div className="flex flex-col md:flex-row gap-6 w-full justify-center">
                            <IdentityCard 
                                side="east" 
                                title="中华文明 (East)" 
                                description={eastDesc} 
                                isLoading={isLoading} 
                            />
                            <div className="hidden md:flex w-px bg-gradient-to-b from-transparent via-[#d4af37]/50 to-transparent mx-4 self-stretch" />
                            <IdentityCard 
                                side="west" 
                                title="西方文明 (West)" 
                                description={westDesc} 
                                isLoading={isLoading} 
                            />
                        </div>

                        <div className="text-center mt-8">
                            <button
                                onClick={() => window.location.reload()}
                                className="text-gray-500 hover:text-gray-300 text-sm tracking-widest uppercase transition-colors"
                            >
                                重置坐标 / REBOOT
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

export default App;
