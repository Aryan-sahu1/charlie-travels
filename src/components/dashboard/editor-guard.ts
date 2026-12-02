"use client";
import { createContext, useContext, useEffect, type Dispatch, type SetStateAction } from "react";
export const GuardContext = createContext<Dispatch<
  SetStateAction<{ dirty: boolean; busy: boolean }>
> | null>(null);
export function useEditorGuard(dirty: boolean, busy: boolean) {
  const setGuard = useContext(GuardContext);
  useEffect(() => {
    setGuard?.({ dirty, busy });
    return () => setGuard?.({ dirty: false, busy: false });
  }, [dirty, busy, setGuard]);
}
