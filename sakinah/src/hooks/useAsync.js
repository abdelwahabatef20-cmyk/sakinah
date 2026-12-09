import { useEffect, useState } from 'react';
/**
 * Runs an async loader and tracks loading/error state. Every page that reads
 * from a repository uses this instead of hand-rolled useEffect + useState.
 */
export function useAsync(loader, deps) {
    const [state, setState] = useState({ data: null, loading: true, error: null });
    useEffect(() => {
        let alive = true;
        setState({ data: null, loading: true, error: null });
        loader()
            .then((data) => {
            if (alive)
                setState({ data, loading: false, error: null });
        })
            .catch((error) => {
            if (alive)
                setState({ data: null, loading: false, error: error });
        });
        return () => {
            alive = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);
    return state;
}
