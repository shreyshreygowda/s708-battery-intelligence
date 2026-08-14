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
        </nav>
        <div className="hero-content">
          <p className="eyebrow">Industry Search Workspace</p>
          <h1 className="hero-title">U.S. Battery Landscape Intelligence</h1>
        </div>
      </header>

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
    </main>
  )
}

export default App
