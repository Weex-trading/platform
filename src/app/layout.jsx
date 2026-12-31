import './globals.css';

export const metadata = {
  title: 'WeeX — Exchange & Trading Terminal',
  description: 'Next.js Crypto Trading Terminal powered by Firebase Realtime Database',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
