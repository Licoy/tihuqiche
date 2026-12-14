import type { Prefs } from './config.ts'
import type { RideRecord } from './run.ts'

export function openSaves() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('pelican-ride', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('ride')
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
    req.onblocked = () => reject(Error('Another window is blocking local storage'))
  })
}
type Entries = { preferences: Prefs; records: RideRecord[] }
export function get<K extends keyof Entries>(db: IDBDatabase, key: K) {
  return new Promise<Entries[K] | undefined>((resolve, reject) => {
    const req = db.transaction('ride').objectStore('ride').get(key)
    req.onerror = () => reject(req.error)
    req.onsuccess = () => resolve(req.result)
  })
}
export function put<K extends keyof Entries>(db: IDBDatabase, key: K, value: Entries[K]) {
  return new Promise<void>((resolve, reject) => {
    const txn = db.transaction('ride', 'readwrite')
    txn.objectStore('ride').put(JSON.parse(JSON.stringify(value)), key)
    txn.oncomplete = () => resolve()
    txn.onabort = () => reject(txn.error)
  })
}
