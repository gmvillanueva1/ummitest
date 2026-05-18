import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

import { useMemo, useState, useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';
import { fetchVessels, fetchVesselDetails, DEFAULT_VESSELS, fetchSearch, connectSSE } from './api';

// vessels default moved to ./api.js

const moduleTabs = ['Overview', 'Voyage', 'Crew', 'Maintenance', 'Compliance'];

const quickActions = [
  { title: 'Create voyage task', subtitle: 'Route change, delay, cargo update' },
  { title: 'Log inspection', subtitle: 'Hull, engine, cargo or safety note' },
  { title: 'Review documents', subtitle: 'Certificates, permits, policies' },
  { title: 'Send crew notice', subtitle: 'Shift handover or emergency bulletin' },
];

const sectionData = {
  Overview: {
    title: 'Operational cockpit',
    description:
      'Track fleet health, vessel readiness, and mission-critical events from one polished command surface.',
    items: [
      { label: 'Route integrity', value: 'Stable' },
      { label: 'Fuel efficiency', value: '+4.8%' },
      { label: 'Safety score', value: 'A+' },
      { label: 'Next milestone', value: 'Pilot boarding' },
    ],
  },
  Voyage: {
    title: 'Voyage planning',
    description:
      'Coordinate port calls, ETA changes, weather windows, and cargo handover checkpoints with live progress cues.',
    items: [
      { label: 'Current leg', value: 'Jakarta → Singapore' },
      { label: 'ETA drift', value: '-00:18' },
      { label: 'Draft limit', value: 'Within range' },
      { label: 'Port readiness', value: 'Confirmed' },
    ],
  },
  Crew: {
    title: 'Crew operations',
    description:
      'Monitor watch rotations, certifications, drill status, and handover consistency without leaving the module.',
    items: [
      { label: 'Onboard', value: '18 / 18' },
      { label: 'Training due', value: '2 modules' },
      { label: 'Watch coverage', value: '24/7' },
      { label: 'Crew notice', value: 'Issued 1h ago' },
    ],
  },
  Maintenance: {
    title: 'Maintenance board',
    description:
      'Prioritize inspections, work orders, spare parts, and reliability checks before they become downtime.',
    items: [
      { label: 'Open work orders', value: '03' },
      { label: 'Critical parts', value: 'Available' },
      { label: 'Next drydock', value: '28 days' },
      { label: 'Machine health', value: 'Nominal' },
    ],
  },
  Compliance: {
    title: 'Compliance vault',
    description:
      'Keep certificates, audit trails, and risk records visible with a clean status-first presentation.',
    items: [
      { label: 'Certificates valid', value: '12 / 12' },
      { label: 'Audit readiness', value: '98%' },
      { label: 'Open findings', value: '1 minor' },
      { label: 'Document expiry', value: '21 days' },
    ],
  },
};

const complianceList = [
  'Class certificate verified',
  'ISM and ISPS logs uploaded',
  'Insurance cover active',
  'Safety drill complete this week',
];

const maintenanceItems = [
  'Generator service due tomorrow',
  'Radar calibration scheduled',
  'Hull inspection report uploaded',
];

const crewRoster = ['Captain', 'Chief Officer', 'Chief Engineer', 'Second Officer', 'Bosun', 'Medic'];

function Metric({ label, value, tone = 'neutral' }) {
  return (
    <article className={`metric-card metric-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function Modal({ title, children, onClose }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-panel">
        <div className="modal-header">
          <strong>{title}</strong>
          <button className="text-button" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

function TaskForm({ onSubmit, onCancel }) {
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const submit = (e) => {
    e.preventDefault();
    if (!title) return;
    onSubmit({ title, details, createdAt: new Date().toISOString() });
  };

  return (
    <form onSubmit={submit} className="task-form">
      <label>
        Title
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Task title" />
      </label>
      <label>
        Details
        <textarea value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Optional details" />
      </label>
      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button type="button" className="action-button action-secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" className="action-button action-primary">Create</button>
      </div>
    </form>
  );
}

function App() {
  const [vessels, setVessels] = useState(DEFAULT_VESSELS);
  const [activeVesselId, setActiveVesselId] = useState(DEFAULT_VESSELS[0].id);
  const [activeTab, setActiveTab] = useState('Overview');
  const [showNewTask, setShowNewTask] = useState(false);
  const [showModal, setShowModal] = useState(null); // { title, content }
  const [tasks, setTasks] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState({ vessels: [], crew: [] });
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const searchWrapRef = useRef(null);
  const searchRef = useRef(null);
  const [apiLoading, setApiLoading] = useState(false);
  const [apiRefreshing, setApiRefreshing] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [lastSync, setLastSync] = useState(null);
  const [showVesselDetail, setShowVesselDetail] = useState(null); // vessel id
  const [sseStatus, setSseStatus] = useState('disconnected'); // disconnected|connecting|connected
  const [lastPositionUpdate, setLastPositionUpdate] = useState(null);
  const [liveUpdates, setLiveUpdates] = useState(true);
  const [mapOpen, setMapOpen] = useState(false);
  const hasLoadedOnceRef = useRef(false);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);

  const activeVessel = useMemo(
    () => vessels.find((vessel) => vessel.id === activeVesselId) ?? vessels[0],
    [activeVesselId],
  );

  const activeSection = sectionData[activeTab];

  function exportVessel() {
    const payload = JSON.stringify(activeVessel, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeVessel.id}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setShowModal({ title: 'Export', content: 'Vessel exported to JSON.' });
  }

  function openQuickAction(action) {
    if (action.title === 'Create voyage task') {
      setShowNewTask(true);
    } else {
      setShowModal({ title: action.title, content: action.subtitle });
    }
  }

  function submitTask(data) {
    setTasks((t) => [data, ...t]);
    setShowNewTask(false);
    setShowModal({ title: 'Task created', content: `"${data.title}" added to tasks.` });
  }

  function highlightMatch(text, query) {
    if (!query) return text;
    const q = query.toLowerCase();
    const t = String(text || '');
    const idx = t.toLowerCase().indexOf(q);
    if (idx === -1) return t;
    return (
      <>
        {t.substring(0, idx)}<mark>{t.substring(idx, idx + q.length)}</mark>{t.substring(idx + q.length)}
      </>
    );
  }

  useEffect(() => {
    if (!searchQuery) {
      setSearchResults({ vessels: [], crew: [] });
      setSearchLoading(false);
      return;
    }
    setSearchLoading(true);
    const id = setTimeout(async () => {
      const q = searchQuery.trim();
      try {
        if (q.length >= 3) {
          const res = await fetchSearch(q);
          setSearchResults({ vessels: res.vessels || [], crew: res.crew || [] });
        } else {
          const lq = q.toLowerCase();
          const vesselMatches = vessels.filter((v) => [v.name, v.type, v.location, v.status].some((s) => String(s).toLowerCase().includes(lq)));
          const crewMatches = crewRoster.filter((c) => c.toLowerCase().includes(lq));
          setSearchResults({ vessels: vesselMatches, crew: crewMatches });
        }
      } catch (e) {
        setSearchResults({ vessels: [], crew: [] });
      } finally {
        setSearchLoading(false);
      }
    }, 260);
    return () => clearTimeout(id);
  }, [searchQuery, vessels]);

  useEffect(() => {
    function handleClick(e) {
      if (!searchWrapRef.current) return;
      if (!searchWrapRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
    }
    function handleKey(e) {
      if (e.key === 'Escape') setSearchOpen(false);
    }
    document.addEventListener('click', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('click', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  // load vessels and track API state
  useEffect(() => {
    let mounted = true;
    async function load() {
      const isInitialLoad = !hasLoadedOnceRef.current;
      if (isInitialLoad) setApiLoading(true);
      else setApiRefreshing(true);
      try {
        const data = await fetchVessels();
        if (!mounted) return;
        setVessels(data);
        hasLoadedOnceRef.current = true;
        if (!hasLoadedOnce) setHasLoadedOnce(true);
        setLastSync(new Date().toISOString());
        setApiError(null);
        if (!data.find((v) => v.id === activeVesselId)) {
          setActiveVesselId(data[0]?.id ?? null);
        }
      } catch (e) {
        if (!mounted) return;
        if (!hasLoadedOnceRef.current) setApiError(String(e));
        else console.warn('Background vessel refresh failed', e);
      } finally {
        if (mounted) {
          if (isInitialLoad) setApiLoading(false);
          else setApiRefreshing(false);
        }
      }
    }
    load();

    const iv = setInterval(load, 15000);
    return () => {
      mounted = false;
      clearInterval(iv);
    };
  }, []);

  // SSE realtime positions
  useEffect(() => {
    if (!liveUpdates) return undefined;
    let es = null;
    let backoff = 1000;
    let stopped = false;

    function doConnect() {
      if (stopped) return;
      setSseStatus('connecting');
      try {
        es = connectSSE((data) => {
          setSseStatus('connected');
          setVessels((prev) => prev.map((v) => {
            const update = (data || []).find((d) => d.id === v.id);
            return update ? { ...v, position: update.position } : v;
          }));
          setLastPositionUpdate(new Date().toISOString());
        }, (err) => {
          setSseStatus('disconnected');
          if (es && es.close) try { es.close(); } catch (e) {}
          es = null;
          if (!stopped) setTimeout(() => { backoff = Math.min(30000, backoff * 1.5); doConnect(); }, backoff);
        });
      } catch (e) {
        setSseStatus('disconnected');
        if (!stopped) setTimeout(() => { backoff = Math.min(30000, backoff * 1.5); doConnect(); }, backoff);
      }
    }

    doConnect();
    return () => { stopped = true; if (es && es.close) es.close(); };
  }, []);

  // tasks persistence
  useEffect(() => {
    try {
      const raw = localStorage.getItem('vessel_tasks');
      if (raw) setTasks(JSON.parse(raw));
    } catch (e) {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('vessel_tasks', JSON.stringify(tasks));
    } catch (e) {
      // ignore
    }
  }, [tasks]);

  useEffect(() => {
    let mounted = true;
    async function loadDetails() {
      if (!activeVesselId) return;
      try {
        const details = await fetchVesselDetails(activeVesselId);
        if (!mounted) return;
        setVessels((prev) => prev.map((v) => (v.id === activeVesselId ? { ...v, ...details } : v)));
      } catch (e) {
        // ignore
      }
    }
    loadDetails();
    return () => { mounted = false; };
  }, [activeVesselId]);

  return (
    <div className="app-shell">
      <div className="ambient ambient-a" />
      <div className="ambient ambient-b" />
      <div className="ambient ambient-c" />

      <aside className="sidebar">
        <div>
          <div className="brand-lockup">
            <div className="brand-mark">V</div>
            <div>
              <strong>Vessel Grid</strong>
              <span>Management module</span>
            </div>
          </div>

          <nav className="sidebar-nav" aria-label="Primary module navigation">
            {moduleTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                className={activeTab === tab ? 'nav-chip nav-chip-active' : 'nav-chip'}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </nav>
        </div>

        <div className="sidebar-footer">
          <span>Fleet health</span>
          <strong>96.4%</strong>
          <p>Last synced 3 minutes ago</p>
        </div>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">Vessel operations</p>
            <h1>UMMI Vessel Management System</h1>
          </div>

          <div className="topbar-actions">
            <div className="search-wrap" ref={searchWrapRef}>
              <input
                className="search-input"
                placeholder="Search vessels, crew, docs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchOpen(true)}
                aria-label="Search"
              />
              {searchOpen && searchQuery && (
                <div className="search-results" ref={searchRef}>
                  {searchLoading && <div className="search-loading">Searching…</div>}
                  {!searchLoading && (
                    <div>
                      {searchResults.vessels.length > 0 && (
                        <div className="search-group">
                          <strong>Vessels</strong>
                          {searchResults.vessels.map((v) => (
                            <button key={v.id} className="search-item" onClick={() => { setActiveVesselId(v.id); setSearchOpen(false); setSearchQuery(''); }}>
                              <div className="search-item-title">{highlightMatch(v.name, searchQuery)}</div>
                              <div className="search-item-sub">{highlightMatch(v.type, searchQuery)} • {highlightMatch(v.location, searchQuery)}</div>
                            </button>
                          ))}
                        </div>
                      )}

                      {searchResults.crew.length > 0 && (
                        <div className="search-group">
                          <strong>Crew</strong>
                          {searchResults.crew.map((c, idx) => (
                            <button key={c} className="search-item" onClick={() => { setShowModal({ title: c, content: <div><p>Role: {c}</p></div> }); setSearchOpen(false); setSearchQuery(''); }}>
                              <div className="search-item-title">{highlightMatch(c, searchQuery)}</div>
                              <div className="search-item-sub">Crew member</div>
                            </button>
                          ))}
                        </div>
                      )}

                      {searchResults.vessels.length === 0 && searchResults.crew.length === 0 && (
                        <div className="search-group"><em>No results</em></div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="live-pill" title="Live updates">
              <span className={sseStatus === 'connected' ? 'live-dot live-dot-green' : sseStatus === 'connecting' ? 'live-dot live-dot-amber' : 'live-dot live-dot-red'} />
              <span className="live-label">{sseStatus}</span>
              <button className="text-button" onClick={() => setLiveUpdates((v) => !v)}>{liveUpdates ? 'Pause' : 'Resume'}</button>
            </div>
            <button className="action-button action-secondary" type="button" onClick={exportVessel}>Export</button>
            <button className="action-button action-primary" type="button" onClick={() => setShowNewTask(true)}>New task</button>
          </div>
        </header>

        <section className="hero-card">
          <div className="hero-copy">
            <div className="hero-kicker">
              <span>{activeVessel.status}</span>
              <span>{activeVessel.type}</span>
            </div>
            <h2>{activeVessel.name}</h2>
            <p>{activeSection.description}</p>

            <div className="hero-metrics">
              <Metric label="Location" value={activeVessel.location} tone="teal" />
              <Metric label="ETA" value={activeVessel.eta} tone="blue" />
              <Metric label="Captain" value={activeVessel.captain} tone="violet" />
              <Metric label="Alert status" value={activeVessel.alert} tone="amber" />
            </div>
          </div>

          <div className="hero-visual">
            <div className="vessel-panel">
              <div className="vessel-sky" />
              <div className="vessel-sea" />
              <div className="vessel-ship" aria-hidden="true">
                <div className="ship-stack ship-stack-one" />
                <div className="ship-stack ship-stack-two" />
                <div className="ship-stack ship-stack-three" />
                <div className="ship-cabin" />
              </div>
            </div>

            <div className="score-pill">
              <span>Readiness score</span>
              <strong>{activeVessel.score}</strong>
            </div>
          </div>
        </section>

        {apiLoading && !hasLoadedOnce && <div className="api-banner">Loading data…</div>}
        {apiError && <div className="api-banner api-banner-error">{apiError}</div>}

        {/* Tabs are managed in the left sidebar navigation to avoid duplication */}

        <section className="content-grid">
          <section className="panel panel-left">
            <div className="panel-header">
              <div>
                <p className="eyebrow">Fleet</p>
                <h3>Click a vessel to switch the workspace</h3>
              </div>
              <button className="text-button" type="button">View all</button>
            </div>

            <div className="vessel-list">
              {vessels.map((vessel) => (
                <button
                  key={vessel.id}
                  type="button"
                  className={vessel.id === activeVesselId ? 'vessel-card vessel-card-active' : 'vessel-card'}
                  onClick={() => setActiveVesselId(vessel.id)}
                  onDoubleClick={() => setShowVesselDetail(vessel.id)}
                >
                  <div>
                    <strong>{vessel.name}</strong>
                    <span>{vessel.type}</span>
                  </div>
                  <div>
                    <strong>{vessel.status}</strong>
                    <span>{vessel.location}</span>
                  </div>
                </button>
              ))}
            </div>

            <div className="action-grid">
              {quickActions.map((action) => (
                <button key={action.title} className="action-card" type="button" onClick={() => openQuickAction(action)}>
                  <strong>{action.title}</strong>
                  <span>{action.subtitle}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="panel panel-center">
            <div className="panel-header">
              <div>
                <p className="eyebrow">{activeTab}</p>
                <h3>{activeSection.title}</h3>
              </div>
              <button
                className="text-button"
                type="button"
                onClick={() =>
                  setShowModal({
                    title: `${activeTab} details`,
                    content: (
                      <div>
                        <p>{activeSection.description}</p>
                        <ul>
                          {activeSection.items.map((it) => (
                            <li key={it.label}>{it.label}: {it.value}</li>
                          ))}
                        </ul>
                      </div>
                    ),
                  })
                }
              >
                Open details
              </button>
            </div>

            <div className="summary-grid">
              {activeSection.items.map((item) => (
                <article key={item.label} className="summary-card">
                  <span>{item.label}</span>
                  <strong>{item.value}</strong>
                </article>
              ))}
            </div>

            <div className="timeline-card">
              <div className="timeline-header">
                <strong>Live feed</strong>
                <span>Updated just now</span>
              </div>
              <div className="timeline-list">
                {[
                  'Weather window confirms safe passage for the next 6 hours.',
                  'Cargo hold temperature remains within tolerance limits.',
                  'Bridge team completed the handover checklist.',
                ].map((item, index) => (
                  <div key={item} className="timeline-row">
                    <span>{String(index + 1).padStart(2, '0')}</span>
                    <p>{item}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <aside className="panel panel-right">
            <div className="panel-header compact">
              <div>
                <p className="eyebrow">Actionable</p>
                <h3>Operational tasks</h3>
              </div>
            </div>

            <button
              className="detail-card accent-card"
              type="button"
              onClick={() => setShowModal({ title: 'Compliance', content: (<ul>{complianceList.map((c) => <li key={c}>{c}</li>)}</ul>) })}
            >
              <strong>Compliance</strong>
              <span>Open findings</span>
              <p>{complianceList.join(' · ')}</p>
            </button>

            <button
              className="detail-card"
              type="button"
              onClick={() => setShowModal({ title: 'Maintenance', content: (<ul>{maintenanceItems.map((m) => <li key={m}>{m}</li>)}</ul>) })}
            >
              <strong>Maintenance</strong>
              <span>Priority items</span>
              <p>{maintenanceItems.join(' · ')}</p>
            </button>

            <div className="crew-card">
              <div className="crew-card-header">
                <strong>Crew roster</strong>
                <span>18 onboard</span>
              </div>

              {crewRoster.map((role, index) => (
                <div key={role} className="crew-row">
                  <div className="crew-avatar">{String(index + 1).padStart(2, '0')}</div>
                  <div>
                    <strong>{role}</strong>
                    <span>{index % 2 === 0 ? 'On watch' : 'Available'}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="task-list">
              <div className="task-list-header">
                <strong>Tasks</strong>
                <span>{tasks.length} open</span>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 8, marginBottom: 6 }}>
                <button className="action-button" onClick={() => {
                  const blob = new Blob([JSON.stringify(tasks, null, 2)], { type: 'application/json' });
                  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'tasks.json'; document.body.appendChild(a); a.click(); a.remove();
                }}>Export tasks</button>
                <label className="action-button" style={{ cursor: 'pointer' }}>
                  Import
                  <input type="file" accept="application/json" style={{ display: 'none' }} onChange={(e) => {
                    const f = e.target.files && e.target.files[0];
                    if (!f) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      try {
                        const parsed = JSON.parse(reader.result);
                        if (Array.isArray(parsed)) setTasks((s) => [...parsed, ...s]);
                      } catch (err) { setShowModal({ title: 'Import error', content: String(err) }); }
                    };
                    reader.readAsText(f);
                  }} />
                </label>
              </div>
              {tasks.length === 0 && <div className="muted">No tasks — create one with New task.</div>}
              {tasks.map((t, i) => (
                <div key={t.createdAt + i} className="task-row">
                  <div>
                    <strong>{t.title}</strong>
                    <div className="muted">{t.details}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="muted">{new Date(t.createdAt).toLocaleString()}</div>
                    <button className="text-button" onClick={() => setTasks((s) => s.filter((x) => x !== t))}>Complete</button>
                  </div>
                </div>
              ))}
            </div>

              <div className="mini-map">
                <strong>Positions</strong>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <SmallMap vessels={vessels} activeId={activeVesselId} onSelect={(id) => { setActiveVesselId(id); }} />
                </div>
                <div style={{ marginTop: 8 }}>
                  <button className="action-button" onClick={() => setMapOpen(true)}>Open map</button>
                </div>
                <div className="muted" style={{ marginTop: 6 }}>Last pos: {lastPositionUpdate ? new Date(lastPositionUpdate).toLocaleTimeString() : '—'}</div>
              </div>
          </aside>
        </section>
      </main>
      {showNewTask && (
        <Modal title="New task" onClose={() => setShowNewTask(false)}>
          <TaskForm onSubmit={submitTask} onCancel={() => setShowNewTask(false)} />
        </Modal>
      )}

      {showModal && (
        <Modal title={showModal.title} onClose={() => setShowModal(null)}>
          {showModal.content}
        </Modal>
      )}

        {showVesselDetail && (
        <Modal title={`Vessel — ${showVesselDetail}`} onClose={() => setShowVesselDetail(null)}>
          {(() => {
            const v = vessels.find((x) => x.id === showVesselDetail) || null;
            if (!v) return <div>Not found</div>;
            return (
              <div>
                <p><strong>{v.name}</strong> — {v.type}</p>
                <p><em>Location:</em> {v.location} • <em>ETA:</em> {v.eta}</p>
                <p><strong>Position</strong>: {v.position ? `${v.position.lat.toFixed(4)}, ${v.position.lon.toFixed(4)} @ ${v.position.speed.toFixed(1)} kn` : 'N/A'}</p>
                <h4>Crew</h4>
                <ul>{(v.crew || []).map((c) => <li key={c}>{c}</li>)}</ul>
                <h4>Maintenance</h4>
                <ul>{(v.maintenance || []).map((m) => <li key={m}>{m}</li>)}</ul>
                <h4>Compliance</h4>
                <ul>{(v.compliance || []).map((c) => <li key={c}>{c}</li>)}</ul>
              </div>
            );
          })()}
        </Modal>
      )}

        {mapOpen && (
          <Modal title="Fleet map" onClose={() => setMapOpen(false)}>
            <MapModal vessels={vessels} activeId={activeVesselId} onSelect={(id) => { setActiveVesselId(id); setMapOpen(false); }} />
          </Modal>
        )}
    </div>
  );
}

function SmallMap({ vessels, activeId, onSelect }) {
  const width = 420;
  const height = 120;
  const points = (vessels || []).filter((v) => v.position && Number.isFinite(v.position.lat) && Number.isFinite(v.position.lon));
  if (points.length === 0) return <div className="mini-map-empty muted">No position data</div>;
  const lats = points.map((p) => p.position.lat);
  const lons = points.map((p) => p.position.lon);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);
  const pad = 0.02;
  const scaleX = (lon) => ((lon - minLon) / (maxLon - minLon + pad)) * (width - 24) + 12;
  const scaleY = (lat) => (1 - (lat - minLat) / (maxLat - minLat + pad)) * (height - 24) + 12;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="small-map-svg">
      <rect x={0} y={0} width={width} height={height} rx={10} fill="rgba(255,255,255,0.02)" stroke="rgba(255,255,255,0.03)" />
      {points.map((v) => {
        const x = scaleX(v.position.lon);
        const y = scaleY(v.position.lat);
        const active = v.id === activeId;
        return (
          <g key={v.id} onClick={() => onSelect && onSelect(v.id)} style={{ cursor: 'pointer' }}>
            <circle cx={x} cy={y} r={active ? 6 : 4} fill={active ? '#7ef0c6' : '#6dd9ff'} stroke="#ffffff22" />
            {active && <text x={x + 8} y={y + 4} fontSize={10} fill="#fff">{v.name.split(' ')[1] || v.id}</text>}
          </g>
        );
      })}
    </svg>
  );
}

function MapModal({ vessels, activeId, onSelect }) {
  const mapRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    let L;
    let map;
    let markers = [];
    async function init() {
      L = (await import('leaflet')).default;
      if (!containerRef.current) return;
      map = L.map(containerRef.current, { center: [0, 0], zoom: 2 });
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
      }).addTo(map);
      markers = (vessels || []).map((v) => {
        if (!v.position) return null;
        const m = L.circleMarker([v.position.lat, v.position.lon], { radius: v.id === activeId ? 8 : 5, color: v.id === activeId ? '#7ef0c6' : '#6dd9ff' }).addTo(map);
        m.on('click', () => onSelect && onSelect(v.id));
        m.bindTooltip(`${v.name}`);
        return m;
      }).filter(Boolean);
      if (markers.length > 0) {
        const group = L.featureGroup(markers);
        map.fitBounds(group.getBounds().pad(0.5));
      }
      mapRef.current = map;
    }
    init();
    return () => {
      try { mapRef.current && mapRef.current.remove(); } catch (e) {}
    };
  }, [vessels, activeId, onSelect]);

  return <div ref={containerRef} style={{ width: '100%', height: '60vh' }} />;
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
