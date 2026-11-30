const KIND = 'wosy.orbital.entry.v1';

export function requestsWosy(search) {
    const q = new URLSearchParams(search);
    return q.get('entry') !== 'orbital' && q.get('suit') !== 'procedural';
}

// Browser notifications only; running or failed is decided by the flight session.
export function publishEntry(win, phase, reason) {
    if (win.parent !== win) win.parent.postMessage({kind: KIND,phase,...(reason ? {reason} : {})},win.location.origin);
    win.dispatchEvent(new win.CustomEvent(KIND,{detail:phase}));
}
