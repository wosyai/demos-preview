// DOM projection only. These indexes identify browser codes, not flight actions.
const codes=["","KeyA","ArrowLeft","KeyD","ArrowRight","KeyW","ArrowUp","KeyS","ArrowDown",
 "ShiftLeft","ShiftRight","KeyX","KeyE","Space","KeyG","KeyK","KeyB","KeyR","KeyQ"];
export const browserKeyCode=event=>Math.max(0,codes.indexOf(event.code));
export const browserKeyModifiers=event=>+(event.altKey||event.ctrlKey||event.metaKey);
export const isElement=target=>target instanceof HTMLElement;
