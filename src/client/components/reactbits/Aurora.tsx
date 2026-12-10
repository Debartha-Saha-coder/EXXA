export default function Aurora({ className }: { className?: string; [key: string]: unknown }) {
  return <div aria-hidden="true" className={className} style={{ width: '100%', height: '100%' }} />;
}
