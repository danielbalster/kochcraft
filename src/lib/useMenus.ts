import { useCallback, useEffect, useState } from 'react';
import { deleteMenu, listMenus, putMenu as storeMenu } from './db';
import { normalizeMenuGuests } from './menus';
import type { Menu } from './types';

function sortMenus(menus: Menu[]): Menu[] {
  return [...menus].sort((a, b) => a.name.localeCompare(b.name, 'de') || a.id.localeCompare(b.id));
}

export function useMenus() {
  const [menus, setMenus] = useState<Menu[] | null>(null);

  useEffect(() => {
    let active = true;
    listMenus()
      .then((loaded) => {
        if (active) setMenus(sortMenus(loaded.map(normalizeMenuGuests)));
      })
      .catch(() => {
        if (active) setMenus([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const putMenu = useCallback((menu: Menu) => {
    setMenus((current) => {
      const list = current ?? [];
      const next = list.some((entry) => entry.id === menu.id)
        ? list.map((entry) => (entry.id === menu.id ? menu : entry))
        : [...list, menu];
      return sortMenus(next);
    });
    void storeMenu(menu);
  }, []);

  const removeMenu = useCallback((id: string) => {
    setMenus((current) => (current ?? []).filter((entry) => entry.id !== id));
    void deleteMenu(id);
  }, []);

  return { menus, loading: menus === null, putMenu, removeMenu };
}
