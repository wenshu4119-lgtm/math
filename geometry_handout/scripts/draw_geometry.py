"""Render paired before/after diagrams from the constructions in models_*.py."""

import argparse
import importlib
from math import atan2, cos, hypot, isclose, isfinite, radians, sin, tau
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.font_manager import FontProperties, fontManager
from matplotlib.patches import Arc, Circle, Polygon
from matplotlib.path import Path as PlotPath
from matplotlib.transforms import Bbox

from geometry_core import add, cross, dot, length, lerp, minor_angle, scale, sub, unit


ROOT = Path(__file__).resolve().parents[1]
BLACK = "#111827"
RED = "#DC2626"
FILLS = ("#93C5FD", "#FDE68A")
LINEWIDTH = 2.0
DASH = (0, (5, 3))
DPI = 300


def chinese_font(requested=None):
    """Prefer a real CJK font and embed its outlines in the SVG."""
    if requested:
        filename = Path(requested).expanduser()
        if not filename.is_file():
            raise FileNotFoundError(filename)
        return FontProperties(fname=str(filename))

    for name in ("Microsoft YaHei", "Noto Sans CJK SC", "Source Han Sans SC", "PingFang SC",
                 "SimHei", "WenQuanYi Zen Hei"):
        match = next((f for f in fontManager.ttflist if f.name == name), None)
        if match:
            return FontProperties(fname=match.fname)
    for filename in (Path("C:/Windows/Fonts/msyh.ttc"),
                     Path("/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc")):
        if filename.exists():
            return FontProperties(fname=str(filename))
    raise RuntimeError("No CJK font detected. Pass --font with a Chinese TTF/OTF/TTC file.")


def edges(paths):
    for path in paths:
        yield from zip(path, path[1:])


def segment(points, edge):
    a, b = edge
    vector = sub(points[b], points[a])
    if length(vector) < 1e-10:
        raise ValueError(f"Zero-length segment {a}{b}")
    return points[a], points[b], vector


def validate(name, definition):
    """Verify every visible equality, angle, and right-angle mark against the coordinates."""
    points = definition["points"]
    if any(not all(isfinite(x) for x in p) or len(p) != 2 for p in points.values()):
        raise ValueError(f"{name}: invalid point")
    for a, b in edges([*definition.get("base", ()), *definition.get("aux", ())]):
        segment(points, (a, b))
    for field in ("hidden", "unmarked"):
        for symbol in definition.get(field, ()):
            if symbol not in points:
                raise ValueError(f"{name}: unknown point {symbol}")
    for field in ("circles", "aux_circles"):
        for a, b in definition.get(field, ()):
            segment(points, (a, b))
    for path in definition.get("highlights", ()):
        vertices = [points[symbol] for symbol in path]
        area2 = sum(cross(a, b) for a, b in zip(vertices, vertices[1:] + vertices[:1]))
        if len(vertices) < 3 or abs(area2) < 1e-9:
            raise ValueError(f"{name}: degenerate highlight {path}")
    for group in definition.get("equal", ()):
        lengths = [length(segment(points, edge)[2]) for edge in group]
        if not lengths or not all(isclose(v, lengths[0], abs_tol=1e-8) for v in lengths):
            raise ValueError(f"{name}: false equal-segment mark {group}")
    for group in definition.get("parallel", ()):
        directions = [unit(segment(points, edge)[2]) for edge in group]
        if not directions or not all(abs(cross(v, directions[0])) < 1e-8 for v in directions):
            raise ValueError(f"{name}: false parallel mark {group}")
    for triple in definition.get("right", ()):
        a, o, b = (points[symbol] for symbol in triple)
        if not isclose(minor_angle(a, o, b), 90, abs_tol=1e-7):
            raise ValueError(f"{name}: false right-angle mark {triple}")
    for group in definition.get("angles", ()):
        angles = [minor_angle(*(points[symbol] for symbol in triple)) for triple in group]
        if not angles or not all(isclose(v, angles[0], abs_tol=1e-7) for v in angles):
            raise ValueError(f"{name}: false equal-angle mark {group}")


