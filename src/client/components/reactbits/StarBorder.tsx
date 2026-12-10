import type { ButtonHTMLAttributes, ReactNode } from 'react';
interface StarBorderProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  theme?: string;
  color?: string;
  trailColor?: string;
  radius?: number;
  duration?: number;
  thickness?: number;
  glow?: number;
  backgroundColor?: string;
  textColor?: string;
  borderColor?: string;
}
export default function StarBorder({ children, className, theme: _theme, color: _color, trailColor: _trail, radius: _radius, duration: _duration, thickness: _thickness, glow: _glow, backgroundColor, textColor, borderColor, ...props }: StarBorderProps) {
  return <button type="button" className={`inline-flex items-center justify-center gap-2 rounded-full ${className ?? ''}`} style={{ backgroundColor, color: textColor, borderColor }} {...props}>{children}</button>;
}
