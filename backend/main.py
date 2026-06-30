import math

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from data import CITY_COORDS, COMPANIES

app = FastAPI(title="S708 Battery Intelligence API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/dashboard")
@app.get("/dashboard")
def dashboard() -> dict:
    # Spread companies that share the same city so their pins don't stack
    # exactly on top of one another. The offset is deterministic per city.
    seen_per_city: dict[str, int] = {}
    companies = []
    for name, location, segment, entity_type, us_basis in COMPANIES:
        coords = CITY_COORDS.get(location)
        lat = lng = None
        if coords:
            order = seen_per_city.get(location, 0)
            seen_per_city[location] = order + 1
            if order:
                angle = order * 2.399963  # golden angle in radians
                radius = 0.012 * ((order + 1) ** 0.5)
                lat = coords[0] + radius * math.cos(angle)
                lng = coords[1] + radius * math.sin(angle)
            else:
                lat, lng = coords[0], coords[1]
        companies.append(
            {
                "name": name,
                "location": location,
                "segment": segment,
                "entity_type": entity_type,
                "us_basis": us_basis,
                "lat": lat,
                "lng": lng,
            }
        )

    segments = sorted({company["segment"] for company in companies})
    mapped_count = sum(1 for company in companies if company["lat"] is not None)

    return {
        "kpis": [
            {"label": "Organizations Tracked", "value": str(len(companies))},
            {"label": "Mapped to Location", "value": f"{mapped_count} / {len(companies)}"},
            {"label": "Federal Spend Modeled", "value": "$1.24B (Dummy)"},
        ],
        "segments": segments,
        "funding_by_segment": [
            {"segment": "Raw Materials", "usd_millions": 210},
            {"segment": "Cathode/Anode Materials", "usd_millions": 268},
            {"segment": "Electrolytes & Separators", "usd_millions": 124},
            {"segment": "Cell Manufacturing", "usd_millions": 332},
            {"segment": "Pack + BMS", "usd_millions": 116},
            {"segment": "Recycling", "usd_millions": 190},
        ],
        "agency_focus": [
            {"agency": "DOE", "focus": "Scale-up grants for lithium-ion improvements, cathode, and domestic processing."},
            {"agency": "DOD", "focus": "Resilient supply for defense systems, novel chemistries for specialized missions."},
            {"agency": "NSF", "focus": "Early-stage materials research and translational university spinouts."},
            {"agency": "NASA", "focus": "High-reliability energy storage for aerospace, safety-critical environments."},
        ],
        "venture_funding_signals": [
            {"focus": "Battery manufacturing", "signal": "Strong growth-stage rounds, capex-heavy deployments."},
            {"focus": "Recycling", "signal": "Large strategic rounds tied to offtake and policy tailwinds."},
            {"focus": "Next-gen chemistries", "signal": "Higher technical risk, concentrated specialist investors."},
        ],
        "rubric_framework": [
            {"track": "Chemistry", "criteria": "Energy density, cycle life, thermal stability, safety, scalability, resilience, cost, TRL"},
            {"track": "Form factor", "criteria": "Pack density, thermal management, safety, manufacturability, packing efficiency, cost"},
            {"track": "Manufacturing", "criteria": "Company process maturity vs benchmark method performance"},
            {"track": "Applications", "criteria": "Weight each criterion by use-case priorities and derive opportunity score"},
        ],
        "sources": [
            "2021-2024 Quadrennial Supply Chain Review (White House)",
            "Overview of U.S. Battery Supply Chain",
            "NAATBatt Lithium-Ion Supply Chain Database",
        ],
        "companies": companies,
    }
