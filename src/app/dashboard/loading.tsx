export default function DashboardLoading() {
  return <div className="stack" role="status" aria-live="polite">
    <div className="page-head"><h1>Loading your dashboard…</h1><p>Your account and latest activity are loading.</p></div>
    <div className="card" aria-hidden="true"><div className="progress"><i style={{width:'36%'}} /></div></div>
    <div className="stats" aria-hidden="true">{[1,2,3,4].map(n=><div key={n} className="stat"><p className="stat-k">—</p><p className="stat-v num">—</p></div>)}</div>
  </div>;
}
