import './globals.css';

export const metadata = {
  title: 'Quoting agent',
  description: 'Quotes in minutes, from your phone.',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, title: 'Quotes', statusBarStyle: 'default' }
};
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#0d5c63' };

export default function RootLayout({ children }) {
  return (<html lang="en-AU"><body>{children}</body></html>);
}
