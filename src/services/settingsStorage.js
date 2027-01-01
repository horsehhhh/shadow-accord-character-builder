export const saveSettings = (storage, settings, lastSaved) => {
  const savedData = storage.getItem('shadowAccordPhase8');
  const data = savedData ? JSON.parse(savedData) : {};
  storage.setItem('shadowAccordPhase8', JSON.stringify({ ...data, settings, lastSaved }));
};