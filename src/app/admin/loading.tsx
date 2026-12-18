export default function AdminLoading() {
  return <main className="admin-content" aria-label="Loading admin data" aria-busy="true">
    <div className="metric-grid">
      {Array.from({ length: 4 }, (_, index) => <article key={index}><div className="skeleton-line"/></article>)}
    </div>
    <div className="admin-panel"><div className="skeleton-line"/></div>
  </main>;
}