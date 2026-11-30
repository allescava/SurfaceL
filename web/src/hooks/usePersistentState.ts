import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { load, save } from "../lib/storage";

/** useState that is saved to localStorage under `key`. */
export function usePersistentState<T>(key: string, initial: T): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => load(key, initial));
  useEffect(() => save(key, value), [key, value]);
  return [value, setValue];
}
