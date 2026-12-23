export default function CampsLoading() {
  return (
    <main id="main" className="camp-loading-shell" aria-busy="true">
      <div className="container">
        <div className="camp-skel camp-skel-title" />
        <div className="camp-skel camp-skel-line" />
        <div className="camp-skel-grid">
          <div className="camp-skel camp-skel-card" />
          <div className="camp-skel camp-skel-card" />
          <div className="camp-skel camp-skel-card" />
        </div>
      </div>
    </main>
  );
}
