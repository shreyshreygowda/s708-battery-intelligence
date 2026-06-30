import { useEffect, useMemo, useRef, useState } from 'react'
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet'
import L from 'leaflet'

const US_CENTER = [39.5, -98.35]

const SEGMENT_COLORS = {
  'Cell Production': '#6366f1',
  'Module/Pack Assembly': '#0ea5e9',
  'Raw Materials': '#f59e0b',
  Recycling: '#10b981',
  'R&D': '#ec4899',
  Multiple: '#8b5cf6',
  Unclassified: '#94a3b8',
}

const segmentColor = (segment) => SEGMENT_COLORS[segment] ?? '#64748b'

const isUsOwned = (basis) => (basis ?? '').startsWith('Entirely')
const basisShort = (basis) => (isUsOwned(basis) ? 'U.S.-owned' : 'Foreign-owned')

// Custom teardrop pin so we never rely on Leaflet's (broken) bundled PNGs.
const iconCache = {}
const pinIcon = (segment) => {
  const color = segmentColor(segment)
  if (iconCache[color]) return iconCache[color]
  const icon = L.divIcon({
    className: 'map-pin',
    html: `
      <svg width="24" height="32" viewBox="0 0 24 32" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 0C5.37 0 0 5.37 0 12c0 8.4 12 20 12 20s12-11.6 12-20C24 5.37 18.63 0 12 0z" fill="${color}"/>
        <circle cx="12" cy="12" r="4.4" fill="#ffffff"/>
      </svg>`,
    iconSize: [24, 32],
    iconAnchor: [12, 32],
    popupAnchor: [0, -28],
  })
  iconCache[color] = icon
  return icon
}

