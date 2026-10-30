import { useCallback, useEffect, useRef } from 'react';

/**
 * Returns a `schedule(fn, ms)` that runs at most one pending timeout per component:
 * scheduling again replaces the pending one, and unmounting cancels it (no setState after unmount).
 */
export function useTimeout() {
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => () => {
        if (timerRef.current) clearTimeout(timerRef.current);
    }, []);

    return useCallback((fn: () => void, ms: number) => {
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
            timerRef.current = null;
            fn();
        }, ms);
    }, []);
}
