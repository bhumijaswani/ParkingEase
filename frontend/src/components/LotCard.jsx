// src/components/LotCard.jsx
export const TYPES = ['car', 'bike', 'ev', 'disabled'];
export const TYPE_LABELS = { car: 'Car', bike: 'Bike', ev: 'EV', disabled: 'Accessible' };

function formatDistance(m) {
  return m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1)} km`;
}

export default function LotCard({ lot, selected, onSelect }) {
  return (
    <div
      className={`lot-card ${selected ? 'selected' : ''}`}
      onClick={() => onSelect(lot.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelect(lot.id)}
    >
      <div className="header-row" style={{ marginBottom: 4 }}>
        <strong>{lot.name}, {lot.area}</strong>
        {lot.distanceMeters != null && (
          <span className="badge badge-blue">{formatDistance(lot.distanceMeters)} away</span>
        )}
      </div>
      {lot.address && <div className="muted">{lot.address}</div>}
      <div className="chip-row">
        {TYPES.filter((t) => lot.availability[t].total > 0).map((t) => {
          const a = lot.availability[t];
          return (
            <span key={t} className={`chip ${a.free === 0 ? 'chip-full' : ''}`}>
              {TYPE_LABELS[t]} {a.free}/{a.total}
            </span>
          );
        })}
      </div>
    </div>
  );
}