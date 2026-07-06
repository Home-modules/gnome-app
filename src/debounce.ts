import { useRef, useEffect } from 'react';

/**
 * Returns a debounced version of `callback`.
 *
 * @param callback  The function to call after the debounce delay.
 * @param delay     Milliseconds to wait after the last call before invoking `callback`.
 */
export function useDebouncedCallback<T extends (...args: any[]) => void>(
    callback: T,
    delay = 300
): T {
    const timerRef = useRef<NodeJS.Timeout | undefined>(undefined);
    const savedCallback = useRef(callback);

    // Keep a ref to the latest version of the callback.
    useEffect(() => {
        savedCallback.current = callback;
    }, [callback]);

    const debounced = ((...args: Parameters<T>) => {
        if (timerRef.current !== undefined) {
            clearTimeout(timerRef.current);
        }
        timerRef.current = setTimeout(() => {
            // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
            savedCallback.current(...args);
        }, delay);
    }) as T;

    // Cleanup on unmount.
    useEffect(
        () => () => {
            if (timerRef.current !== undefined) {
                clearTimeout(timerRef.current);
            }
        },
        []
    );

    return debounced;
}
