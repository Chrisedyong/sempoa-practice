import { useEffect, useState } from "react";

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

// `load` turns saved data into state, and `pack` picks the part of the state worth saving.
export default function usePersistentState(key, load, pack) {
  const [value, setValue] = useState(() => load(read(key)));

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(pack(value)));
    } catch {
      // Storage can be blocked or full. Everything still works, it just is not saved.
    }
  }, [key, pack, value]);

  return [value, setValue];
}
