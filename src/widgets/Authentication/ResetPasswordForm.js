'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const ResetPasswordForm = () => {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setToken(new URLSearchParams(window.location.search).get('token') || '');
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const password = event.currentTarget.password.value;
    const confirmPassword = event.currentTarget.confirmPassword.value;
    if (password !== confirmPassword) {
      setMessage('Passwords do not match.');
      return;
    }

    setLoading(true);
    setMessage('');
    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.error || 'Could not reset password.');
        return;
      }
      router.replace('/auth?password-reset=success');
    } catch {
      setMessage('Could not reset password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {!token && <p>This reset link is missing or invalid. Request a new one from the login page.</p>}
      <input type="password" name="password" placeholder="New password" autoComplete="new-password" minLength={8} required />
      <input type="password" name="confirmPassword" placeholder="Confirm new password" autoComplete="new-password" minLength={8} required />
      <button type="submit" className="default-button" disabled={loading || !token}>
        {loading ? 'Updating…' : 'Set new password'}
      </button>
      {message && <p role="alert">{message}</p>}
      <a href="/auth">Back to login</a>
    </form>
  );
};

export default ResetPasswordForm;
