import { render } from '@testing-library/react';

import App from './app';

describe('App', () => {
  it('should render successfully', () => {
    const { baseElement } = render(<App />);
    expect(baseElement).toBeTruthy();
  });

  it('should show login copy', () => {
    const { getByText } = render(<App />);
    expect(getByText(/welcome back/i)).toBeTruthy();
  });
});