def on_ray_in_drawing(points, start, end, drawn):
    """Check if a drawn segment leaves start in the direction of end."""
    start, end = points[start], points[end]
    direction = unit(sub(end, start))
    for a, b in drawn:
        ap, bp = sub(a, start), sub(b, start)
        if max(abs(cross(ap, direction)), abs(cross(bp, direction))) > 1e-8:
            continue
        lo, hi = sorted((dot(ap, direction), dot(bp, direction)))
        if lo <= 1e-8 and hi > 1e-8:
            return True
    return False


def hull(points):
    """Counterclockwise convex hull used for outward label directions."""
    ordered = sorted(set(points))
    if len(ordered) < 3:
        return ordered

    def half(group):
        chain = []
        for point in group:
            while len(chain) > 1 and cross(sub(chain[-1], chain[-2]), sub(point, chain[-1])) <= 0:
                chain.pop()
            chain.append(point)
        return chain

    return half(ordered)[:-1] + half(reversed(ordered))[:-1]


def outward(point, boundary, center):
    if point in boundary and len(boundary) >= 3:
        i = boundary.index(point)
        u = unit(sub(point, boundary[i-1]))
        v = unit(sub(boundary[(i+1) % len(boundary)], point))
        normal = add((u[1], -u[0]), (v[1], -v[0]))
    else:
        normal = sub(point, center)
    return unit(normal) if length(normal) > 1e-9 else (0, 1)


def hits(box, segment_list):
    for a, b in segment_list:
        if (box.contains(*a) or box.contains(*b) or
                PlotPath([a, b]).intersects_bbox(box, filled=False)):
            return True
    return False


def annotate(ax, points, visible, segments, font, renderer, prefix):
    """Place labels outside the hull where possible, rejecting any geometric collision."""
    to_pixel, to_data = ax.transData, ax.transData.inverted()
    coords = {k: tuple(to_pixel.transform(points[k])) for k in visible}
    all_points = list(coords.values())
    if not all_points:
        return
    boundary = hull(all_points)
    center = tuple(sum(p[axis] for p in all_points) / len(all_points) for axis in (0, 1))
    display_segments = [(tuple(to_pixel.transform(a)), tuple(to_pixel.transform(b)))
                        for a, b in segments]
    placed = []
    bounds = ax.get_window_extent(renderer).padded(-3)
    radius = ax.figure.dpi / 72 * 3.7
    dot_boxes = [Bbox.from_extents(x-radius, y-radius, x+radius, y+radius)
                 for x, y in all_points]
    directions = (0, 22.5, -22.5, 45, -45, 67.5, -67.5, 90, -90,
                  112.5, -112.5, 135, -135, 157.5, -157.5, 180)
    for key, point in coords.items():
        item = ax.text(0, 0, visible[key], color=BLACK, ha="center", va="center",
                       fontproperties=font, fontsize=10.4, fontweight="bold", zorder=8)
        normal = outward(point, boundary, center)
        start = atan2(normal[1], normal[0])
        for distance in (10, 13, 16, 20, 25, 32, 40, 52):
            distance *= ax.figure.dpi / 72
            for turn in directions:
                angle = start + radians(turn)
                target = add(point, (distance*cos(angle), distance*sin(angle)))
                item.set_position(to_data.transform(target))
                bbox = item.get_window_extent(renderer).padded(1.0)
                if (bounds.contains(*bbox.min) and bounds.contains(*bbox.max)
                        and not any(bbox.overlaps(other) for other in (*dot_boxes, *placed))
                        and not hits(bbox, display_segments)):
                    placed.append(bbox)
                    break
            else:
                continue
            break
        else:
            item.remove()
            raise ValueError(f"{prefix}: no collision-free position for vertex {key}")


