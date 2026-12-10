export default function CountUp({ to, prefix = '', suffix = '' }: { to: number; duration?: number; prefix?: string; suffix?: string }) {
  return <>{`${prefix}${to}${suffix}`}</>;
}
