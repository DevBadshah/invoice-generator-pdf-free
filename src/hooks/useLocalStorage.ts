import { useState, useEffect, useCallback } from 'react';
import { isLocalStorageAvailable } from '../lib/storage';

export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  options?: {
    serialize?: (value: T) => string;
    deserialize?: (value: string) => T;
  }
) {
  const serialize = options?.serialize || JSON.stringify;
  const deserialize = options?.deserialize || JSON.parse;

  const [storedValue, setStoredValue] = useState<T>(() => {
    if (!isLocalStorageAvailable()) {
      return initialValue;
    }

    try {
      const item = window.localStorage.getItem(key);
      return item ? deserialize(item) : initialValue;
    } catch (error) {
      console.error(`Error reading localStorage key "${key}":`, error);
      return initialValue;
    }
  });

  const setValue = useCallback((value: T | ((val: T) => T)) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);

      if (isLocalStorageAvailable()) {
        window.localStorage.setItem(key, serialize(valueToStore));
      }
    } catch (error) {
      console.error(`Error setting localStorage key "${key}":`, error);
    }
  }, [key, storedValue, serialize]);

  const removeValue = useCallback(() => {
    try {
      setStoredValue(initialValue);
      if (isLocalStorageAvailable()) {
        window.localStorage.removeItem(key);
      }
    } catch (error) {
      console.error(`Error removing localStorage key "${key}":`, error);
    }
  }, [key, initialValue]);

  // Listen for changes to localStorage
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === key && e.newValue !== null) {
        try {
          setStoredValue(deserialize(e.newValue));
        } catch (error) {
          console.error(`Error parsing localStorage change for key "${key}":`, error);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [key, deserialize]);

  return [storedValue, setValue, removeValue] as const;
}

export function useLocalStorageState<T>(
  key: string,
  initialValue: T
) {
  const [value, setValue] = useState<T>(initialValue);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    if (!isLocalStorageAvailable()) {
      setIsLoaded(true);
      return;
    }

    try {
      const item = window.localStorage.getItem(key);
      if (item) {
        setValue(JSON.parse(item));
      }
    } catch (error) {
      console.error(`Error reading localStorage key "${key}":`, error);
    } finally {
      setIsLoaded(true);
    }
  }, [key]);

  const setStoredValue = useCallback((newValue: T | ((val: T) => T)) => {
    try {
      const valueToStore = newValue instanceof Function ? newValue(value) : newValue;
      setValue(valueToStore);
      
      if (isLocalStorageAvailable()) {
        window.localStorage.setItem(key, JSON.stringify(valueToStore));
      }
    } catch (error) {
      console.error(`Error setting localStorage key "${key}":`, error);
    }
  }, [key, value]);

  const removeStoredValue = useCallback(() => {
    try {
      setValue(initialValue);
      if (isLocalStorageAvailable()) {
        window.localStorage.removeItem(key);
      }
    } catch (error) {
      console.error(`Error removing localStorage key "${key}":`, error);
    }
  }, [key, initialValue]);

  return [value, setStoredValue, removeStoredValue, isLoaded] as const;
}

export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

export function useClientStorage<T>(
  storageKey: string,
  initialValue: T
) {
  const [value, setValue] = useState<T>(initialValue);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadValue = async () => {
      try {
        setIsLoading(true);
        setError(null);

        if (typeof window !== 'undefined' && 'localStorage' in window) {
          const storedValue = window.localStorage.getItem(storageKey);
          if (storedValue) {
            const parsedValue = JSON.parse(storedValue);
            setValue(parsedValue);
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load from storage');
        console.error(`Storage error for key "${storageKey}":`, err);
      } finally {
        setIsLoading(false);
      }
    };

    loadValue();
  }, [storageKey]);

  const saveValue = useCallback((newValue: T) => {
    try {
      setValue(newValue);
      setError(null);

      if (typeof window !== 'undefined' && 'localStorage' in window) {
        window.localStorage.setItem(storageKey, JSON.stringify(newValue));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save to storage');
      console.error(`Storage save error for key "${storageKey}":`, err);
    }
  }, [storageKey]);

  const removeValue = useCallback(() => {
    try {
      setValue(initialValue);
      setError(null);

      if (typeof window !== 'undefined' && 'localStorage' in window) {
        window.localStorage.removeItem(storageKey);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove from storage');
      console.error(`Storage remove error for key "${storageKey}":`, err);
    }
  }, [storageKey, initialValue]);

  return {
    value,
    setValue: saveValue,
    removeValue,
    isLoading,
    error,
    isSuccess: !isLoading && !error
  };
}

export function useStorageSync<T>(
  key: string,
  initialValue: T,
  syncAcrossTabs: boolean = true
) {
  const [value, setValue] = useLocalStorage(key, initialValue);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const syncValue = useCallback((newValue: T) => {
    setValue(newValue);
    setLastUpdated(new Date());

    if (syncAcrossTabs) {
      // Broadcast change to other tabs
      const channel = new BroadcastChannel(`storage_sync_${key}`);
      channel.postMessage({
        type: 'STORAGE_UPDATE',
        key,
        value: newValue,
        timestamp: Date.now()
      });
      channel.close();
    }
  }, [key, setValue, syncAcrossTabs]);

  useEffect(() => {
    if (!syncAcrossTabs) return;

    const channel = new BroadcastChannel(`storage_sync_${key}`);
    
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === 'STORAGE_UPDATE' && event.data.key === key) {
        setValue(event.data.value);
        setLastUpdated(new Date(event.data.timestamp));
      }
    };

    channel.addEventListener('message', handleMessage);
    
    return () => {
      channel.removeEventListener('message', handleMessage);
      channel.close();
    };
  }, [key, setValue, syncAcrossTabs]);

  return {
    value,
    setValue: syncValue,
    lastUpdated
  };
}
