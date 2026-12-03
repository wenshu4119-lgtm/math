"""Small before/after diagrams for the eight first-construction cues."""

from geometry_core import (
    add, angle_bisector_point, circle_point, intersect, lerp, midpoint, project,
    reflect, rotate, scale, sub, unit,
)


mid_a, mid_b, mid_c = (-3, 4), (-7, 0), (7, 0)
mid_m = midpoint(mid_b, mid_c)
mid_n = lerp(mid_a, mid_m, 2)

origin = (0, 0)
bis_a = (7, 0)
bis_b = rotate(bis_a, origin, 74)
bis_p = angle_bisector_point(origin, bis_a, bis_b, 5.3)
bis_d = project(bis_p, origin, bis_a)
bis_e = project(bis_p, origin, bis_b)

sim_a, sim_b, sim_c = (0, 7), (-5, 0), (6, 0)
sim_d = lerp(sim_a, sim_b, 0.43)
parallel_through_d = add(sim_d, sub(sim_c, sim_b))
sim_e = intersect(sim_d, parallel_through_d, sim_a, sim_c)

alt_a, alt_b, alt_c = (-3, 4), (-5, 0), (5, 0)
alt_h = project(alt_a, alt_b, alt_c)

tan_t = circle_point(origin, 3.1, 51)
radius_direction = unit(tan_t)
tangent_direction = (radius_direction[1], -radius_direction[0])
tan_p = add(tan_t, scale(tangent_direction, 4.4))
tan_x = add(tan_t, scale(tangent_direction, -2.5))

fixed_a, fixed_b = (-4, 0), (4, 0)
fixed_o = midpoint(fixed_a, fixed_b)
fixed_p = circle_point(fixed_o, 4, 62)

ref_a, ref_b = (-3, 3), (5, 5)
ref_x, ref_y = (-5.6, 0), (6.5, 0)
ref_c = reflect(ref_a, ref_x, ref_y)
ref_h = project(ref_a, ref_x, ref_y)
ref_p = intersect(ref_c, ref_b, ref_x, ref_y)

rot_a, rot_b = (6, 0), circle_point(origin, 4.2, -27)
rot_c = rotate(rot_a, origin, 60)
rot_d = rotate(rot_b, origin, 60)


FIGURES = {
    "01_midpoint": {
        "points": {"A": mid_a, "B": mid_b, "C": mid_c, "M": mid_m, "N": mid_n},
        "base": ["ABCA", "AM"],
        "aux": ["MN", "CN"],
        "hidden": ["N"],
        "equal": [("BM", "MC"), ("AM", "MN")],
        "angles": [(("A", "M", "B"), ("N", "M", "C"))],
        "highlights": ["AMB", "NMC"],
    },
    "01_bisector": {
        "points": {"O": origin, "A": bis_a, "B": bis_b, "P": bis_p, "D": bis_d, "E": bis_e},
        "base": ["AOB", "OP"],
        "aux": ["PD", "PE"],
        "hidden": ["D", "E"],
        "angles": [(("A", "O", "P"), ("P", "O", "B"))],
        "right": [("O", "D", "P"), ("O", "E", "P")],
        "highlights": ["ODP", "OEP"],
    },
    "01_similarity": {
        "points": {"A": sim_a, "B": sim_b, "C": sim_c, "D": sim_d, "E": sim_e},
        "base": ["ABCA"],
        "aux": ["DE"],
        "hidden": ["E"],
        "parallel": [("DE", "BC")],
        "highlights": ["ABC", "ADE"],
    },
    "01_altitude": {
        "points": {"A": alt_a, "B": alt_b, "C": alt_c, "H": alt_h},
        "base": ["ABCA"],
        "aux": ["AH"],
        "hidden": ["H"],
        "right": [("B", "A", "C"), ("A", "H", "C")],
        "highlights": ["ABH", "AHC"],
    },
    "01_tangent": {
        "points": {"O": origin, "T": tan_t, "P": tan_p, "X": tan_x},
        "base": ["XTP"],
        "aux": ["OT"],
        "unmarked": ["X"],
        "circles": [("O", "T")],
        "right": [("O", "T", "P")],
    },
    "01_fixed_angle": {
        "points": {"A": fixed_a, "B": fixed_b, "O": fixed_o, "P": fixed_p},
        "base": ["APBA"],
        "aux_circles": [("O", "A")],
        "hidden": ["O"],
        "right": [("A", "P", "B")],
    },
    "01_reflection": {
        "points": {
            "A": ref_a, "B": ref_b, "C": ref_c, "H": ref_h, "P": ref_p,
            "X": ref_x, "Y": ref_y,
        },
        "base": ["XY", "APB"],
        "aux": ["AHC", "CP"],
        "hidden": ["C", "H"],
        "unmarked": ["X", "Y"],
        "equal": [("AH", "HC")],
        "right": [("A", "H", "P")],
        "highlights": ["AHP", "CHP"],
    },
    "01_rotation": {
        "points": {"O": origin, "A": rot_a, "B": rot_b, "C": rot_c, "D": rot_d},
        "base": ["OACO", "OBDO"],
        "aux": ["AB", "CD"],
        "equal": [("OA", "OC", "AC"), ("OB", "OD", "BD")],
        "angles": [(("O", "A", "C"), ("O", "B", "D"))],
        "highlights": ["OAB", "OCD"],
    },
}
