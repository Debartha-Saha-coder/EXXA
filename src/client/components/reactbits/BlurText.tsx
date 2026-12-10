import type { ElementType, ReactNode } from 'react';

export default function BlurText({
  as: Tag = 'span',
  text,
  children,
  className,
}: {
  as?: ElementType;
  text?: string;
  children?: ReactNode;
  className?: string;
  [key: string]: unknown;
}) {
  return <Tag className={className}>{text ?? children}</Tag>;
}