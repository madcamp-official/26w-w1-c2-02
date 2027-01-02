export type InstallEvent = Event & { prompt: () => Promise<unknown> };

let current: InstallEvent | null = null;
const listeners = new Set<() => void>();

export const getInstallEvent = () => current;
export function setInstallEvent(event: InstallEvent | null) {
  current = event;
  listeners.forEach((listener) => listener());
}
export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    setInstallEvent(event as InstallEvent);
  });
}