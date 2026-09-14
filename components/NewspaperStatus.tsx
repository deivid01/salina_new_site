export default function NewspaperStatus({ loading, error }: { loading?: boolean; error?: string }) {
  return (
    <p className="p-6 text-center text-sm text-gray-600" role={error ? 'alert' : 'status'}>
      {loading ? 'Carregando jornal…' : error || 'Nenhum jornal publicado no momento.'}
    </p>
  );
}
