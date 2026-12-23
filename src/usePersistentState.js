import { useEffect, useState } from "react";

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

export default function usePersistentState(key, clean) {
  const [value, setValue] = useState(() => clean(read(key)));

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage can be blocked or full. Practice still works, it just is not saved.
    }
  }, [key, value]);

  return [value, setValue];
}
