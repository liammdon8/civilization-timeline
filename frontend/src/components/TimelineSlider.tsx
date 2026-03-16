import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAppStore } from '../store';

export default function TimelineSlider({ onYearSettle }: { onYearSettle: (year: number) => void }) {
    const { currentYear, setCurrentYear } = useAppStore();
    const [sliderValue, setSliderValue] = useState(currentYear);

    // Debounce logic to prevent API spamming
    useEffect(() => {
        const timer = setTimeout(() => {
            if (sliderValue !== currentYear) {
                setCurrentYear(sliderValue);
                onYearSettle(sliderValue);
            }
        }, 600);
        return () => clearTimeout(timer);
    }, [sliderValue, currentYear, setCurrentYear, onYearSettle]);

    return (
        <div className="w-full max-w-2xl mx-auto py-10 relative z-10">
            <div className="flex justify-between items-center text-[#d4af37] font-mono text-xl mb-4">
                <span>-2000 BC</span>
                <motion.div 
                    key={sliderValue}
                    initial={{ scale: 1.2, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="text-4xl font-bold font-serif tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-amber-600 glass-glow p-2"
                >
                    {sliderValue < 0 ? `${Math.abs(sliderValue)} BC` : `AD ${sliderValue}`}
                </motion.div>
                <span>2024 AD</span>
            </div>
            
            <input 
                type="range"
                min="-2000"
                max="2024"
                step="1"
                value={sliderValue}
                onChange={(e) => setSliderValue(parseInt(e.target.value))}
                className="w-full h-2 bg-gray-800 rounded-lg appearance-none cursor-pointer slider-thumb-gold"
                style={{
                    background: `linear-gradient(to right, #d4af37 0%, #d4af37 ${(sliderValue + 2000) / 40.24}%, #1f2937 ${(sliderValue + 2000) / 40.24}%, #1f2937 100%)`
                }}
            />
            <p className="text-center text-gray-500 text-xs mt-3 tracking-widest uppercase">Slide to traverse timelines</p>
        </div>
    );
}
