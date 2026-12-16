import { useEffect, useState } from "react";
import { HMApi } from "./api.js";
import { ResponseWithoutError, sendRequest } from "./request.js";

const cache = new Map<string, any>();

export default function useRequest<TState, TRequest extends HMApi.Request>(
    defaultState: TState,
    request: TRequest,
    transformResult: (res: ResponseWithoutError<TRequest>)=> TState,
    cacheKey: string,
    deps: React.DependencyList = []
) {
    const [state, setState] = useState<TState>(cache.get(cacheKey) || defaultState);

    useEffect(() => {
        // Create an abort controller so we can cancel the request on cleanup.
        const controller = new AbortController();
        const signal = controller.signal;

        setState(cache.get(cacheKey) || defaultState);

        (async () => {
            try {
                const res = await sendRequest(request, signal);          // pass the abort signal to your request helper
                if(!res || res.type == 'error') return;
                const newState = transformResult(res);
                cache.set(cacheKey, newState);
                setState(newState);
            } catch (err) {
                if ((err as any).name !== 'AbortError') {
                    console.error(err);
                }
            }
        })();

        return () => controller.abort();   // cleanup: cancel the request
    }, deps);

    return state;
}