import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'NaukriQ admin',
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-[#F5F3ED] text-[#171717]">{children}</div>;
}
