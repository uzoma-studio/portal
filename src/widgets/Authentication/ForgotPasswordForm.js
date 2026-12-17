'use client';

import { useState } from 'react';

const ForgotPasswordForm = ({ onBackToLogin }) => {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage('');
    setError(false);

    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: event.currentTarget.email.value }),
      });
      const data = await response.json();
      setMessage(data.message || data.error || 'Could not request a reset link.');
      setError(!response.ok);
    } catch {
      setMessage('Could not request a reset link. Please try again.');
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <p>Enter your account email and we’ll send a password reset link if an account exists.</p>
      <input type="email" name="email" placeholder="Email" autoComplete="email" required />
      <button type="submit" className="default-button" disabled={loading}>
        {loading ? 'Sending…' : 'Send reset link'}
      </button>
      {message && <p role="status" style={{ color: error ? '#b91c1c' : 'inherit' }}>{message}</p>}
      <button type="button" className="auth-link-button" onClick={onBackToLogin}>Back to login</button>
    </form>
  );
};

export default ForgotPasswordForm;
