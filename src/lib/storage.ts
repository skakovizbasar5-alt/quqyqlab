import { useCallback, useEffect, useState } from 'react';

const PREFIX = 'quqyqlab:';

export function readLS<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeLS<T>(key: string, value: T): boolean {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent('quqyqlab-store', { detail: key }));
    return true;
  } catch {
    window.dispatchEvent(
      new CustomEvent('quqyqlab-toast', {
        detail: { kind: 'error', text: 'Деректерді сақтау мүмкін болмады: браузер жады толы немесе жабық.' },
      }),
    );
    return false;
  }
}

/** localStorage-пен синхрондалатын күй. Бірнеше компонент бір кілтті қолданса, бәрі жаңарады. */
export function useStored<T>(key: string, fallback: T): [T, (v: T | ((p: T) => T)) => void] {
  const [val, setVal] = useState<T>(() => readLS(key, fallback));
  useEffect(() => {
    const h = (e: Event) => {
      if ((e as CustomEvent).detail === key) setVal(readLS(key, fallback));
    };
    window.addEventListener('quqyqlab-store', h);
    return () => window.removeEventListener('quqyqlab-store', h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const set = useCallback(
    (v: T | ((p: T) => T)) => {
      setVal((prev) => {
        const next = typeof v === 'function' ? (v as (p: T) => T)(prev) : v;
        writeLS(key, next);
        return next;
      });
    },
    [key],
  );
  return [val, set];
}

// ---------- Материалдар қоймасы ----------
export type MaterialType = 'lesson' | 'task' | 'ai' | 'test';

export interface Material<T = unknown> {
  id: string;
  type: MaterialType;
  title: string;
  topicId?: string;
  data: T;
  createdAt: number;
  updatedAt: number;
}

export const MATERIAL_LABELS: Record<MaterialType, string> = {
  lesson: 'Сабақ жоспары',
  task: 'Тапсырма',
  ai: 'AI жауабы',
  test: 'ҰБТ тест',
};

export const MATERIAL_ROUTES: Record<MaterialType, string> = {
  lesson: 'lesson',
  task: 'tasks',
  ai: 'ai',
  test: 'tests',
};

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

export function useMaterials() {
  const [all, setItems] = useStored<Material[]>('materials', []);
  // алынып тасталған бөлімдердің ескі материалдары көрсетілмейді
  const items = all.filter((m) => m.type in MATERIAL_LABELS);
  const save = useCallback(
    <T,>(m: { id?: string; type: MaterialType; title: string; topicId?: string; data: T }): Material<T> => {
      const now = Date.now();
      const prev = readLS<Material[]>('materials', []);
      const existing = m.id ? prev.find((x) => x.id === m.id) : undefined;
      const saved: Material<T> = {
        id: existing?.id ?? uid(),
        type: m.type,
        title: m.title || 'Атаусыз материал',
        topicId: m.topicId,
        data: m.data,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };
      setItems([saved as Material, ...prev.filter((x) => x.id !== saved.id)]);
      return saved;
    },
    [setItems],
  );
  const remove = useCallback((id: string) => setItems((p) => p.filter((x) => x.id !== id)), [setItems]);
  const duplicate = useCallback(
    (id: string) =>
      setItems((p) => {
        const src = p.find((x) => x.id === id);
        if (!src) return p;
        const now = Date.now();
        return [{ ...src, id: uid(), title: src.title + ' (көшірме)', createdAt: now, updatedAt: now }, ...p];
      }),
    [setItems],
  );
  return { items, save, remove, duplicate, setItems };
}

/** Сақталған материалды бөлімде ашу үшін уақытша «ашу сұранысы» */
export function requestOpen(m: Material) {
  writeLS('open-request', { id: m.id, type: m.type });
}
export function consumeOpen(type: MaterialType): Material | undefined {
  const req = readLS<{ id: string; type: MaterialType } | null>('open-request', null);
  if (!req || req.type !== type) return undefined;
  writeLS('open-request', null);
  return readLS<Material[]>('materials', []).find((m) => m.id === req.id);
}

export const fmtDate = (ts: number) =>
  new Date(ts).toLocaleString('kk-KZ', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
