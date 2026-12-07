import { useEffect, useRef } from 'react';
import { useFocusContext } from './FocusProvider';

/** Registers an element with the focus engine. Returns a ref and whether it has focus. */
export function useFocusable<T extends HTMLElement>(id: string, onSelect?: () => void) {
  const ref = useRef<T>(null);
  const { focusedId, register } = useFocusContext();
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;

  useEffect(() => {
    if (!ref.current) return;
    return register(id, ref.current, () => selectRef.current?.());
  }, [id, register]);

  return { ref, focused: focusedId === id };
}
