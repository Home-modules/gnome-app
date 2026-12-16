import { useDebugValue, useEffect, useState } from 'react';

export default function createGlobalState<T>(initial: T) {
    let value: T = initial; 
    const listeners = new Set<(val: T) => void>();

    function set(newValue: T) {
        if (newValue !== value) { // only notify on real change
            value = newValue;
            for (const fn of listeners) fn(newValue);
        }
    }

    function get() {
        return value;
    }

    function use(): [T, typeof set] {
        // useDebugValue(value);
        const [state, setState] = useState(value);   // initial value

        useEffect(() => {
            /* subscribe when component mounts – the callback just updates local state */
            const fn = (s: T) => setState(s);
            listeners.add(fn);

            return () => {listeners.delete(fn);} // cleanup on unmount
        }, []);
        return [state, set];   // expose current value & setter
    }

    return {set, get, use, listeners};
}