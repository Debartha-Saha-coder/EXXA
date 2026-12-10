export default function Noise({ className }: { className?: string; [key: string]: unknown }) {
  return <div aria-hidden="true" className={className} />;
}
