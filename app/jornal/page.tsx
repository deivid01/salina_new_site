import CurrentWeeklyJournal from '../../components/CurrentWeeklyJournal';

export const dynamic = 'force-dynamic';

export default function JornalPage() {
  return (
    <div className="space-y-8 pb-10">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 md:text-4xl">Jornal semanal</h1>
        <p className="mt-3 text-gray-600">As ofertas da semana para você consultar com calma.</p>
      </div>
      <CurrentWeeklyJournal />
    </div>
  );
}
