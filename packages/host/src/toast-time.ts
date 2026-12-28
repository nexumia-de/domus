// How long a toast stays, in every app: the web frame's toaster (src/frame/toaster.ts) and the
// native apps' (packages/gjs) read it from here, so the two cannot drift apart. Here and not in
// the frame, because the native apps have no DOM.

/** Milliseconds: a plain toast, and one with an action (a hand needs longer to reach it). */
export const TOAST_MS = { plain: 5000, action: 8000 } as const;
