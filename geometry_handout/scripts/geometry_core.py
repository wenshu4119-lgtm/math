"""Euclidean constructions for the figure definitions."""

from math import atan2, cos, degrees, hypot, isclose, radians, sin, sqrt


def add(a, b):
    return a[0] + b[0], a[1] + b[1]


def sub(a, b):
    return a[0] - b[0], a[1] - b[1]


def scale(a, factor):
    return a[0] * factor, a[1] * factor


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1]


def cross(a, b):
    return a[0] * b[1] - a[1] * b[0]


def length(a):
    return hypot(*a)


def unit(a):
    norm = length(a)
    if norm == 0:
        raise ValueError("Cannot normalize a zero-length segment")
    return scale(a, 1 / norm)


def lerp(a, b, fraction):
    """Point a + fraction * (b - a), allowing extension."""
    return add(a, scale(sub(b, a), fraction))


def midpoint(a, b):
    return lerp(a, b, 0.5)


def cardinal_trig(angle):
    """Use exact radicals for familiar constructible angles."""
    angle %= 360
    special = {
        0: (1, 0), 30: (sqrt(3)/2, 1/2), 45: (sqrt(2)/2, sqrt(2)/2),
        60: (1/2, sqrt(3)/2), 90: (0, 1),
    }
    quadrant, local = divmod(angle, 90)
    c, s = special[local] if local in special else (cos(radians(local)), sin(radians(local)))
    return [(c, s), (-s, c), (-c, -s), (s, -c)][int(quadrant)]


def rotate(point, center, degrees):
    """Rotate about center, with positive degrees counterclockwise."""
    x, y = sub(point, center)
    c, s = cardinal_trig(degrees)
    return add(center, (c*x - s*y, s*x + c*y))


def circle_point(center, radius, degrees):
    if radius <= 0:
        raise ValueError("A circle radius must be positive")
    return rotate(add(center, (radius, 0)), center, degrees)


def intersect(a, b, c, d):
    """Intersection of the infinite lines ab and cd."""
    ab, cd = sub(b, a), sub(d, c)
    if abs(cross(unit(ab), unit(cd))) < 1e-12:
        raise ValueError("Parallel lines have no unique intersection")
    return lerp(a, b, cross(sub(c, a), cd) / cross(ab, cd))


def project(point, a, b):
    """Orthogonal projection to the infinite line ab."""
    direction = unit(sub(b, a))
    return add(a, scale(direction, dot(sub(point, a), direction)))


def reflect(point, a, b):
    return lerp(point, project(point, a, b), 2)


def angle_bisector_point(vertex, left, right, distance):
    """Point on the bisector of the smaller non-straight angle."""
    left, right = unit(sub(left, vertex)), unit(sub(right, vertex))
    if isclose(abs(dot(left, right)), 1, abs_tol=1e-12):
        raise ValueError("An angle bisector requires non-collinear rays")
    return add(vertex, scale(unit(add(left, right)), distance))


def tangent_points(center, radius, point):
    """The two points of tangency from an exterior point."""
    direction = sub(point, center)
    distance = length(direction)
    if not 0 < radius < distance:
        raise ValueError("Expected an exterior point and a positive radius")
    u = unit(direction)
    normal = -u[1], u[0]
    base = add(center, scale(u, radius ** 2 / distance))
    half = radius * sqrt(1 - (radius / distance) ** 2)
    return add(base, scale(normal, half)), add(base, scale(normal, -half))


def minor_angle(a, o, b):
    u, v = unit(sub(a, o)), unit(sub(b, o))
    return degrees(atan2(abs(cross(u, v)), dot(u, v)))
