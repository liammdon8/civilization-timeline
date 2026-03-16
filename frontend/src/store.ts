import { create } from 'zustand';

interface AppState {
    hometown: string;
    age: number | null;
    currentYear: number;
    hasEntered: boolean;
    setHometown: (v: string) => void;
    setAge: (v: number | null) => void;
    setCurrentYear: (v: number) => void;
    setHasEntered: (v: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
    hometown: '',
    age: null,
    currentYear: 1616,
    hasEntered: false,
    setHometown: (v) => set({ hometown: v }),
    setAge: (v) => set({ age: v }),
    setCurrentYear: (v) => set({ currentYear: v }),
    setHasEntered: (v) => set({ hasEntered: v }),
}));
