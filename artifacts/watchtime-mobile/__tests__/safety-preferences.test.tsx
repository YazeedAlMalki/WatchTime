import React from 'react';
import { Text } from 'react-native';
import { act, cleanup, render } from '@testing-library/react-native';

const mockStore: Record<string, string> = {};
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (key: string) => mockStore[key] ?? null),
    setItem: jest.fn(async (key: string, value: string) => {
      mockStore[key] = value;
    }),
  },
}));

import AsyncStorage from '@react-native-async-storage/async-storage';
import { resetSafetyPreferencesForTests, useHideCommunitySafety } from '@/lib/safety-preferences';

function Probe() {
  const [hidden, setHidden] = useHideCommunitySafety();
  return (
    <Text testID="probe" onPress={() => setHidden(!hidden)}>
      {hidden ? 'hidden' : 'shown'}
    </Text>
  );
}

describe('community safety filter preference', () => {
  beforeEach(() => {
    for (const key of Object.keys(mockStore)) delete mockStore[key];
    resetSafetyPreferencesForTests();
  });
  afterEach(cleanup);

  it('defaults to showing community notes, then persists a change', async () => {
    const { getByTestId } = await render(<Probe />);
    expect(getByTestId('probe')).toHaveTextContent('shown');

    await act(async () => {
      getByTestId('probe').props.onPress();
    });
    expect(getByTestId('probe')).toHaveTextContent('hidden');
    expect(AsyncStorage.setItem).toHaveBeenCalledWith('watchtime.hideCommunitySafety.v1', '1');
  });

  it('restores a stored choice on first use', async () => {
    mockStore['watchtime.hideCommunitySafety.v1'] = '1';
    const { getByTestId } = await render(<Probe />);
    await act(async () => {});
    expect(getByTestId('probe')).toHaveTextContent('hidden');
  });
});
