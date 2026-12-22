export function SafetyList({ warnings }: { warnings: string[] }) {
  return (
    <section className="safety" aria-labelledby="safety-heading">
      <h2 id="safety-heading">Safety, word for word</h2>
      {warnings.length ? <ul>{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
        : <p>LabSide found no safety sentences. That does not mean the lab has no risks. Ask your teacher.</p>}
    </section>
  );
}
