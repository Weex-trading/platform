export const metadata = {
  title: 'WeeX — Exchange & Trading Terminal',
  description: 'Crypto exchange and trading terminal with live candlestick charts, wallet approvals, and support chat.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: '#0b0e11' }}>{children}</body>
    </html>
  );
}
