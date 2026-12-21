import './globals.css';

export const metadata = {
  title: 'Halvyr',
  description: 'Quotes in minutes, from your phone.',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, title: 'Halvyr', statusBarStyle: 'black' }
};
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#173C35' };

export default function RootLayout({ children }) {
  return (<html lang="en-AU"><body>{children}</body></html>);
}
