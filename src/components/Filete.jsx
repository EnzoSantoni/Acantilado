// Filete: línea de 1px en color `filete`. Decorativo (role="presentation").
export default function Filete({ className = "" }) {
  return (
    <div
      role="presentation"
      className={`h-px w-full bg-filete ${className}`.trim()}
    />
  );
}
