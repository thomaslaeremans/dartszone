export default function Profile() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Profiel 👤</h1>
        <p className="text-muted-foreground">
          Beheer je profiel gegevens
        </p>
      </div>
      <div className="flex items-center justify-center h-[400px] border rounded-lg">
        <p className="text-muted-foreground">
          Profiel instellingen komen hier
        </p>
      </div>
    </div>
  );
}