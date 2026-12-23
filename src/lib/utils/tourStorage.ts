const storageKey = 'inforiver-config-converter:tour';
const completedValue = 'completed';

export function isTourCompleted(): boolean {
  try {
    return localStorage.getItem(storageKey) === completedValue;
  } catch {
    return false;
  }
}

export function markTourCompleted(): void {
  try {
    localStorage.setItem(storageKey, completedValue);
  } catch {
    // Storage can be unavailable (private mode, quota); the tour will simply show again next time.
  }
}
