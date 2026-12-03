"""Construct the cut-and-extend figures from their geometric givens."""

from math import hypot, sqrt

from geometry_core import intersect, length, lerp, midpoint, project, sub


def cut_on_ray(a, b, c):
    """E is on AB with AE = AC, and D is the internal bisector's foot on BC."""
    ab, ac = length(sub(b, a)), length(sub(c, a))
    return {
        "A": a, "B": b, "C": c,
        "D": lerp(b, c, ab / (ab + ac)),
        "E": lerp(a, b, ac / ab),
    }


def triangle_diagram(points, *, right=()):
    return dict(
        points=points, base=["AEB", "BDC", "CA", "AD"], aux=["ED"], hidden=["E"],
        equal=[("AE", "AC")], angles=[(("B", "A", "D"), ("D", "A", "C"))],
        right=right, highlights=["EAD", "CAD"],
    )


def mother_triangle():
    bd, dc = 4, 3
    d, b, c, e = (0, 0), (bd, 0), (-dc, 0), (0, dc)
    be = hypot(bd, dc)
    ab = be * bd / (bd - dc)
    a = lerp(b, e, ab / be)
    return triangle_diagram({"A": a, "B": b, "C": c, "D": d, "E": e},
                            right=[("B", "D", "E")])


def trapezoid_variant():
    leg, difference = 13, 10
    height = sqrt(leg ** 2 - (difference / 2) ** 2)
    # Perpendicular diagonals in the axis-symmetric trapezoid give sum of bases = 2h.
    top, bottom = height - difference / 2, height + difference / 2
    a, b, c, d = (-top/2, height), (-bottom/2, 0), (bottom/2, 0), (top/2, height)
    points = {
        "A": a, "B": b, "C": c, "D": d,
        "H": project(a, b, c), "K": project(d, b, c),
        "M": midpoint(a, d), "N": midpoint(b, c), "O": intersect(a, c, b, d),
    }
    return dict(
        points=points, base=["ABHKCDA", "AOC", "BOD"], aux=["AH", "DK", "MON"],
        hidden=["H", "K", "M", "N"], equal=[("AB", "CD")],
        right=[("A", "H", "B"), ("D", "K", "C"), ("B", "O", "C")],
        parallel=[("AD", "BC")], highlights=["AHB", "DKC"],
    )


FIGURES = {
    "02_segment_model": triangle_diagram(cut_on_ray((0, 0), (10, 0), (3, 4))),
    "02_segment_example": mother_triangle(),
    "02_segment_variant": trapezoid_variant(),
}
