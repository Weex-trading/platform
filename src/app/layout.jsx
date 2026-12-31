import './globals.css';

export const metadata = {
  title: 'WeeX — Exchange & Trading Terminal',
  description: 'Crypto trading and wallet terminal',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
