"use client";
import { createContext, useContext } from "react";
import { cats } from "./model";
const Context = createContext<string[][]>([]);
type BrandInfo = Record<
  string,
  { total: number; logo: string | null; description: string | null }
>;
const Brands = createContext<BrandInfo>({});
export const useBrands = () => useContext(Brands);
export function Catalogue({
  value,
  brands,
  children,
}: {
  value: string[][];
  brands: BrandInfo;
  children: React.ReactNode;
}) {
  return (
    <Context.Provider value={value}>
      <Brands.Provider value={brands}>{children}</Brands.Provider>
    </Context.Provider>
  );
}
export function useCategories() {
  const entries = useContext(Context);
  return cats.map((cat, i) => ({ ...cat, name: entries[i] ?? cat.name }));
}
