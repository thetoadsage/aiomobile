// The log UI tests use literal alternatives. Never compile request text as a regex.
export function fixtureLogSearch(params: URLSearchParams) {
  const query = params.get('q')?.toLowerCase();
  if (!query) return () => true;
  const regex = params.get('regex') === 'true';
  const terms = regex ? query.split('|') : [query];
  if (regex && terms.some(term => !/^[a-z0-9 _-]+$/.test(term))) return () => false;
  return (line: string) => {
    const text = line.toLowerCase();
    return terms.some(term => text.includes(term));
  };
}
