'use client';

import styled from 'styled-components';
import ResetPasswordForm from '@/widgets/Authentication/ResetPasswordForm';

const ResetPasswordPage = () => (
  <Page>
    <Panel>
      <h1>Choose a new password</h1>
      <ResetPasswordForm />
    </Panel>
  </Page>
);

const Page = styled.main`
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
  background: #f5f5f5;
`;

const Panel = styled.section`
  width: min(100%, 500px);
  padding: 28px;
  border-radius: 8px;
  background: white;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.1);

  h1 {
    margin: 0 0 16px;
    font-size: 1.5rem;
  }

  form {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  input {
    width: 100%;
    padding: 10px;
    border: 1px solid #888;
    border-radius: 5px;
  }
`;

export default ResetPasswordPage;
