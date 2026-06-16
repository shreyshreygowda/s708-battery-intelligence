import { useEffect, useMemo, useState } from 'react'

function App() {
  const [payload, setPayload] = useState(null)
  const [page, setPage] = useState('intel')
  const [activeSegment, setActiveSegment] = useState('All')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState({ loading: true, error: '' })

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

  const filteredCompanies = useMemo(() => {
    const rows = payload?.companies ?? []
    return rows.filter((company) => {
      const segmentMatch = activeSegment === 'All' || company.segment === activeSegment
      const queryMatch =
        query.trim() === '' ||
        company.name.toLowerCase().includes(query.toLowerCase()) ||
        company.segment.toLowerCase().includes(query.toLowerCase()) ||
        company.entity_type.toLowerCase().includes(query.toLowerCase())
      return segmentMatch && queryMatch
    })
  }, [payload, activeSegment, query])

  const maxFunding = useMemo(() => {
    const values = payload?.funding_by_segment.map((row) => row.usd_millions) ?? [1]
    return Math.max(...values)
  }, [payload])

  if (status.loading) return <main className="state">Loading dashboard vision...</main>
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
          <p className="brand">Syndicate 708 · Battery Intelligence</p>
          <div className="nav-actions">
            <button type="button" className={page === 'intel' ? 'active' : ''} onClick={() => setPage('intel')}>
              Industry Intelligence
            </button>
            <button type="button" className={page === 'research' ? 'active' : ''} onClick={() => setPage('research')}>
              Research + Venture + Rubrics
            </button>
          </div>
        </nav>
        <div className="hero-content">
          <p className="eyebrow">{page === 'intel' ? 'Industry Search Workspace' : 'Research Presentation Workspace'}</p>
          <h1>U.S. Battery Landscape Intelligence Platform</h1>
          <p>
            Live dummy-data prototype that mirrors the final dynamic system for battery ecosystem
            search, funding pattern analysis, and investment-oriented evaluation.
          </p>
        </div>
      </header>

      {page === 'intel' ? (
        <>
          <section className="grid three">
            {(payload?.kpis ?? []).map((kpi) => (
              <article key={kpi.label} className="card kpi">
                <p className="kpi-label">{kpi.label}</p>
                <p className="kpi-value">{kpi.value}</p>
              </article>
            ))}
          </section>

          <section className="card">
            <h2>Industry Search</h2>
            <div className="search-row">
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search company, segment, or type..."
              />
              <span>{filteredCompanies.length} results</span>
            </div>
            <div className="segment-filters">
              {['All', ...(payload?.segments ?? [])].map((segment) => (
                <button
                  key={segment}
                  type="button"
                  className={segment === activeSegment ? 'active' : ''}
                  onClick={() => setActiveSegment(segment)}
                >
                  {segment}
                </button>
              ))}
            </div>
          </section>

          <section className="grid two">
            <article className="card">
              <h2>Map View (Prototype)</h2>
              <div className="map-shell">
                <div className="map-stage">
                  {filteredCompanies.map((company) => (
                    <button
                      key={company.name}
                      type="button"
                      className="map-node"
                      style={{ left: `${company.map_x}%`, top: `${company.map_y}%` }}
                      title={`${company.name} · ${company.segment}`}
                    >
                      <span />
                    </button>
                  ))}
                  <p>Node preview for future geocoded map</p>
                </div>
                <aside>
                  <h3>Visible Organizations</h3>
                  <ul>
                    {filteredCompanies.slice(0, 14).map((company) => (
                      <li key={company.name}>
                        <strong>{company.name}</strong>
                        <span>{company.segment}</span>
                      </li>
                    ))}
                  </ul>
                </aside>
              </div>
            </article>

            <article className="card">
              <h2>Federal Spend by Value Chain</h2>
              <div className="bars">
                {payload?.funding_by_segment.map((row) => (
                  <div key={row.segment} className="bar-row">
                    <p>{row.segment}</p>
                    <div className="bar-track">
                      <span style={{ width: `${(row.usd_millions / maxFunding) * 100}%` }} />
                    </div>
                    <strong>${row.usd_millions}M</strong>
                  </div>
                ))}
              </div>
            </article>
          </section>

          <section className="card">
            <h2>All Dummy Intake Data</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Company Name</th>
                    <th>Location</th>
                    <th>Supply Chain</th>
                    <th>Type of Company</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCompanies.map((company) => (
                    <tr key={company.name}>
                      <td>{company.name}</td>
                      <td>{company.location || 'Pending'}</td>
                      <td>{company.segment}</td>
                      <td>{company.entity_type}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <>
          <section className="grid two">
            <article className="card">
              <h2>Research Sources</h2>
              <ul className="preference-list">
                {payload?.sources.map((source) => (
                  <li key={source}>{source}</li>
                ))}
              </ul>
            </article>
            <article className="card">
              <h2>Venture Funding Signals (Dummy)</h2>
              <ul className="preference-list">
                {payload?.venture_funding_signals.map((item) => (
                  <li key={item.focus}>
                    <strong>{item.focus}</strong>
                    <span>{item.signal}</span>
                  </li>
                ))}
              </ul>
            </article>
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
                  {payload?.rubric_framework.map((item) => (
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
        </>
      )}
    </main>
  )
}

export default App
