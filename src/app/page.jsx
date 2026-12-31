export default function HomePage() {
  return (
    <main style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#0b0e11',
      color: '#eaecef',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      padding: '24px',
      textAlign: 'center'
    }}>
      <div style={{
        maxWidth: '460px',
        width: '100%',
        backgroundColor: '#181a20',
        border: '1px solid #2b3139',
        borderRadius: '12px',
        padding: '32px 24px'
      }}>
        <h1 style={{ fontSize: '26px', marginBottom: '12px', color: '#fcd535' }}>
          WeeX Exchange
        </h1>
        <p style={{ fontSize: '15px', color: '#848e9c', lineHeight: '1.6', marginBottom: '24px' }}>
          Platform is being upgraded to a secure architecture. Please check back shortly.
        </p>
        <div style={{
          display: 'inline-block',
          padding: '8px 16px',
          borderRadius: '6px',
          backgroundColor: '#2b3139',
          color: '#0ecb81',
          fontSize: '13px',
          fontWeight: '600'
        }}>
          System Status: Secure Mode
        </div>
      </div>
    </main>
  );
}
