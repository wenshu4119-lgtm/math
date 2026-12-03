"""Diagrams for the doubled-median lesson."""

from geometry_core import lerp, midpoint


def doubled_median(vertex, left, right):
    center = midpoint(left, right)
    image = lerp(vertex, center, 2)
    return {
        "A": vertex,
        "B": left,
        "C": right,
        "M": center,
        "N": image,
    }


MODEL_POINTS = doubled_median((-2, 4), (-5, 0), (5, 0))
EXAMPLE_POINTS = doubled_median((0, 0), (5, 0), (-36 / 5, 48 / 5))

FIGURES = {
    "02_median_model": {
        "points": MODEL_POINTS,
        "base": ["ABCA", "AM"],
        "aux": ["MN", "CN"],
        "hidden": ["N"],
        "equal": [("BM", "MC"), ("AM", "MN")],
        "angles": [(("A", "M", "B"), ("N", "M", "C"))],
        "highlights": ["AMB", "NMC"],
    },
    "02_median_example": {
        "points": EXAMPLE_POINTS,
        "base": ["ABCA", "AM"],
        "aux": ["MN", "CN"],
        "hidden": ["N"],
        "equal": [("BM", "MC"), ("AM", "MN")],
        "angles": [(("A", "M", "B"), ("N", "M", "C"))],
        "highlights": ["AMB", "NMC"],
    },
    "02_median_variant": {
        "points": {
            "A": (-4, 0),
            "B": (0, -3),
            "C": (4, 0),
            "D": (0, 3),
            "O": (0, 0),
        },
        "base": ["ABCDA", "AC", "BOD"],
        "aux": ["OD"],
        "equal": [("AO", "OC")],
        "right": [("A", "O", "B")],
        "highlights": ["AOB", "COD"],
        "parallel": [("AB", "CD")],
    },
}
