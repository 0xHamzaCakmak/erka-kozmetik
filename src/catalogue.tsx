"use client";
import { createContext, useContext } from "react";
import { cats } from "./model";
const Context = createContext<string[][]>([]);
export function Catalogue({
  value,
  children,
}: {
  value: string[][];
  children: React.ReactNode;
}) {
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useCategories() {
  const entries = useContext(Context);
  return cats.map((cat, i) => ({ ...cat, name: entries[i] ?? cat.name }));
}
