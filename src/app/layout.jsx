import './globals.css';

export const metadata = {
  title: 'WeeX — Exchange & Trading Terminal',
  description: 'Crypto trading and wallet terminal with live candlestick charts, wallet approvals, and support chat.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
