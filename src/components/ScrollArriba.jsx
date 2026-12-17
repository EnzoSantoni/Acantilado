import { useEffect } from "react";
import { useLocation } from "react-router";

// Al cambiar de página la vista arranca arriba. Si hay hash (/#calle), la página se ocupa.
export default function ScrollArriba() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}
