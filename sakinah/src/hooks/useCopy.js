import { useCallback, useEffect, useRef, useState } from 'react';
/** Copy text to the clipboard and expose a short-lived "copied" flag. */
export function useCopy(resetAfterMs = 1800) {
    const [copied, setCopied] = useState(false);
    const timer = useRef(null);
    useEffect(() => () => {
        if (timer.current)
            window.clearTimeout(timer.current);
    }, []);
    const copy = useCallback(async (text) => {
        try {
            await navigator.clipboard.writeText(text);
        }
        catch {
            /* clipboard blocked: nothing else to do */
        }
        setCopied(true);
        if (timer.current)
            window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopied(false), resetAfterMs);
    }, [resetAfterMs]);
    return { copied, copy };
}
