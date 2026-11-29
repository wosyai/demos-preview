const KIND = 'wosy.orbital.entry.v1';

// The versioned Wosy route starts branded by default. Legacy escape hatches remain.
// The host must call rendered() only after submitting the first active frame.
export function requestsWosy(search) {
    const q = new URLSearchParams(search);
    return q.get('entry') !== 'orbital' && q.get('suit') !== 'procedural';
}

export function createGameEntry(win, announce = (phase, reason) => {
    if (win.parent !== win) win.parent.postMessage({kind: KIND, phase, ...(reason ? {reason} : {})}, win.location.origin);
    win.dispatchEvent(new win.CustomEvent(KIND, {detail: phase}));
}) {
    const requested = requestsWosy(win.location.search);
    let state = requested ? 'ready' : 'disabled';

    return {
        start(enter) {
            if (state !== 'ready') return false;
            state = 'awaiting-frame';
            try {
                enter(1);
            } catch (error) {
                this.failed();
                throw error;
            }
            return true;
        },
        rendered() {
            if (state !== 'awaiting-frame') return false;
            state = 'running';
            announce('running');
            return true;
        },
        failed(reason) {
            if (state !== 'ready' && state !== 'awaiting-frame') return false;
            state = 'error';
            announce('error', reason);
            return true;
        }
    };
}
