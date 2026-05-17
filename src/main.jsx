import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

import { useMemo, useState } from 'react';

const vessels = [
  {
    id: 'aurora',
    name: 'MV Aurora Tide',
    type: 'Container vessel',
    status: 'At sea',
    location: 'South China Sea',
    eta: 'Singapore • 18:40',
    captain: 'Capt. I. Rahman',
    alert: '2 operational alerts',
    score: 96,
  },
  {
    id: 'atlas',
    name: 'MV Atlas Wave',
    type: 'Bulk carrier',
    status: 'In port',
    location: 'Rotterdam',
    eta: 'Departing • 06:10',
    captain: 'Capt. M. Fernandes',
    alert: '1 maintenance notice',
    score: 91,
  },
  {
    id: 'zephyr',
    name: 'MV Zephyr Bay',
    type: 'Ro-Ro vessel',
    status: 'Anchored',
    location: 'Jebel Ali',
    eta: 'Berth assigned • 02:20',
    captain: 'Capt. S. Okafor',
    alert: 'Compliance reviewed',
    score: 98,
  },
];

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

function App() {
  const [activeVesselId, setActiveVesselId] = useState(vessels[0].id);
  const [activeTab, setActiveTab] = useState('Overview');

  const activeVessel = useMemo(
    () => vessels.find((vessel) => vessel.id === activeVesselId) ?? vessels[0],
    [activeVesselId],
  );

  const activeSection = sectionData[activeTab];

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
            <h1>Beautiful, clickable vessel management</h1>
          </div>

          <div className="topbar-actions">
            <div className="search-pill">Search vessels, crew, docs...</div>
            <button className="action-button action-secondary" type="button">Export</button>
            <button className="action-button action-primary" type="button">New task</button>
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

        <section className="tab-strip" aria-label="Module sections">
          {moduleTabs.map((tab) => (
            <button
              key={tab}
              type="button"
              className={activeTab === tab ? 'tab-button tab-button-active' : 'tab-button'}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </section>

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
                <button key={action.title} className="action-card" type="button">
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
              <button className="text-button" type="button">Open details</button>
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

            <button className="detail-card accent-card" type="button">
              <strong>Compliance</strong>
              <span>Open findings</span>
              <p>{complianceList.join(' · ')}</p>
            </button>

            <button className="detail-card" type="button">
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
          </aside>
        </section>
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
