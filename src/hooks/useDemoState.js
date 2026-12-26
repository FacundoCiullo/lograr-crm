import { useEffect, useState } from "react";

const STORAGE_KEY = "cfl_demo_items_v1";

export function useDemoState(initialItems = []) {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : initialItems;
    } catch {
      return initialItems;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignorar errores de cuota en modo privado
    }
  }, [items]);

  const [query, setQuery] = useState("");
  const filteredItems = items.filter((item) =>
    item.title.toLowerCase().includes(query.toLowerCase())
  );

  return { items, setItems, query, setQuery, filteredItems };
}
