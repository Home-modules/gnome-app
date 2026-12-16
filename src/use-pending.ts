import { useCallback, useState } from "react";

/**
 * Tracks whether promises are pending.
 * 
 * Returns:
 * 1. `pending`: Whether any promise is pending.
 * 2. `track`: A function that tracks a promise, and returns that same promise.
 */
export function usePending(): [boolean, <T>(promise: Promise<T>) => Promise<T>] {
    const [count, setCount] = useState(0);

    const track = useCallback(<T,>(promise: Promise<T>) => {
        setCount(c => c + 1);
        promise.then(
            () => setCount(c => c - 1),
            () => setCount(c => c - 1)
        );
        return promise;
    }, []);

    return [count > 0, track];
}
