const rounds = [
  { id: '001', port: 4177, directory: 'competition', assignments: {} },
  {
    id: '002',
    port: 4178,
    directory: 'competition/round-002',
    assignments: {
      '01': { model: 'gpt-6-sol', label: 'GPT-6 Sol', effort: 'medium' },
      '02': { model: 'gpt-6-sol', label: 'GPT-6 Sol', effort: 'high' },
      '03': { model: 'gpt-6.3-astra', label: 'GPT-6.3 Astra', effort: 'high' },
    },
  },
];

rounds.push({ ...rounds[1], id: '003', port: 4179, directory: 'competition/round-003' });

export function getRound(id = '001') {
  const round = rounds.find((entry) => entry.id === id);
  if (!round) throw new Error(`Ronda desconocida: ${id}. Usa 001, 002 o 003.`);
  return round;
}
