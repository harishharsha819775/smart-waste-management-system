"""Waste categories and classification recommendations."""

CATEGORIES = {
    "Biodegradable": {
        "description": "Organic materials that can naturally break down.",
        "examples": "Food scraps, fruit peels, coffee grounds, and garden trimmings.",
        "recommendation": "Keep it separate for composting or an organic-waste facility.",
        "tone": "lime",
    },
    "Recyclable": {
        "description": "Clean materials that can be processed into new products.",
        "examples": "Clean paper, cardboard, glass bottles, and metal cans.",
        "recommendation": "Rinse, sort by material, and use your local recycling collection.",
        "tone": "green",
    },
    "Non-recyclable": {
        "description": "Mixed or contaminated waste that is not accepted for recycling.",
        "examples": "Soiled packaging, some multilayer wrappers, and broken ceramics.",
        "recommendation": "Check local guidance and use the designated residual-waste bin.",
        "tone": "slate",
    },
    "Hazardous": {
        "description": "Household materials that need a specialist collection route.",
        "examples": "Batteries, paint, cleaning chemicals, and fluorescent bulbs.",
        "recommendation": "Keep it in safe, labeled packaging; never put it in household recycling.",
        "tone": "amber",
    },
}
