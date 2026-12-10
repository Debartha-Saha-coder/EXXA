export default function ShinyText({ text, className }: { text: string; className?: string; [key: string]: unknown }) {
  return <span className={className}>{text}</span>;
}
