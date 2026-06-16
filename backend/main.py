from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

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
def dashboard() -> dict:
    raw_names = [
        "Cirba Solutions",
        "Solid Power",
        "Albemarle",
        "Nth Cycle",
        "Cabot",
        "Koura",
        "ICL",
        "ABTC",
        "Novoni",
        "Mitra Chem",
        "Standard Lithium",
        "Honeywell",
        "Revex",
        "Sila",
        "Li Industries",
        "Entek",
        "Forge Battery",
        "Solvay",
        "Syensqo",
        "EnerSys",
        "DOW",
        "Ascend Elements",
        "Birla Carbon",
        "Braskem",
        "Group14",
        "Talon Metals Corp",
        "Blue Whale Materials",
        "Form Energy",
        "Element 25",
        "South 32",
        "Clarios",
        "nanograf",
        "Urbix",
        "6K",
        "Microporous",
        "Anovion",
        "TerraVolta",
        "BlueOval SK",
        "Syrah",
        "Redwood materials",
        "Li Cycle",
        "ioneer",
        "Lithium Americas",
        "ultium cells",
        "eos",
        "Kore Power",
        "aspen aerogels",
        "Argonne National Laboratory",
        "Brookhaven National Laboratory",
        "National Renewable Energy Laboratory",
        "Oak Ridge National Laboratory",
        "Pacific Northwest National Laboratory",
    ]
    lab_names = {
        "Argonne National Laboratory",
        "Brookhaven National Laboratory",
        "National Renewable Energy Laboratory",
        "Oak Ridge National Laboratory",
        "Pacific Northwest National Laboratory",
    }
    segments = [
        "Unclassified",
        "Raw Materials",
        "Cathode/Anode Materials",
        "Electrolytes & Separators",
        "Cell Manufacturing",
        "Pack + BMS",
        "Recycling",
        "R&D Institutions",
    ]
    companies = []
    for idx, name in enumerate(raw_names):
        if name in lab_names:
            segment = "R&D Institutions"
            entity_type = "National Lab"
        else:
            segment = "Unclassified"
            entity_type = "Company"
        companies.append(
            {
                "name": name,
                "location": "",
                "segment": segment,
                "entity_type": entity_type,
                "map_x": 10 + ((idx * 13) % 80),
                "map_y": 16 + ((idx * 17) % 66),
            }
        )

    return {
        "kpis": [
            {"label": "Organizations Tracked", "value": str(len(companies))},
            {"label": "Rows Classified", "value": "5 / 52"},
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
