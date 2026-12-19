import React from 'react';
import { cleanup, render } from '@testing-library/react-native';

jest.mock('expo-router', () => ({ Stack: { Screen: () => null } }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('@expo/vector-icons', () => ({ Feather: () => null }));

import AboutScreen from '@/app/about';
import { getLegalUrl } from '@/lib/legal-links';

describe('about & legal screen', () => {
  const env = { ...process.env };
  afterEach(cleanup);
  afterEach(() => { process.env = { ...env }; });

  it('builds legal URLs from the web URL or API domain', () => {
    delete process.env.EXPO_PUBLIC_WEB_URL;
    process.env.EXPO_PUBLIC_DOMAIN = 'api.example.com';
    expect(getLegalUrl('/privacy')).toBe('https://api.example.com/privacy');
    process.env.EXPO_PUBLIC_WEB_URL = 'https://site.example/';
    expect(getLegalUrl('/terms')).toBe('https://site.example/terms');
    delete process.env.EXPO_PUBLIC_WEB_URL;
    delete process.env.EXPO_PUBLIC_DOMAIN;
    expect(getLegalUrl('/support')).toBeNull();
  });

  it('shows credits and legal links', async () => {
    const { getByTestId, getAllByText } = await render(<AboutScreen />);
    expect(getAllByText(/TVmaze\.com/).length).toBeGreaterThan(0);
    expect(getAllByText(/CC BY-SA 4\.0/).length).toBeGreaterThan(0);
    for (const id of ['legal-link-privacy', 'legal-link-terms', 'legal-link-support']) {
      expect(getByTestId(id)).toBeTruthy();
    }
  });
});
