import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface IdentityProps {
    side: 'east' | 'west';
    title: string;
    description: string;
    isLoading: boolean;
}

export default function IdentityCard({ side, title, description, isLoading }: IdentityProps) {
    const isEast = side === 'east';

    return (
        <motion.div 
            layout
            className={`flex flex-col relative w-full md:w-1/2 p-6 rounded-2xl border ${isEast ? 'border-red-900/30' : 'border-blue-900/30'} glassmorphism ${isEast ? 'shadow-[0_0_20px_rgba(200,0,0,0.1)]' : 'shadow-[0_0_20px_rgba(0,0,200,0.1)]'}`}
        >
            <div className="flex items-center mb-4 space-x-2">
                <span className={`w-3 h-3 rounded-full animate-pulse ${isEast ? 'bg-red-500' : 'bg-blue-400'}`}></span>
                <h3 className="text-xl font-serif text-[#d4af37] tracking-wider">{title}</h3>
            </div>

            <div className="flex-1 relative min-h-[120px]">
                <AnimatePresence mode="wait">
                    {isLoading ? (
                        <motion.div
                            key="loading"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 flex items-center justify-center"
                        >
                            <span className="text-sm text-gray-500 tracking-widest animate-pulse font-mono">
                                [ DECRYPTING CHRONICLE... ]
                            </span>
                        </motion.div>
                    ) : (
                        <motion.p
                            key="content"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="text-gray-200 leading-relaxed font-serif text-lg text-justify"
                        >
                            {description}
                        </motion.p>
                    )}
                </AnimatePresence>
            </div>
        </motion.div>
    );
}
