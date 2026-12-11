// Captured job descriptions can be long, so they live in IndexedDB rather than the small
// localStorage quota that the tracker itself depends on.
export const legacyDescriptionKey = (id: string) => `eurocareer.job-description.${id}`;
export const maxDescriptionLength = 60000;

export type DescriptionBackend = {
  get(id: string): Promise<string | undefined>;
  set(id: string, text: string): Promise<void>;
  delete(id: string): Promise<void>;
  entries(): Promise<[string, string][]>;
};

type LegacyStore = Pick<Storage, 'getItem' | 'removeItem'>;

function request<T>(open: () => IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    const pending = open();
    pending.onsuccess = () => resolve(pending.result);
    pending.onerror = () => reject(pending.error);
  });
}

let database: Promise<IDBDatabase> | null = null;

function openDatabase() {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const opening = indexedDB.open('eurocareer', 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore('job-descriptions');
    opening.onsuccess = () => resolve(opening.result);
    opening.onerror = () => {
      database = null;
      reject(opening.error);
    };
  });
  return database;
}

async function store(mode: IDBTransactionMode) {
  return (await openDatabase()).transaction('job-descriptions', mode).objectStore('job-descriptions');
}

export const indexedDescriptions: DescriptionBackend = {
  async get(id) {
    const objects = await store('readonly');
    const value: unknown = await request(() => objects.get(id));
    return typeof value === 'string' ? value : undefined;
  },
  async set(id, text) {
    const objects = await store('readwrite');
    await request(() => objects.put(text, id));
  },
  async delete(id) {
    const objects = await store('readwrite');
    await request(() => objects.delete(id));
  },
  async entries() {
    const objects = await store('readonly');
    const [keys, values] = await Promise.all([request(() => objects.getAllKeys()), request(() => objects.getAll())]);
    return keys.flatMap((key, index): [string, string][] =>
      typeof key === 'string' && typeof values[index] === 'string' ? [[key, values[index]]] : []);
  },
};

export async function readDescription(id: string, backend: DescriptionBackend = indexedDescriptions, legacy: LegacyStore = localStorage) {
  const saved = await backend.get(id);
  if (typeof saved === 'string') return saved;
  const old = legacy.getItem(legacyDescriptionKey(id));
  if (!old) return '';
  await backend.set(id, old);
  legacy.removeItem(legacyDescriptionKey(id));
  return old;
}

export function saveDescription(id: string, text: string, backend: DescriptionBackend = indexedDescriptions) {
  return backend.set(id, text.trim().slice(0, maxDescriptionLength));
}

export async function deleteDescription(id: string, backend: DescriptionBackend = indexedDescriptions, legacy: LegacyStore = localStorage) {
  await backend.delete(id);
  legacy.removeItem(legacyDescriptionKey(id));
}