def panel(ax, definition, solution, extent, unit_size, font, renderer, name):
    points = definition["points"]
    base = list(definition.get("base", ()))
    aux = list(definition.get("aux", ())) if solution else []
    circles = list(definition.get("circles", ()))
    aux_circles = list(definition.get("aux_circles", ())) if solution else []
    omitted = set(definition.get("unmarked", ()))
    if not solution:
        omitted.update(definition.get("hidden", ()))
    labels = {k: definition.get("labels", {}).get(k, k) for k in points if k not in omitted}
    coordinates = [(points[a], points[b]) for a, b in edges(base + aux)]
    collisions = list(coordinates)

    def draw_path(coords, color, width, dash="-", order=3, collision=True):
        ax.plot(*zip(*coords), color=color, linewidth=width, linestyle=dash,
                solid_capstyle="round", dash_capstyle="round", zorder=order)
        if collision:
            collisions.extend(zip(coords, coords[1:]))

    ax.set_xlim(*extent[:2])
    ax.set_ylim(*extent[2:])
    ax.set_aspect("equal", adjustable="box")
    ax.set_axis_off()
    if solution:
        for i, path in enumerate(definition.get("highlights", ())):
            ax.add_patch(Polygon([points[k] for k in path], closed=True, linewidth=0,
                                 facecolor=FILLS[i % len(FILLS)], alpha=.44, zorder=1))
    active_aux = {frozenset(edge) for edge in edges(aux)}
    for paths, color, dash in ((base, BLACK, "-"), (aux, RED, DASH)):
        for path in paths:
            if color == BLACK and any(frozenset(edge) in active_aux for edge in edges([path])):
                for a, b in edges([path]):
                    if frozenset((a, b)) not in active_aux:
                        draw_path([points[a], points[b]], color, LINEWIDTH, dash, 3, False)
            else:
                draw_path([points[k] for k in path], color, LINEWIDTH, dash,
                          4 if color == RED else 3, False)
    for pair, color, dash in ((circles, BLACK, "-"), (aux_circles, RED, DASH)):
        for center_key, rim in pair:
            center, radius = points[center_key], length(sub(points[rim], points[center_key]))
            ax.add_patch(Circle(center, radius, fill=False, edgecolor=color, linewidth=LINEWIDTH,
                                linestyle=dash, zorder=3))
            chain = [add(center, (radius*cos(i*tau/180), radius*sin(i*tau/180))) for i in range(181)]
            collisions.extend(zip(chain, chain[1:]))

    def edge_is_visible(edge):
        return not any(k in omitted for k in edge) and on_ray_in_drawing(points, *edge, coordinates)

    for index, group in enumerate(definition.get("equal", ())):
        if not all(edge_is_visible(edge) for edge in group):
            continue
        for edge in group:
            a, b, v = segment(points, edge)
            along = unit(v)
            slant = unit((along[0]-2.7*along[1], along[1]+2.7*along[0]))
            tick = min(unit_size*.53, length(v)*.13)
            for i in range(index+1):
                position = add(lerp(a, b, .5), scale(along, (i-index/2) * tick*.85))
                draw_path([add(position, scale(slant, -tick)), add(position, scale(slant, tick))],
                          BLACK, 1.1)

    for num, group in enumerate(definition.get("parallel", ())):
        if not all(edge_is_visible(edge) for edge in group):
            continue
        for edge in group:
            a, b, v = segment(points, edge)
            direction = unit(v)
            if direction < (0, 0):
                direction = scale(direction, -1)
            normal = -direction[1], direction[0]
            tick = min(unit_size*.6, length(v)*.12)
            for i in range(num+1):
                tip = add(lerp(a,b,.45),scale(direction, (i-num/2)*tick*1.45))
                back = add(tip,scale(direction,-tick))
                draw_path([add(back, scale(normal, tick*.65)),tip,
                           add(back, scale(normal, -tick*.65))], BLACK, 1.1)

    def angle_is_visible(triple):
        a, o, b = triple
        return (all(k not in omitted for k in triple) and
                on_ray_in_drawing(points, o, a, coordinates) and
                on_ray_in_drawing(points, o, b, coordinates))

    right_marks = definition.get("right", ())
    for a, o, b in right_marks:
        if not angle_is_visible((a, o, b)):
            continue
        p = points[o]
        first, second = sub(points[a], p), sub(points[b], p)
        step = min(unit_size, length(first)*.29, length(second)*.29)
        u, v = scale(unit(first), step), scale(unit(second), step)
        draw_path([add(p,u),add(add(p,u),v),add(p,v)], BLACK, 1.08)

    for index, group in enumerate(definition.get("angles", ())):
        if not all(angle_is_visible(triple) for triple in group):
            continue
        for a, o, b in group:
            if not angle_is_visible((a,o,b)) or (a,o,b) in right_marks or (b,o,a) in right_marks:
                continue
            p = points[o]
            u, v = sub(points[a],p), sub(points[b],p)
            t1, t2 = atan2(u[1], u[0]), atan2(v[1], v[0])
            sweep = (t2-t1+tau/2) % tau - tau/2
            if sweep < 0:
                t1, sweep = t1+sweep, -sweep
            for i in range(index+1):
                rad = min(unit_size * (1.16+i*.5), .24*min(length(u),length(v))*(1+i*.15))
                ax.add_patch(Arc(p, 2*rad, 2*rad, theta1=t1*360/tau, theta2=(t1+sweep)*360/tau,
                                 linewidth=1.1, edgecolor=BLACK, zorder=4))
                chain = [add(p,(rad*cos(t1+sweep*j/18),rad*sin(t1+sweep*j/18))) for j in range(19)]
                collisions.extend(zip(chain, chain[1:]))

    ax.apply_aspect()
    if labels:
        ax.scatter(*zip(*(points[k] for k in labels)), s=12, c=BLACK, linewidths=0, zorder=7)
    annotate(ax, points, labels, collisions, font, renderer, name)


