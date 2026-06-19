import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import App from '../App';

test('renders TALEOS application and shows login screen', () => {
  render(<App />);
  const loginHeader = screen.getByText(/Secure Authentication Required/i);
  expect(loginHeader).not.toBeNull();
  
  const title = screen.getByText(/TALE/i);
  expect(title).not.toBeNull();
});
