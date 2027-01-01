import { saveSettings } from './settingsStorage';

test('preserves local characters and other fields when saving settings', () => {
  const storage = {
    getItem: jest.fn(() => JSON.stringify({ characters: [{ name: 'Test' }], other: 'kept' })),
    setItem: jest.fn(),
  };
  saveSettings(storage, { darkMode: true }, 'timestamp');
  expect(JSON.parse(storage.setItem.mock.calls[0][1])).toEqual({
    characters: [{ name: 'Test' }], other: 'kept', settings: { darkMode: true }, lastSaved: 'timestamp',
  });
});

test('does not overwrite unreadable existing data', () => {
  const storage = { getItem: jest.fn(() => '{broken'), setItem: jest.fn() };
  expect(() => saveSettings(storage, {}, 'timestamp')).toThrow();
  expect(storage.setItem).not.toHaveBeenCalled();
});