def figure_extent(definition):
    points = definition["points"]
    visible = [v for k,v in points.items() if k not in definition.get("unmarked", ())]
    for a,b in edges([*definition.get("base", ()), *definition.get("aux", ())]):
        visible.extend((points[a],points[b]))
    for center,rim in (*definition.get("circles",()), *definition.get("aux_circles",())):
        ox,oy = points[center]
        radius = length(sub(points[rim],points[center]))
        visible.extend([(ox-radius,oy-radius),(ox+radius,oy+radius)])
    x,y = zip(*visible)
    span = max(max(x)-min(x), max(y)-min(y))
    margin = span*.20
    return (min(x)-margin,max(x)+margin,min(y)-margin,max(y)+margin), span*.064


def render(name, definition, directory, font):
    validate(name, definition)
    extent, unit_size = figure_extent(definition)
    fig = plt.figure(figsize=(7.8, 3.04), dpi=120, facecolor="white")
    try:
        axes = [fig.add_axes((.026,.04,.459,.815)), fig.add_axes((.515,.04,.459,.815))]
        for x, title, color in (
            (.2555,"原题已知状态",BLACK), (.7445,"辅助线破局状态",RED),
        ):
            fig.text(x,.931,title,ha="center",va="center",fontproperties=font,fontsize=11,color=color)
        fig.add_artist(plt.Line2D([.5,.5],[.072,.87], transform=fig.transFigure,
                                  color="#E2E8F0", linewidth=.8))
        fig.canvas.draw()
        renderer = fig.canvas.get_renderer()
        for ax, solution in zip(axes,(False,True)):
            panel(ax,definition,solution,extent,unit_size,font,renderer,name)
        fig.savefig(directory / f"{name}.png", dpi=DPI)
        fig.savefig(directory / f"{name}.svg", metadata={"Date":None})
    finally:
        plt.close(fig)


def figure_definitions():
    definitions = {}
    for module_path in sorted(Path(__file__).parent.glob("models_*.py")):
        module = importlib.import_module(module_path.stem)
        overlap = set(definitions).intersection(module.FIGURES)
        if overlap:
            raise ValueError(f"Duplicate figure names: {sorted(overlap)}")
        definitions.update(module.FIGURES)
    return definitions


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "assets" / "images")
    parser.add_argument("--font", help="Path to a Chinese TTF, OTF, or TTC font")
    parser.add_argument("--only", nargs="+", help="Render selected figure names")
    args = parser.parse_args()
    definitions = figure_definitions()
    if not definitions:
        parser.error("No figure definitions found")
    names = args.only or list(definitions)
    unknown = set(names) - definitions.keys()
    if unknown:
        parser.error(f"Unknown figures: {sorted(unknown)}")
    args.output.mkdir(parents=True, exist_ok=True)
    font = chinese_font(args.font)
    with matplotlib.rc_context({"svg.fonttype":"path","svg.hashsalt":"geometry-handout"}):
        for name in names:
            render(name, definitions[name], args.output, font)
    print(f"{len(names)} figure pairs rendered as {len(names)} PNG + {len(names)} SVG.")


if __name__ == "__main__":
    main()