function App() {
  const [payload, setPayload] = useState(null)
  const [page, setPage] = useState('intel')
  const [activeSegment, setActiveSegment] = useState('All')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState({ loading: true, error: '' })
  const [isMapFullscreen, setIsMapFullscreen] = useState(false)
  const mapRef = useRef(null)

  useEffect(() => {
    const load = async () => {
      try {
        setStatus({ loading: true, error: '' })
        const response = await fetch('/api/dashboard')
        if (!response.ok) throw new Error('API unavailable')
        const data = await response.json()
        setPayload(data)
      } catch (error) {
        setStatus({ loading: false, error: error.message })
        return
      }
      setStatus({ loading: false, error: '' })
    }
    load()
  }, [])

  // Leaflet needs a nudge to recalculate tiles after the container resizes.
  useEffect(() => {
    const id = setTimeout(() => mapRef.current?.invalidateSize(), 220)
    return () => clearTimeout(id)
  }, [isMapFullscreen])

  useEffect(() => {
    if (!isMapFullscreen) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') setIsMapFullscreen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isMapFullscreen])

  const filteredCompanies = useMemo(() => {
    const rows = payload?.companies ?? []
    return rows.filter((company) => {
      const segmentMatch = activeSegment === 'All' || company.segment === activeSegment
      const queryMatch =
        query.trim() === '' ||
        company.name.toLowerCase().includes(query.toLowerCase()) ||
        company.segment.toLowerCase().includes(query.toLowerCase()) ||
        company.entity_type.toLowerCase().includes(query.toLowerCase()) ||
        (company.location ?? '').toLowerCase().includes(query.toLowerCase())
      return segmentMatch && queryMatch
    })
  }, [payload, activeSegment, query])

  const mappedCompanies = useMemo(
    () => filteredCompanies.filter((c) => typeof c.lat === 'number' && typeof c.lng === 'number'),
    [filteredCompanies],
  )

  const stats = useMemo(() => {
    const companies = payload?.companies ?? []
    const states = new Set(
      companies
        .map((c) => (c.location ?? '').split(',').pop()?.trim())
        .filter(Boolean),
    )
    return {
      organizations: companies.length,
      segments: (payload?.segments ?? []).length,
      states: states.size,
    }
  }, [payload])

  const maxFunding = useMemo(() => {
    const values = payload?.funding_by_segment?.map((row) => row.usd_millions) ?? [1]
    return Math.max(...values)
  }, [payload])

  const usedSegments = useMemo(
    () => (payload?.segments ?? []).filter((s) => SEGMENT_COLORS[s]),
    [payload],
  )

  if (status.loading) return <main className="state">Loading battery intelligence…</main>
  if (status.error) {
    return (
      <main className="state">
        <p>Could not load backend data.</p>
        <small>Run the FastAPI backend and refresh.</small>
      </main>
    )
  }

  return (
    <main className="app-shell">
      <header className="hero">
        <nav className="top-nav">
          <p className="brand">
            <span className="brand-dot" /> Syndicate 708 · Battery Intelligence
          </p>
          <div className="nav-actions">
            <button type="button" className={page === 'intel' ? 'active' : ''} onClick={() => setPage('intel')}>
              Industry Intelligence
            </button>
            <button type="button" className={page === 'research' ? 'active' : ''} onClick={() => setPage('research')}>
              Research · Venture · Rubrics
            </button>
          </div>
        </nav>
        <div className="hero-content">
          <p className="eyebrow">
            {page === 'intel' ? 'Industry Search Workspace' : 'Research Presentation Workspace'}
          </p>
          <h1 className="hero-title">U.S. Battery Landscape Intelligence</h1>
        </div>
      </header>

      {page === 'intel' ? (
        <>
          <section className="grid three">
            <article className="card kpi">
              <p className="kpi-label">Organizations Tracked</p>
              <p className="kpi-value">{stats.organizations}</p>
            </article>
            <article className="card kpi">
              <p className="kpi-label">Value-Chain Segments</p>
              <p className="kpi-value">{stats.segments}</p>
            </article>
            <article className="card kpi">
              <p className="kpi-label">States Represented</p>
              <p className="kpi-value">{stats.states}</p>
            </article>
          </section>

          <section className="card">
            <div className="card-head">
              <h2>Industry Search</h2>
              <span className="count-chip">{filteredCompanies.length} results</span>
            </div>
            <div className="search-row">
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search company, location, segment, or type…"
              />
            </div>
            <div className="segment-filters">
              {['All', ...(payload?.segments ?? [])].map((segment) => (
                <button
                  key={segment}
                  type="button"
                  className={segment === activeSegment ? 'active' : ''}
                  onClick={() => setActiveSegment(segment)}
                >
                  {segment !== 'All' && (
                    <span className="dot" style={{ background: segmentColor(segment) }} />
                  )}
                  {segment}
                </button>
              ))}
            </div>
          </section>

          <section className={`card map-card${isMapFullscreen ? ' fullscreen' : ''}`}>
            <div className="card-head">
              <h2>Map View</h2>
              <div className="map-head-actions">
                <span className="count-chip">{mappedCompanies.length} located</span>
                <button
                  type="button"
                  className="map-toggle"
                  onClick={() => setIsMapFullscreen((value) => !value)}
                  aria-label={isMapFullscreen ? 'Exit full screen' : 'View full screen'}
                >
                  {isMapFullscreen ? (
                    <>
                      <span className="map-toggle-icon" aria-hidden="true">⤢</span> Exit full screen
                    </>
                  ) : (
                    <>
                      <span className="map-toggle-icon" aria-hidden="true">⤢</span> Full screen
                    </>
                  )}
                </button>
              </div>
            </div>
            <div className="map-shell">
              <div className="map-stage">
                <MapContainer ref={mapRef} center={US_CENTER} zoom={4} scrollWheelZoom className="leaflet-map">
                  <TileLayer
                    attribution='&copy; <a href="https://carto.com/attributions">CARTO</a> · &copy; OpenStreetMap contributors'
                    url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
                  />
                  {mappedCompanies.map((company, index) => (
                    <Marker
                      key={`${company.name}-${index}`}
                      position={[company.lat, company.lng]}
                      icon={pinIcon(company.segment)}
                    >
                      <Popup>
                        <strong>{company.name}</strong>
                        <br />
                        {company.location}
                        <br />
                        <span className="popup-tag" style={{ color: segmentColor(company.segment) }}>
                          {company.segment}
                        </span>{' '}
                        · {company.entity_type}
                        <br />
                        <span className={`basis ${isUsOwned(company.us_basis) ? 'us' : 'foreign'}`}>
                          {basisShort(company.us_basis)}
                        </span>
                      </Popup>
                    </Marker>
                  ))}
                </MapContainer>
              </div>
              <aside>
                <div className="card-head">
                  <h3>Visible Organizations</h3>
                  <span className="count-chip">{filteredCompanies.length}</span>
                </div>
                <ul>
                  {filteredCompanies.map((company, index) => (
                    <li key={`${company.name}-${index}`}>
                      <span className="dot" style={{ background: segmentColor(company.segment) }} />
                      <div>
                        <strong>{company.name}</strong>
                        <span>{company.location || 'Location unclassified'} · {company.segment} · {company.entity_type}</span>
                        <span className={`basis ${isUsOwned(company.us_basis) ? 'us' : 'foreign'}`}>
                          {basisShort(company.us_basis)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </aside>
            </div>
            <div className="legend">
              {usedSegments.map((segment) => (
                <span key={segment} className="legend-item">
                  <span className="dot" style={{ background: segmentColor(segment) }} />
                  {segment}
                </span>
              ))}
            </div>
          </section>
        </>
      ) : (
        <>
          <section className="grid two">
            <article className="card">
              <h2>Research Sources</h2>
              <ul className="preference-list">
                {payload?.sources?.map((source) => (
                  <li key={source}>{source}</li>
                ))}
              </ul>
            </article>
            <article className="card">
              <h2>Venture Funding Signals</h2>
              <ul className="preference-list">
                {payload?.venture_funding_signals?.map((item) => (
                  <li key={item.focus}>
                    <strong>{item.focus}</strong>
                    <span>{item.signal}</span>
                  </li>
                ))}
              </ul>
            </article>
          </section>

          <section className="card">
            <h2>Federal Spend by Value Chain</h2>
            <div className="bars">
              {payload?.funding_by_segment?.map((row) => (
                <div key={row.segment} className="bar-row">
                  <p>{row.segment}</p>
                  <div className="bar-track">
                    <span style={{ width: `${(row.usd_millions / maxFunding) * 100}%` }} />
                  </div>
                  <strong>${row.usd_millions}M</strong>
                </div>
              ))}
            </div>
          </section>

          <section className="card">
            <h2>Rubric Evaluation Framework</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Track</th>
                    <th>Criteria</th>
                    <th>Scoring Approach</th>
                  </tr>
                </thead>
                <tbody>
                  {payload?.rubric_framework?.map((item) => (
                    <tr key={item.track}>
                      <td>{item.track}</td>
                      <td>{item.criteria}</td>
                      <td>Bucketing + TRL weighted 1-5 scale</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card">
            <h2>Method Decision: Form Factor + Manufacturing Research</h2>
            <ul className="preference-list">
              <li>
                <strong>Phase 1 (Method baseline)</strong>
                <span>Evaluate manufacturing methods chemistry-agnostically by throughput, yield risk, capex intensity, and maturity.</span>
              </li>
              <li>
                <strong>Phase 2 (Company overlay)</strong>
                <span>Score each company on method execution quality, partnerships, and plant deployment evidence.</span>
              </li>
              <li>
                <strong>Phase 3 (Chemistry interaction)</strong>
                <span>Apply chemistry-specific penalties/bonuses (materials constraints, safety controls, scale constraints).</span>
              </li>
            </ul>
          </section>

          <section className="card">
            <div className="card-head">
              <h2>Full Organization Directory</h2>
              <span className="count-chip">{payload?.companies?.length ?? 0} organizations</span>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Company Name</th>
                    <th>Location</th>
                    <th>Supply Chain</th>
                    <th>Type of Company</th>
                    <th>U.S. Basis</th>
                  </tr>
                </thead>
                <tbody>
                  {(payload?.companies ?? []).map((company, index) => (
                    <tr key={`${company.name}-${index}`}>
                      <td>{company.name}</td>
                      <td>{company.location || 'Unclassified'}</td>
                      <td>{company.segment}</td>
                      <td>{company.entity_type}</td>
                      <td>
                        <span className={`basis ${isUsOwned(company.us_basis) ? 'us' : 'foreign'}`}>
                          {basisShort(company.us_basis)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </main>
  )
}

export default App
