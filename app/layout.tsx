import type { Metadata, Viewport } from 'next';
import './globals.css';
import SiteBranding from '@/components/SiteBranding';

export const metadata: Metadata = {
  title: { default: 'ATLANTIS NETWORK | Un mundo por descubrir', template: '%s | ATLANTIS NETWORK' },
  description: 'Descubre Atlantis Network: aventura Minecraft, modalidades, guías oficiales y una comunidad que crece contigo.',
  applicationName: 'Atlantis Network',
  keywords: ['Atlantis Network', 'Minecraft', 'Survival', 'Java', 'Bedrock', 'Minecraft español'],
  icons: { icon: '/icon.svg', shortcut: '/icon.svg' },
  openGraph: { title: 'ATLANTIS NETWORK', description: 'Un mundo por descubrir.', type: 'website' },
};
export const viewport: Viewport = { themeColor: '#041a2d', colorScheme: 'dark' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es"><body><SiteBranding />{children}</body></html>;
}
