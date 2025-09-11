import React from 'react';

export function PasswordResetEmail({
  resetUrl,
  expiresInHours = 1,
}: {
  resetUrl: string;
  expiresInHours?: number;
}) {
  return (
    <div style={containerStyle}>
      <div style={headerStyle}>
        <h1 style={headingStyle}>Reset Your Password</h1>
      </div>
      <div style={contentStyle}>
        <p style={paragraphStyle}>
          You requested to reset your password. Click the button below to set a new password:
        </p>
        <a href={resetUrl} style={buttonStyle}>
          Reset Password
        </a>
        <p style={paragraphStyle}>
          This link will expire in {expiresInHours} hour{expiresInHours !== 1 ? 's' : ''}.
        </p>
        <p style={paragraphStyle}>
          If you didn't request this, please ignore this email and your password will remain unchanged.
        </p>
      </div>
      <div style={footerStyle}>
        <p style={footerTextStyle}>
          © {new Date().getFullYear()} Stag-it. All rights reserved.
        </p>
      </div>
    </div>
  );
}

// Email styling
const containerStyle = {
  maxWidth: '600px',
  margin: '0 auto',
  fontFamily: 'Arial, sans-serif',
  lineHeight: '1.6',
  color: '#333',
};

const headerStyle = {
  backgroundColor: '#4f46e5',
  padding: '20px',
  textAlign: 'center' as const,
};

const headingStyle = {
  color: '#fff',
  margin: 0,
};

const contentStyle = {
  padding: '20px',
  backgroundColor: '#fff',
};

const paragraphStyle = {
  margin: '0 0 20px 0',
};

const buttonStyle = {
  display: 'inline-block',
  padding: '12px 24px',
  backgroundColor: '#4f46e5',
  color: '#fff',
  textDecoration: 'none',
  borderRadius: '4px',
  margin: '20px 0',
  fontWeight: 'bold',
};

const footerStyle = {
  backgroundColor: '#f5f5f5',
  padding: '20px',
  textAlign: 'center' as const,
  fontSize: '12px',
  color: '#666',
};

const footerTextStyle = {
  margin: 0,
};
