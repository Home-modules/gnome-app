import { useCallback, useState } from "react";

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