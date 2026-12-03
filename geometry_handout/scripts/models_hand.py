"""Coordinate constructions for the hand-in-hand rotation chapter."""

from geometry_core import intersect, lerp, midpoint, rotate


def standard_model():
    points = {'O': (0, 0), 'A': (5, 0), 'C': (3, 3)}
    points['B'] = rotate(points['A'], points['O'], 90)
    points['D'] = rotate(points['C'], points['O'], 90)
    points['H'] = intersect(points['A'], points['C'], points['B'], points['D'])
    return dict(
        points=points,
        base=['AOB', 'COD'],
        aux=['ACH', 'DBH'],
        equal=[('OA', 'OB'), ('OC', 'OD')],
        right=[('A', 'O', 'B'), ('C', 'O', 'D')],
        hidden=['H'],
        highlights=['OAC', 'OBD'],
    )


def square_example():
    side = 8
    extension = 6
    points = {'A': (0, 0), 'B': (side, 0), 'C': (side, side), 'D': (0, side)}
    points['E'] = lerp(points['B'], points['C'], extension / side)
    points['F'] = lerp(points['A'], points['B'], extension / side)
    points['O'] = midpoint(points['A'], points['C'])
    points['H'] = intersect(points['A'], points['E'], points['D'], points['F'])
    return dict(
        points=points,
        base=['ABCDA', 'AHE', 'DHF'],
        aux=['AOC', 'BOD'],
        equal=[('BE', 'AF')],
        right=[('A', 'B', 'E'), ('D', 'A', 'F')],
        hidden=['O'],
        highlights=['ABE', 'DAF'],
    )


def hexagon_variant():
    center = (0, 0)
    vertex = (4, 0)
    points = {'O': center}
    points.update({name: rotate(vertex, center, index * 60)
                   for index, name in enumerate('ABCDEF')})
    points['P'] = lerp(points['A'], points['C'], 1 / 3)
    points['Q'] = rotate(points['P'], center, 60)
    points['M'] = midpoint(points['A'], points['C'])
    return dict(
        points=points,
        base=['ABCDEFA', 'APC', 'AOB', 'POQ'],
        aux=['BQD', 'BM'],
        equal=[('OP', 'OQ')],
        angles=[(('P', 'O', 'Q'), ('A', 'O', 'B'))],
        hidden=['M'],
        highlights=['OAP', 'OBQ'],
    )


FIGURES = {
    '02_hand_model': standard_model(),
    '02_hand_example': square_example(),
    '02_hand_variant': hexagon_variant(),
}
