import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useAppStore } from '../store';
import { MapPin, User, ArrowRight } from 'lucide-react';

export default function UserForm() {
    const { setHometown, setAge, setHasEntered } = useAppStore();
    const [localHometown, setLocalHometown] = useState('');
    const [localAge, setLocalAge] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (localHometown && localAge) {
            setHometown(localHometown);
            setAge(parseInt(localAge));
            setHasEntered(true);
        }
    };

    return (
        <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-md mx-auto glassmorphism rounded-2xl p-8 border border-white/10"
        >
            <h1 className="text-4xl font-serif text-center mb-2 font-bold tracking-widest text-[#d4af37]">时空档案</h1>
            <p className="text-center text-gray-400 mb-8 font-light tracking-wide text-sm">双文明同时代镜像生成</p>

            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <MapPin className="h-5 w-5 text-[#d4af37]/60" />
                    </div>
                    <input
                        type="text"
                        required
                        className="block w-full pl-10 pr-3 py-3 border border-white/20 rounded-xl bg-white/5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#d4af37]/50 focus:border-transparent transition-all"
                        placeholder="你所在的城市/家乡 (如：鹤岗)"
                        value={localHometown}
                        onChange={(e) => setLocalHometown(e.target.value)}
                    />
                </div>

                <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <User className="h-5 w-5 text-[#d4af37]/60" />
                    </div>
                    <input
                        type="number"
                        required
                        min="1"
                        max="120"
                        className="block w-full pl-10 pr-3 py-3 border border-white/20 rounded-xl bg-white/5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#d4af37]/50 focus:border-transparent transition-all"
                        placeholder="你的年龄 (如：31)"
                        value={localAge}
                        onChange={(e) => setLocalAge(e.target.value)}
                    />
                </div>

                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-xl text-black bg-[#d4af37] hover:bg-[#e5c158] font-semibold focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#d4af37] transition-all"
                >
                    穿越时间轴
                    <ArrowRight className="ml-2 h-5 w-5" />
                </motion.button>
            </form>
        </motion.div>
    );
}
