/** A row of headline figures, each with an optional note under it. */
export type Tile = { id: string; label: string; value: string; note?: string; tone?: "good" | "warn" };

export default function Tiles({ tiles }: { tiles: (Tile | null | false)[] }) {
  return (
    <dl className="stat-tiles">
      {tiles.map(
        (x) =>
          x && (
            <div key={x.id} className={`stat-tile ${x.tone ?? ""}`} data-testid={`tile-${x.id}`}>
              <dt>{x.label}</dt>
              <dd>
                <strong>{x.value}</strong>
                {x.note && <span>{x.note}</span>}
              </dd>
            </div>
          ),
      )}
    </dl>
  );
}
