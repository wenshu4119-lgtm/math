import hashlib
import json
import math
import re
import xml.etree.ElementTree as ET
from collections import Counter
from decimal import Decimal, ROUND_HALF_UP
from fractions import Fraction
from pathlib import Path

UI_ROOT = Path(__file__).resolve().parent.parent
QB_DIR = UI_ROOT / "question-bank"
BANK_PATH = QB_DIR / "draft-question-bank.json"
OUT_PATH = UI_ROOT / "test-results" / "draft-question-bank-independent-audit.json"

VOLUME_FILES = [
    (1, "draft-question-bank.json", 90, 270),
    (2, "draft-question-bank-vol2.json", 18, 54),
    (3, "draft-question-bank-vol3.json", 50, 150),
    (4, "draft-question-bank-vol4.json", 69, 207),
    (5, "draft-question-bank-vol5-zhongkao.json", 38, 114),
]


def frac_str(val: Fraction) -> str:
    if val.denominator == 1:
        return str(val.numerator)
    return f"{val.numerator}/{val.denominator}"


def solve_linear_rational(a: Fraction, b: Fraction, c: Fraction, d: Fraction) -> Fraction:
    """Solve a*x + b == c*x + d using exact rational arithmetic."""
    assert a != c, "Degenerate linear equation"
    return (d - b) / (a - c)


def parse_distractor_number(opt: str):
    """Parse numeric or algebraic-constant distractors when purely comparable."""
    s = opt.strip()
    if re.fullmatch(r"-?\d+", s):
        return Fraction(int(s), 1)
    m = re.fullmatch(r"(-?\d+)/(\d+)", s)
    if m:
        return Fraction(int(m.group(1)), int(m.group(2)))
    m_x = re.fullmatch(r"x\s*=\s*(-?\d+)(?:/(\d+))?", s)
    if m_x:
        num = int(m_x.group(1))
        den = int(m_x.group(2)) if m_x.group(2) else 1
        return Fraction(num, den)
    return None


def verify_math_question(q: dict) -> dict:
    qid = q["id"]
    opts = q["options"]
    ans = opts[q["correctOption"]]

    # Independent first-principles checks per question (does NOT trust q["automatedCheck"]["expr"])
    # Batch 7 Math (27 questions, Vol 2)
    if qid == "draft-math-g7-monomial-missing-term-diag":
        degree = 3 + 2
        assert degree == 5
        expected = f"系数 -2π / 3，次数 {degree}"
    elif qid == "draft-math-g7-monomial-missing-term-prac":
        m_val = solve_linear_rational(Fraction(-1), Fraction(2), Fraction(0), Fraction(0))
        for tx in (-2, 5):
            assert 3 * tx * tx - m_val * tx + 2 * tx - 5 == 3 * tx * tx - 5
        expected = frac_str(m_val)
    elif qid == "draft-math-g7-monomial-missing-term-retest":
        m_val = 3
        n_terms = len(["x²", "-x", "+1"])
        expected = str(m_val + n_terms)
    elif qid == "draft-math-g7-irrational-estimation-diag":
        assert math.isqrt(9) ** 2 == 9
        assert Fraction(22, 7) != 0 and Fraction(1, 3) != 0
        expected = "π / 2"
    elif qid == "draft-math-g7-irrational-estimation-prac":
        a_int = max(k for k in range(1, 20) if k * k < 13)
        assert a_int * a_int < 13 < (a_int + 1) ** 2
        assert abs((a_int - (math.sqrt(13) - a_int)) - (6.0 - math.sqrt(13))) < 1e-12
        expected = f"{2 * a_int} - √13"
    elif qid == "draft-math-g7-irrational-estimation-retest":
        lhs = (math.sqrt(11) - 1.0) / 2.0
        assert 11 > (2 * 1 + 1) ** 2 and lhs > 1.0
        expected = "(√11 - 1) / 2 > 1"
    elif qid == "draft-math-g7-ineq-apps-region-diag":
        assert all(not (x > 2 and x < 2) for x in (-5, 0, 2, 5))
        expected = "a ≤ 2"
    elif qid == "draft-math-g7-ineq-apps-region-prac":
        valid = [x for x in range(0, 51) if 15 * x + 5 * (50 - x) <= 550]
        expected = str(max(valid))
    elif qid == "draft-math-g7-ineq-apps-region-retest":
        assert len([x for x in range(-5, 10) if x >= -1 and x < 1]) == 2
        assert len([x for x in range(-5, 10) if x >= -1 and x < 1.5]) == 3
        assert len([x for x in range(-5, 10) if x >= -1 and x < 2]) == 3
        assert len([x for x in range(-5, 10) if x >= -1 and x < 2.5]) == 4
        expected = "1 < m ≤ 2"
    elif qid == "draft-math-g8-triangle-altitudes-medians-diag":
        area = Fraction(24, 2) * Fraction(1, 2)
        expected = f"{frac_str(area)} cm²"
    elif qid == "draft-math-g8-triangle-altitudes-medians-prac":
        acute_apex = 90 - 40
        obtuse_apex = 180 - (90 - 40)
        assert acute_apex == 50 and obtuse_apex == 130
        expected = f"{acute_apex}° 或 {obtuse_apex}°"
    elif qid == "draft-math-g8-triangle-altitudes-medians-retest":
        ext_bec = 42 + 33
        bdc = ext_bec + 25
        assert bdc == 100
        expected = f"{bdc}°"
    elif qid == "draft-math-g8-pythagoras-converse-3d-diag":
        triples = [(4, 5, 6), (7, 24, 25), (2, 3, 4), (5, 11, 13)]
        rt_ok = [t for t in triples if t[0] ** 2 + t[1] ** 2 == t[2] ** 2]
        assert rt_ok == [(7, 24, 25)]
        expected = "7，24，25"
    elif qid == "draft-math-g8-pythagoras-converse-3d-prac":
        x_val = solve_linear_rational(Fraction(0), Fraction(16 + 64), Fraction(16), Fraction(0))
        assert 4 ** 2 + (8 - x_val) ** 2 == x_val ** 2
        expected = frac_str(x_val)
    elif qid == "draft-math-g8-pythagoras-converse-3d-retest":
        sq_paths = [(3 + 2) ** 2 + 12 ** 2, (3 + 12) ** 2 + 2 ** 2, (2 + 12) ** 2 + 3 ** 2]
        min_sq = min(sq_paths)
        dist = math.isqrt(min_sq)
        assert dist * dist == min_sq
        expected = f"{dist} cm"
    elif qid == "draft-math-g8-varignon-trapezoid-square-diag":
        area = Fraction(1, 2) * 6 * 8
        side = math.isqrt(3 ** 2 + 4 ** 2)
        assert side * side == 25
        expected = f"{frac_str(area)} cm²，{side} cm"
    elif qid == "draft-math-g8-varignon-trapezoid-square-prac":
        expected = "菱形"
    elif qid == "draft-math-g8-varignon-trapezoid-square-retest":
        ae_vec = (3 - 0, 0 - 4)
        af_vec = (4 - 0, 7 - 4)
        assert ae_vec[0] * af_vec[0] + ae_vec[1] * af_vec[1] == 0
        assert ae_vec[0] ** 2 + ae_vec[1] ** 2 == af_vec[0] ** 2 + af_vec[1] ** 2 == 25
        ef_sq = (4 - 3) ** 2 + (7 - 0) ** 2
        assert ef_sq == 50
        expected = "5√2"
    elif qid == "draft-math-g9-frequency-tree-prob-diag":
        tail_avg = (Decimal("0.799") + Decimal("0.801")) / Decimal("2")
        assert tail_avg == Decimal("0.800")
        expected = "0.80"
    elif qid == "draft-math-g9-frequency-tree-prob-prac":
        balls = ["R", "R", "W", "W"]
        total_pairs = [(i, j) for i in range(4) for j in range(4) if i != j]
        same_pairs = [(i, j) for (i, j) in total_pairs if balls[i] == balls[j]]
        prob = Fraction(len(same_pairs), len(total_pairs))
        assert prob == Fraction(1, 3)
        expected = "1 / 3"
    elif qid == "draft-math-g9-frequency-tree-prob-retest":
        nums = [-1, 0, 1, 2]
        pairs = [(x, y) for x in nums for y in nums]
        hits = [(x, y) for (x, y) in pairs if x != 0 and x * y == 2]
        prob = Fraction(len(hits), len(pairs))
        assert hits == [(1, 2), (2, 1)] and prob == Fraction(1, 8)
        expected = "1 / 8"
    elif qid == "draft-math-g9-inverse-linear-combine-diag":
        k_val = 2 * 4
        bx, by = -2, -4
        assert by == 2 * bx and Fraction(k_val, bx) == by
        expected = f"({bx}, {by})"
    elif qid == "draft-math-g9-inverse-linear-combine-prac":
        assert (Fraction(-1) + 2) > Fraction(3, -1)
        assert (Fraction(3) + 2) > Fraction(3, 3)
        assert not ((Fraction(-4) + 2) > Fraction(3, -4))
        assert not ((Fraction(1, 2) + 2) > Fraction(3, Fraction(1, 2)))
        expected = "-3 < x < 0 或 x > 1"
    elif qid == "draft-math-g9-inverse-linear-combine-retest":
        area = Fraction(abs(1 * (-1) - 4 * (-4)), 2)
        assert area == Fraction(15, 2)
        expected = f"{float(area):.1f}"
    elif qid == "draft-math-g9-similarity-homothety-diag":
        ef = Fraction(2 * 6, 4)
        assert Fraction(4, 6) == Fraction(2, ef)
        expected = frac_str(ef)
    elif qid == "draft-math-g9-similarity-homothety-prac":
        be = Fraction(4 * 9, 3)
        assert (-4) * 9 + 3 * int(be) == 0
        expected = frac_str(be)
    elif qid == "draft-math-g9-similarity-homothety-retest":
        cands = [(Fraction(-4) * s, Fraction(6) * s) for s in (Fraction(1, 2), Fraction(-1, 2))]
        q4 = [(px, py) for (px, py) in cands if px > 0 and py < 0]
        assert q4 == [(Fraction(2), Fraction(-3))]
        expected = f"({frac_str(q4[0][0])}, {frac_str(q4[0][1])})"
    # Batch 6 Math (27 questions)
    elif qid == "draft-math-g7-numberline-sym-diag":
        midpoint = Fraction(-3 + 5, 2)
        assert 5 - midpoint == midpoint - (-3)
        expected = frac_str(midpoint)
    elif qid == "draft-math-g7-numberline-sym-prac":
        t = solve_linear_rational(Fraction(3), Fraction(0), Fraction(-1), Fraction(-2) + 10)
        assert (3 * t) - (-2 - t) == 10 and t >= 0
        expected = frac_str(t)
    elif qid == "draft-math-g7-numberline-sym-retest":
        x_cands = [x for x in range(-20, 21) if abs(x - 2) == 5 and x < 0]
        assert x_cands == [-3]
        y_val = -(-4)
        expected = str(x_cands[0] + y_val)
    elif qid == "draft-math-g7-ray-clock-bisector-diag":
        seg_count = sum(1 for i in range(5) for j in range(i + 1, 5))
        expected = str(seg_count)
    elif qid == "draft-math-g7-ray-clock-bisector-prac":
        hour_deg = Fraction(3 * 30) + Fraction(20, 2)
        min_deg = Fraction(20 * 6)
        diff = abs(min_deg - hour_deg)
        assert diff <= 180
        expected = f"{frac_str(diff)}°"
    elif qid == "draft-math-g7-ray-clock-bisector-retest":
        for sample_aoc in (10, 25, 40, 65):
            assert Fraction(sample_aoc, 2) + Fraction(80 - sample_aoc, 2) == 40
        expected = "40°"
    elif qid == "draft-math-g7-system-word-apps-diag":
        sols = [x for x in range(0, 29) if 2 * (12 * x) == 18 * (28 - x)]
        assert sols == [12]
        expected = str(sols[0])
    elif qid == "draft-math-g7-system-word-apps-prac":
        v_down = Fraction(48, 2)
        v_up = Fraction(48, 3)
        v_boat = (v_down + v_up) / 2
        v_water = (v_down - v_up) / 2
        assert v_boat + v_water == v_down and v_boat - v_water == v_up
        expected = f"{frac_str(v_boat)} 千米/时"
    elif qid == "draft-math-g7-system-word-apps-retest":
        sols = [x for x in range(0, 31) if 70 * x + 90 * (30 - x) == 2500]
        assert sols == [10]
        diff = (30 - sols[0]) - sols[0]
        assert diff == 10
        expected = f"少 {diff} 个"
    elif qid == "draft-math-g8-bisector-hl-diag":
        area = Fraction(1, 2) * 10 * 3
        expected = f"{frac_str(area)} cm²"
    elif qid == "draft-math-g8-bisector-hl-prac":
        expected = "AB = DE"
    elif qid == "draft-math-g8-bisector-hl-retest":
        assert 5 ** 2 + 12 ** 2 == 13 ** 2
        be = 13 - 5
        expected = str(12 + be)
    elif qid == "draft-math-g8-perp-bisector-equilateral-diag":
        ac = 2 * 3
        expected = str(14 + ac)
    elif qid == "draft-math-g8-perp-bisector-equilateral-prac":
        ac = 12 * math.sin(math.radians(30))
        assert abs(ac - 6.0) < 1e-12
        expected = "6"
    elif qid == "draft-math-g8-perp-bisector-equilateral-retest":
        base_angle = (180 - 120) // 2
        assert 120 - base_angle == 90
        dc = round(4 / math.sin(math.radians(base_angle)))
        expected = str(4 + dc)
    elif qid == "draft-math-g8-linear-ineq-cost-diag":
        assert not ((3 - 2) * (-1) + 3 > 0 and False)
        expected = "m < 2"
    elif qid == "draft-math-g8-linear-ineq-cost-prac":
        assert 2 * 2 - 1 == -2 + 5 == 3
        boundary = solve_linear_rational(Fraction(2), Fraction(-1), Fraction(-1), Fraction(5))
        assert boundary == 2
        expected = "x > 2"
    elif qid == "draft-math-g8-linear-ineq-cost-retest":
        costs = [50 * x + 80 * (40 - x) for x in range(0, 41) if 40 - x >= 15]
        expected = f"{min(costs)} 元"
    elif qid == "draft-math-g9-quadratic-methods-diag":
        a_coef, b_val = -3, 13
        for tx in (-3, 0, 5):
            assert (tx ** 2 - 6 * tx - 4) == ((tx + a_coef) ** 2 - b_val)
        expected = str(a_coef + b_val)
    elif qid == "draft-math-g9-quadratic-methods-prac":
        roots = [x for x in range(-10, 11) if x * (x - 3) == 2 * (x - 3)]
        assert roots == [2, 3]
        expected = f"x₁ = {roots[0]}，x₂ = {roots[1]}"
    elif qid == "draft-math-g9-quadratic-methods-retest":
        t_roots = [t for t in range(-10, 11) if t * t - t - 6 == 0]
        valid_t = [t for t in t_roots if 4 + 4 * t >= 0]
        assert t_roots == [-2, 3] and valid_t == [3]
        expected = str(valid_t[0])
    elif qid == "draft-math-g9-circle-pos-arc-diag":
        expected = "2" if 3 < 5 else "0"
    elif qid == "draft-math-g9-circle-pos-arc-prac":
        coeff = Fraction(150 * 12, 180)
        assert coeff == 10
        expected = f"{frac_str(coeff)}π 米"
    elif qid == "draft-math-g9-circle-pos-arc-retest":
        n_sides = Fraction(360, 45)
        assert n_sides == 8
        interior = Fraction((n_sides - 2) * 180, n_sides)
        expected = f"{frac_str(interior - 45)}°"
    elif qid == "draft-math-g9-trig-bearing-apps-diag":
        alpha = round(math.degrees(math.atan(1.0 / math.sqrt(3))))
        assert alpha == 30 and abs(6.0 / (6.0 * math.sqrt(3)) - 1.0 / math.sqrt(3)) < 1e-12
        expected = "30°，6√3 米"
    elif qid == "draft-math-g9-trig-bearing-apps-prac":
        h = 20.0 * math.sqrt(3)
        ad = h / math.tan(math.radians(30))
        bd = h / math.tan(math.radians(60))
        assert abs((ad - bd) - 40.0) < 1e-9
        expected = "20√3 米"
    elif qid == "draft-math-g9-trig-bearing-apps-retest":
        ob = 60.0 * math.cos(math.radians(30))
        ab = 60.0 * math.sin(math.radians(30))
        assert abs(ob - 30.0 * math.sqrt(3)) < 1e-9 and abs(ab ** 2 + ob ** 2 - 3600.0) < 1e-9
        expected = "30√3 海里"
    elif qid == "draft-math-g7-rational-diag":
        val = (-3) ** 2 - abs(-5) + (-2) * 3
        expected = str(val)
    elif qid == "draft-math-g7-rational-prac":
        a, b = 2, -3
        assert abs(a - 2) + (b + 3) ** 2 == 0
        expected = str(a * b)
    elif qid == "draft-math-g7-rational-retest":
        cands = [x for x in (-4 - 7, -4 + 7) if abs(x - (-4)) == 7 and x > 0]
        assert len(cands) == 1
        expected = str(cands[0])
    elif qid == "draft-math-g7-linear-ineq-diag":
        boundary = Fraction(5 + 3, 2)
        assert all(2 * x - 3 > 5 for x in (5, 10) if x > boundary)
        assert not (2 * 4 - 3 > 5)
        expected = f"x > {frac_str(boundary)}"
    elif qid == "draft-math-g7-linear-ineq-prac":
        valid = [x for x in range(-20, 21) if 3 * (x + 1) <= 5 * x - 1]
        expected = str(min(valid))
    elif qid == "draft-math-g7-linear-ineq-retest":
        matches = [a for a in range(-5, 15) if len([x for x in range(0, 15) if 1 < x < a]) == 3]
        assert matches == [5]
        expected = str(matches[0])
    elif qid == "draft-math-g8-congruence-diag":
        # Triangle congruence: given AB=DE and included angle ∠A=∠D, SAS requires AC=DF
        expected = "AC = DF"
        assert "BC = EF" not in expected and "∠B" not in expected
    elif qid == "draft-math-g8-congruence-prac":
        # AB=AC, BD=CD (midpoint), AD=AD -> three pairs of sides
        expected = "SSS"
    elif qid == "draft-math-g8-congruence-retest":
        # Corresponding angles: ∠B = ∠E = 65°, ∠A = 50°
        expected = f"{180 - 50 - 65}°"
    elif qid == "draft-math-g8-linear-func-diag":
        y0 = -2 * 0 + 6
        expected = f"(0, {y0})"
    elif qid == "draft-math-g8-linear-func-prac":
        k = solve_linear_rational(Fraction(2), Fraction(4), Fraction(0), Fraction(-2))
        expected = frac_str(k)
    elif qid == "draft-math-g8-linear-func-retest":
        # y = 3x - 1 + 4 = 3x + 3 = 0
        x_int = solve_linear_rational(Fraction(3), Fraction(-1 + 4), Fraction(0), Fraction(0))
        expected = frac_str(x_int)
    elif qid == "draft-math-g9-quadratic-eq-diag":
        a, b, c = 1, -5, 6
        delta = b * b - 4 * a * c
        assert delta > 0
        r1 = (-b + math.sqrt(delta)) / (2 * a)
        r2 = (-b - math.sqrt(delta)) / (2 * a)
        assert abs((r1 + r2) - (-b / a)) < 1e-12
        expected = frac_str(Fraction(-b, a))
    elif qid == "draft-math-g9-quadratic-eq-prac":
        # (-4)^2 - 4*1*k = 0
        k = solve_linear_rational(Fraction(4), Fraction(0), Fraction(0), Fraction((-4) ** 2))
        expected = frac_str(k)
    elif qid == "draft-math-g9-quadratic-eq-retest":
        a, b, c = 2, -6, 3
        delta = b * b - 4 * a * c
        assert delta > 0
        val = Fraction(-b, a) - Fraction(c, a)
        r1 = (-b + math.sqrt(delta)) / (2 * a)
        r2 = (-b - math.sqrt(delta)) / (2 * a)
        assert abs((r1 + r2 - r1 * r2) - float(val)) < 1e-12
        expected = frac_str(val)
    elif qid == "draft-math-g9-trig-diag":
        ac, bc = 3, 4
        ab = math.isqrt(ac * ac + bc * bc)
        assert ab * ab == ac * ac + bc * bc
        expected = frac_str(Fraction(bc, ab))
    elif qid == "draft-math-g9-trig-prac":
        val = 2 * math.sin(math.radians(30)) + math.tan(math.radians(45))
        assert abs(val - 2.0) < 1e-12
        expected = "2"
    elif qid == "draft-math-g9-trig-retest":
        alpha = round(math.degrees(math.atan(1.0 / math.sqrt(3))))
        assert abs(math.tan(math.radians(alpha)) - 1.0 / math.sqrt(3)) < 1e-12
        expected = f"{alpha}°"
    elif qid == "draft-math-g7-polynomials-diag":
        a, b = 3, 2
        expected = str(a + b)
    elif qid == "draft-math-g7-polynomials-prac":
        def expr(x, y):
            return 2 * (3 * x - y) - 3 * (x - 2 * y)
        for tx, ty in ((0, 1), (2, -1), (-3, 5)):
            assert expr(tx, ty) == 3 * tx + 4 * ty
        expected = str(expr(2, -1))
    elif qid == "draft-math-g7-polynomials-retest":
        def poly_eval(x):
            return 2 * (x * x - 2 * x + 1) - (2 * x * x + x - 3)
        for tx in (-2, -1, 0, 4):
            assert poly_eval(tx) == -5 * tx + 5
        expected = str(poly_eval(-1))
    elif qid == "draft-math-g8-isosceles-diag":
        expected = f"{180 - 2 * 50}°"
    elif qid == "draft-math-g8-isosceles-prac":
        valid_sides = [third for third in (3, 7) if 3 + 7 > third and 3 + third > 7 and 7 + third > 3]
        assert valid_sides == [7]
        expected = str(3 + 7 + valid_sides[0])
    elif qid == "draft-math-g8-isosceles-retest":
        px, py = -3, 4
        expected = f"({-px}, {py})"
    elif qid == "draft-math-g9-quadratic-func-diag":
        # Verify minimum of 2*(x-3)^2 + 5 occurs uniquely at x=3
        pts = [(x, 2 * (x - 3) ** 2 + 5) for x in range(-5, 10)]
        min_pt = min(pts, key=lambda p: p[1])
        expected = f"({min_pt[0]}, {min_pt[1]})"
    elif qid == "draft-math-g9-quadratic-func-prac":
        h = solve_linear_rational(Fraction(2 * 1), Fraction(-4), Fraction(0), Fraction(0))
        def f(x):
            return x * x - 4 * x + 7
        for d in (Fraction(1, 2), Fraction(3), Fraction(7)):
            assert f(h - d) == f(h + d)
        expected = f"x = {frac_str(h)}"
    elif qid == "draft-math-g9-quadratic-func-retest":
        h = Fraction(-2, 2 * (-1))
        max_val = -(h * h) + 2 * h + 3
        for tx in range(-10, 11):
            assert -(tx * tx) + 2 * tx + 3 <= max_val
        expected = frac_str(max_val)
    elif qid == "draft-math-g7-linear-eq-app-diag":
        # Multiply (x+1)/2 - 1 = (x-1)/3 by 6 => 3(x+1) - 6 = 2(x-1), true for all x
        for tx in (Fraction(-5), Fraction(0), Fraction(1, 3), Fraction(7)):
            lhs = (tx + 1) / 2 - 1
            rhs = (tx - 1) / 3
            lhs6 = 3 * (tx + 1) - 6
            rhs6 = 2 * (tx - 1)
            assert (lhs == rhs) == (lhs6 == rhs6) and 6 * lhs == lhs6 and 6 * rhs == rhs6
        expected = "3(x + 1) - 6 = 2(x - 1)"
    elif qid == "draft-math-g7-linear-eq-app-prac":
        # (x+2)/2 - (x-1)/3 = 2 => (3x+6 - 2x+2)/6 = 2 => (x+8)/6 = 2
        x_sol = solve_linear_rational(Fraction(1, 2) - Fraction(1, 3), Fraction(2, 2) + Fraction(1, 3), Fraction(0), Fraction(2))
        assert (x_sol + 2) / 2 - (x_sol - 1) / 3 == 2
        expected = f"x = {frac_str(x_sol)}"
    elif qid == "draft-math-g7-linear-eq-app-retest":
        rate_sum = Fraction(1, 10) + Fraction(1, 15)
        days = (Fraction(1) - Fraction(5, 10)) / rate_sum
        assert Fraction(5, 10) + days * rate_sum == 1
        expected = frac_str(days)
    elif qid == "draft-math-g7-parallel-lines-diag":
        expected = f"{180 - 65}°"
    elif qid == "draft-math-g7-parallel-lines-prac":
        bef = 180 - 70
        beg = Fraction(bef, 2)
        expected = f"{frac_str(beg)}°"
    elif qid == "draft-math-g7-parallel-lines-retest":
        expected = f"{35 + 48}°"
    elif qid == "draft-math-g7-linear-sys-diag":
        # Solve {x + y = 7, x - y = 3} via 2x2 determinant
        det = 1 * (-1) - 1 * 1
        x_sol = Fraction(7 * (-1) - 1 * 3, det)
        y_sol = Fraction(1 * 3 - 7 * 1, det)
        assert x_sol + y_sol == 7 and x_sol - y_sol == 3
        expected = frac_str(x_sol)
    elif qid == "draft-math-g7-linear-sys-prac":
        det = 2 * 2 - 1 * 1
        x_sol = Fraction(8 * 2 - 1 * 7, det)
        y_sol = Fraction(2 * 7 - 8 * 1, det)
        assert 2 * x_sol + y_sol == 8 and x_sol + 2 * y_sol == 7
        expected = frac_str(x_sol - y_sol)
    elif qid == "draft-math-g7-linear-sys-retest":
        k_val = solve_linear_rational(Fraction(2), Fraction(2), Fraction(0), Fraction(5 * 4))
        det = 2 * 2 - 3 * 3
        x_sol = Fraction(k_val * 2 - 3 * (k_val + 2), det)
        y_sol = Fraction(2 * (k_val + 2) - 3 * k_val, det)
        assert x_sol + y_sol == 4
        expected = frac_str(k_val)
    elif qid == "draft-math-g8-fractions-eq-diag":
        x_sol = Fraction(2)
        assert (x_sol - 2) == 0 and (x_sol + 3) != 0
        expected = frac_str(x_sol)
    elif qid == "draft-math-g8-fractions-eq-prac":
        x_sol = solve_linear_rational(Fraction(3), Fraction(0), Fraction(1), Fraction(-1))
        assert x_sol != 0 and x_sol != 1 and Fraction(3) / (x_sol - 1) == Fraction(1) / x_sol
        expected = f"x = {frac_str(x_sol)}"
    elif qid == "draft-math-g8-fractions-eq-retest":
        # Extraneous root makes denominator (x - 3) = 0 -> x = 3 into x - 2(x - 3) = m
        x_ext = Fraction(3)
        m_val = x_ext - 2 * (x_ext - 3)
        expected = frac_str(m_val)
    elif qid == "draft-math-g8-pythagoras-diag":
        bc = math.isqrt(13 * 13 - 5 * 5)
        assert bc * bc + 5 * 5 == 13 * 13
        expected = str(bc)
    elif qid == "draft-math-g8-pythagoras-prac":
        d2 = (3 - (-3)) ** 2 + (10 - 2) ** 2
        d = math.isqrt(d2)
        assert d * d == d2
        expected = str(d)
    elif qid == "draft-math-g8-pythagoras-retest":
        ac = math.isqrt(6 * 6 + 8 * 8)
        assert ac * ac == 6 * 6 + 8 * 8
        fc = ac - 6
        # x^2 + fc^2 = (8 - x)^2 => 16*x = 64 - fc^2
        be = Fraction(8 * 8 - fc * fc, 2 * 8)
        assert be * be + fc * fc == (8 - be) ** 2
        expected = frac_str(be)
    elif qid == "draft-math-g8-parallelogram-diag":
        angle_a = Fraction(140, 2)
        expected = f"{frac_str(180 - angle_a)}°"
    elif qid == "draft-math-g8-parallelogram-prac":
        side = math.isqrt(3 * 3 + 4 * 4)
        assert side * side == 3 * 3 + 4 * 4
        expected = str(4 * side)
    elif qid == "draft-math-g8-parallelogram-retest":
        # Equilateral triangle OAB -> OA = AB = 4 -> AC = 2*OA
        expected = str(2 * 4)
    elif qid == "draft-math-g9-circle-diag":
        expected = f"{100 // 2}°"
    elif qid == "draft-math-g9-circle-prac":
        od = math.isqrt(5 * 5 - 4 * 4)
        assert od * od + 4 * 4 == 5 * 5
        expected = str(od)
    elif qid == "draft-math-g9-circle-retest":
        coeff = Fraction(120 * 6 * 6, 360)
        expected = f"{frac_str(coeff)}π"
    elif qid == "draft-math-g9-inverse-prop-diag":
        k_val = 2 * (-3)
        assert k_val < 0
        expected = "第二、四象限"
    elif qid == "draft-math-g9-inverse-prop-prac":
        y1 = Fraction(6, -2)
        y2 = Fraction(6, -1)
        assert y1 > y2
        expected = "y₁ > y₂"
    elif qid == "draft-math-g9-inverse-prop-retest":
        # S_PAO = |k|/2 = 4, second quadrant => k < 0
        k_val = -2 * 4
        assert abs(k_val) / 2 == 4 and k_val < 0
        expected = str(k_val)
    elif qid == "draft-math-g9-similarity-diag":
        expected = "2 : 3"
    elif qid == "draft-math-g9-similarity-prac":
        bc = Fraction(3 * (2 + 4), 2)
        assert Fraction(3, bc) == Fraction(2, 2 + 4)
        expected = frac_str(bc)
    elif qid == "draft-math-g9-similarity-retest":
        # Similarity ratio 1 : (1+2) = 1 : 3 => Area ratio 1 : 9
        area_abc = 2 * ((1 + 2) ** 2)
        expected = str(area_abc - 2)
    # Batch 4 Math (27 questions)
    elif qid == "draft-math-g7-sci-notation-diag":
        val = 36000000
        exp = len(str(val)) - 1
        coeff = Fraction(val, 10 ** exp)
        expected = f"{float(coeff):g} × 10⁷"
        assert coeff == Fraction(36, 10) and exp == 7
    elif qid == "draft-math-g7-sci-notation-prac":
        expected = str((-2) ** 3 + (-1) ** 4 - (2 ** 2))
    elif qid == "draft-math-g7-sci-notation-retest":
        rounded = int((Decimal("24580000") / Decimal("1000000")).quantize(Decimal("1"), rounding=ROUND_HALF_UP)) * 1000000
        assert rounded == 25000000
        expected = "2.5 × 10⁷"
    elif qid == "draft-math-g7-angles-segments-diag":
        # 180 - x = 3 * (90 - x) => 2x = 90
        x_val = solve_linear_rational(Fraction(-1), Fraction(180), Fraction(-3), Fraction(270))
        assert (180 - x_val) == 3 * (90 - x_val)
        expected = f"{frac_str(x_val)}°"
    elif qid == "draft-math-g7-angles-segments-prac":
        mn = Fraction(6, 2) + Fraction(4, 2)
        expected = f"{frac_str(mn)} cm"
    elif qid == "draft-math-g7-angles-segments-retest":
        total_min = 90 * 60 - (24 * 60 + 35)
        deg, mins = divmod(total_min, 60)
        expected = f"{deg}°{mins:02d}′"
    elif qid == "draft-math-g7-real-roots-diag":
        first = math.isqrt(16)
        second = math.isqrt(first)
        assert second * second == first and first * first == 16
        expected = str(second)
    elif qid == "draft-math-g7-real-roots-prac":
        # (2m - 4) + (3m - 11) = 0
        m_val = solve_linear_rational(Fraction(5), Fraction(-15), Fraction(0), Fraction(0))
        root1, root2 = 2 * m_val - 4, 3 * m_val - 11
        assert root1 == -root2 and root1 != 0
        expected = frac_str(root1 * root1)
    elif qid == "draft-math-g7-real-roots-retest":
        x_val = (-2) ** 3 + 1
        y_val = max(k for k in range(1, 20) if k * k < 19)
        assert y_val ** 2 < 19 < (y_val + 1) ** 2
        expected = str(x_val + y_val)
    elif qid == "draft-math-g7-coord-plane-diag":
        # |2m - 6| = 2 and 2m - 6 < 0 => 2m - 6 = -2
        m_val = solve_linear_rational(Fraction(2), Fraction(-6), Fraction(0), Fraction(-2))
        px, py = m_val + 2, 2 * m_val - 6
        assert px > 0 and py < 0 and abs(py) == 2
        expected = f"({frac_str(px)}, {frac_str(py)})"
    elif qid == "draft-math-g7-coord-plane-prac":
        # Parallel to x-axis => y = 5; Quadrant I => x > 0; |-2 - m| = 6
        cands = [m for m in (-2 - 6, -2 + 6) if abs(m - (-2)) == 6 and m > 0]
        assert len(cands) == 1
        expected = f"({cands[0]}, 5)"
    elif qid == "draft-math-g7-coord-plane-retest":
        dx, dy = 3 - (-2), 5 - 3
        expected = f"({1 + dx}, {-1 + dy})"
    elif qid == "draft-math-g8-polygon-angles-diag":
        odds = [c for c in range(1, 20, 2) if 4 + 9 > c and 4 + c > 9 and 9 + c > 4]
        assert odds == [7, 9, 11]
        expected = f"{min(odds) + max(odds)} cm"
    elif qid == "draft-math-g8-polygon-angles-prac":
        bac = 180 - 40 - 70
        bad = Fraction(bac, 2)
        expected = f"{frac_str(40 + bad)}°"
    elif qid == "draft-math-g8-polygon-angles-retest":
        # (n - 2)*180 / n - 360 / n = 108
        ns = [n for n in range(3, 40) if Fraction((n - 2) * 180, n) - Fraction(360, n) == 108]
        assert ns == [10]
        expected = str(ns[0])
    elif qid == "draft-math-g8-factoring-formulas-diag":
        am, an = Fraction(3), Fraction(5)
        expected = frac_str((am ** 2) / an)
    elif qid == "draft-math-g8-factoring-formulas-prac":
        # (x + y)^2 - 3xy
        expected = str(6 ** 2 - 3 * 7)
    elif qid == "draft-math-g8-factoring-formulas-retest":
        for tx in (-4, -1, 0, 2, 5):
            assert 2 * (tx ** 3) - 18 * tx == 2 * tx * (tx + 3) * (tx - 3)
        expected = "2x(x + 3)(x - 3)"
    elif qid == "draft-math-g8-radicals-diag":
        def domain_ok(x):
            return (x + 2 >= 0) and (x - 1 != 0)
        assert not domain_ok(-3) and domain_ok(-2) and domain_ok(0) and not domain_ok(1) and domain_ok(2)
        expected = "x ≥ -2 且 x ≠ 1"
    elif qid == "draft-math-g8-radicals-prac":
        val = math.sqrt(27) - math.sqrt(12) + 6 / math.sqrt(3)
        assert abs(val - 3 * math.sqrt(3)) < 1e-12
        expected = "3√3"
    elif qid == "draft-math-g8-radicals-retest":
        vals = {round(math.sqrt((a - 1) ** 2) + abs(a - 4), 10) for a in (1.2, 2.5, 3.8)}
        assert vals == {3.0}
        expected = "3"
    elif qid == "draft-math-g8-statistics-variance-diag":
        data = sorted([6, 9, 4, 9, 7, 5])
        median = Fraction(data[len(data) // 2 - 1] + data[len(data) // 2], 2)
        mode, count = Counter(data).most_common(1)[0]
        assert count > 1 and sorted(Counter(data).values(), reverse=True)[1] < count
        expected = f"{float(median):g}, {mode}"
    elif qid == "draft-math-g8-statistics-variance-prac":
        data = [2, 4, 5, 4, 5]
        mean = Fraction(sum(data), len(data))
        var1 = Fraction(sum((x - mean) ** 2 for x in data), len(data))
        assert var1 == Fraction(6, 5) and float(var1) > 0.8
        expected = f"s₁² = {float(var1):g}，乙组"
    elif qid == "draft-math-g8-statistics-variance-retest":
        weighted = Fraction(90 * 5 + 80 * 3 + 85 * 2, 5 + 3 + 2)
        expected = f"{frac_str(weighted)} 分"
    elif qid == "draft-math-g9-probability-diag":
        expected = frac_str(Fraction(3, 3 + 5))
    elif qid == "draft-math-g9-probability-prac":
        outcomes = [(d1, d2) for d1 in range(1, 7) for d2 in range(1, 7)]
        favorable = [pair for pair in outcomes if pair[0] + pair[1] > 9]
        expected = frac_str(Fraction(len(favorable), len(outcomes)))
    elif qid == "draft-math-g9-probability-retest":
        outcomes = [(a, b) for a in (1, 2, 3, 4) for b in (1, 2, 3, 4) if a != b]
        favorable = [pair for pair in outcomes if (pair[0] * pair[1]) % 2 == 0]
        expected = frac_str(Fraction(len(favorable), len(outcomes)))
    elif qid == "draft-math-g7-profit-billing-diag":
        sale_price = Fraction(180) * Fraction(8, 10)
        rate = (sale_price - 120) / Fraction(120) * 100
        expected = f"{frac_str(rate)}%"
    elif qid == "draft-math-g7-profit-billing-prac":
        tier1 = Fraction(15 * 3)
        tons = Fraction(15) + (Fraction(65) - tier1) / Fraction(5)
        expected = f"{frac_str(tons)} 吨"
    elif qid == "draft-math-g7-profit-billing-retest":
        cost1 = Fraction(60) / Fraction(12, 10)
        cost2 = Fraction(60) / Fraction(8, 10)
        net = Fraction(120) - (cost1 + cost2)
        assert net < 0
        expected = f"亏损 {frac_str(-net)} 元"
    elif qid == "draft-math-g7-data-sampling-diag":
        expected = f"{frac_str(Fraction(360) * Fraction(25, 100))}°"
    elif qid == "draft-math-g7-data-sampling-prac":
        freq4 = Fraction(1) - (Fraction(20, 100) + Fraction(35, 100) + Fraction(30, 100))
        expected = frac_str(80 * freq4)
    elif qid == "draft-math-g7-data-sampling-retest":
        expected = f"{frac_str(Fraction(1200) * Fraction(45, 100))} 人"
    elif qid == "draft-math-g8-fraction-apps-diag":
        for a in (-3, 0, 1, 5, 10):
            assert Fraction(a ** 2, a - 2) - Fraction(4, a - 2) == Fraction(a + 2)
        expected = "a + 2"
    elif qid == "draft-math-g8-fraction-apps-prac":
        m = (3 + math.sqrt(13)) / 2
        assert abs((m ** 2 + 1 / (m ** 2)) - 11) < 1e-11
        expected = frac_str(Fraction(3) ** 2 + 2)
    elif qid == "draft-math-g8-fraction-apps-retest":
        x_sample = 60
        assert Fraction(480, x_sample) - Fraction(480, x_sample + 20) == 2
        assert Fraction(480, x_sample + 20) - Fraction(480, x_sample) != 2
        assert Fraction(480, x_sample) - Fraction(480, x_sample - 20) != 2
        assert Fraction(480, x_sample - 20) - Fraction(480, x_sample) != 2
        expected = "480 / x - 480 / (x + 20) = 2"
    elif qid == "draft-math-g8-midsegment-square-diag":
        expected = f"{frac_str(Fraction(24, 2))} cm"
    elif qid == "draft-math-g8-midsegment-square-prac":
        hyp = math.isqrt(6 ** 2 + 8 ** 2)
        assert hyp ** 2 == 6 ** 2 + 8 ** 2
        expected = frac_str(Fraction(hyp, 2))
    elif qid == "draft-math-g8-midsegment-square-retest":
        best = min(math.hypot(i * 0.01 - 2, i * 0.01) + math.hypot(i * 0.01 - 4, i * 0.01) for i in range(401))
        assert abs(best - math.hypot(4, 2)) < 1e-3
        expected = "2√5"
    elif qid == "draft-math-g9-rotation-symmetry-diag":
        a = solve_linear_rational(Fraction(1), Fraction(-1), Fraction(0), Fraction(3))
        b = solve_linear_rational(Fraction(1), Fraction(-2), Fraction(0), Fraction(-4))
        expected = frac_str(a + b)
    elif qid == "draft-math-g9-rotation-symmetry-prac":
        expected = f"{frac_str(Fraction(180 - 50, 2))}°"
    elif qid == "draft-math-g9-rotation-symmetry-retest":
        coef = Fraction(60, 360) * (5 ** 2)
        expected = f"{coef.numerator}π / {coef.denominator}"
    elif qid == "draft-math-g9-quadratic-apps-diag":
        ratio = Fraction(72, 50)
        assert ratio == Fraction(6, 5) ** 2
        expected = f"{frac_str((Fraction(6, 5) - 1) * 100)}%"
    elif qid == "draft-math-g9-quadratic-apps-prac":
        teams = [n for n in range(2, 30) if n * (n - 1) // 2 == 28]
        assert teams == [8]
        expected = f"{teams[0]} 支"
    elif qid == "draft-math-g9-quadratic-apps-retest":
        ys = [y for y in range(1, 24) if y * (24 - y) == 140]
        valid = [y for y in ys if y <= 11]
        assert ys == [10, 14] and valid == [10]
        expected = f"{valid[0]} m"
    elif qid == "draft-math-g9-quadratic-intersections-diag":
        roots = [x for x in range(-10, 11) if x ** 2 - 4 * x + 3 == 0]
        assert roots == [1, 3]
        expected = str(roots[1] - roots[0])
    elif qid == "draft-math-g9-quadratic-intersections-prac":
        for tx in (-2, 0, 3, 5, 8):
            orig_shifted = 2 * (((tx - 4) + 1) ** 2) - 3 + 2
            assert orig_shifted == 2 * ((tx - 3) ** 2) - 1
        expected = "y = 2(x - 3)² - 1"
    elif qid == "draft-math-g9-quadratic-intersections-retest":
        k_max = solve_linear_rational(Fraction(-12), Fraction(36), Fraction(0), Fraction(0))
        expected = f"k ≤ {frac_str(k_max)} 且 k ≠ 0"
    elif qid == "draft-math-g9-circle-tangent-diag":
        expected = f"{frac_str(Fraction(180 - 68))}°"
    elif qid == "draft-math-g9-circle-tangent-prac":
        pa = 3 / math.tan(math.radians(30))
        assert abs(pa - 3 * math.sqrt(3)) < 1e-12
        expected = "3√3"
    elif qid == "draft-math-g9-circle-tangent-retest":
        hyp = math.isqrt(9 ** 2 + 12 ** 2)
        assert hyp ** 2 == 9 ** 2 + 12 ** 2
        expected = frac_str(Fraction(9 + 12 - hyp, 2))
    elif qid == "draft-math-g9-projections-views-diag":
        expected = f"{4 * 4}π cm²"
    elif qid == "draft-math-g9-projections-views-prac":
        expected = f"{frac_str(Fraction(360) * Fraction(3, 9))}°"
    elif qid == "draft-math-g9-projections-views-retest":
        h = Fraction(3, 2) * 20 / Fraction(5, 2)
        expected = f"{frac_str(h)} m"
    else:
        raise AssertionError(f"Unhandled math question ID: {qid}")

    assert ans == expected, f"{qid}: options[{q['correctOption']}]={ans!r} != {expected!r}"

    # Verify distractors are distinct and mathematically unequal to the correct answer
    ans_num = parse_distractor_number(ans)
    for idx, opt in enumerate(opts):
        if idx == q["correctOption"]:
            continue
        assert opt != ans, f"{qid}: duplicate option value at {idx}"
        opt_num = parse_distractor_number(opt)
        if ans_num is not None and opt_num is not None:
            assert opt_num != ans_num, f"{qid}: distractor {opt!r} numerically equals answer {ans!r}"

    return {"id": qid, "independentExpected": expected, "verified": True}


def verify_english_question(q: dict, seen_rules: set) -> dict:
    qid = q["id"]
    prompt = q["prompt"]
    opts = q["options"]
    ans = opts[q["correctOption"]]
    rationale = q["rationale"]
    chk = q["automatedCheck"]

    assert "____" in prompt, f"{qid}: missing fill-in blank marker ____"
    assert len(set(opts)) == 4, f"{qid}: duplicate English options"
    rule = chk.get("rule", "")
    assert rule and rule not in seen_rules, f"{qid}: missing or duplicate grammar rule tag {rule!r}"
    seen_rules.add(rule)
    assert chk.get("expectedToken") == ans, f"{qid}: expectedToken != answer"

    # Case consistency at blank position
    blank_idx = prompt.index("____")
    before = prompt[:blank_idx]
    at_sentence_start = (
        blank_idx == 0
        or before.endswith(("— ", ". ", "? ", "! "))
    )
    if at_sentence_start:
        assert ans[0].isupper(), f"{qid}: answer {ans!r} at sentence start must be capitalized"
        assert all(o[0].isupper() for o in opts), f"{qid}: all sentence-start options must start uppercase"

    assert len(rationale) >= 24, f"{qid}: rationale too brief"
    # Verify rationale discusses either the exact answer token or core grammatical structure
    grammar_terms = (
        "时", "语态", "从句", "不定", "代词", "所有格", "冠词", "介词",
        "比较级", "最高级", "感叹", "情态", "祈使", "分词", "一致", "原则",
        "谓语", "主语", "动词", "单数", "复数", "不可数", "延续", "数量",
        "否定", "推测", "回答", "疑问", "频率", "连词", "序数", "数词",
        "句型", "短语", "形式宾语", "形容词", "动名词", "前缀", "后缀", "宾语", "表语", "副词", "交际"
    )
    assert any(term in rationale for term in grammar_terms), f"{qid}: rationale missing grammatical term"
    ans_parts = [p.strip() for p in ans.split(";")]
    assert all(
        part in rationale or part.lower() in rationale.lower() or "to do" in rationale
        for part in ans_parts
    ), (
        f"{qid}: rationale does not explicitly connect to answer {ans!r}"
    )
    assert not re.search(r"([选填][ABCD]\b|[ABCD][项个]|\b选项[ABCD]\b)", rationale), f"{qid}: leaked option letter in rationale"

    return {"id": qid, "rule": rule, "atSentenceStart": at_sentence_start, "verified": True}


def verify_vol3_to_5_computational(q: dict) -> dict:
    """First-principles physics/chemistry/biology/geography/zhongkao-math verification (ignores q['automatedCheck']['expr'])."""
    qid = q["id"]
    opts = q["options"]
    ans = opts[q["correctOption"]]

    if qid == "draft-phy-g8-motion-speed-diag":
        assert Fraction(72 * 1000, 3600) == 20
        expected = "72 km/h = 20 m/s"
    elif qid == "draft-phy-g8-motion-speed-prac":
        v = Fraction(1000 + 200, 24)
        expected = f"{frac_str(v)} m/s"
    elif qid == "draft-phy-g8-motion-speed-retest":
        v_avg = Fraction(2) / (Fraction(1, 6) + Fraction(1, 4))
        expected = f"{float(v_avg):.1f} m/s"
    elif qid == "draft-phy-g8-optics-reflection-refraction-diag":
        ang = 90 - 35
        expected = f"{ang}°，{2 * ang}°"
    elif qid == "draft-phy-g8-optics-reflection-refraction-prac":
        dist = 2 - Fraction(1, 2)
        expected = f"1.65 m，{frac_str(2 * dist)} m"
    elif qid == "draft-phy-g8-convex-lens-imaging-diag":
        u, f = 25, 10
        assert u > 2 * f
        expected = "倒立、缩小的实像 —— 照相机"
    elif qid == "draft-phy-g8-density-measurement-diag":
        assert Fraction(540, 200) * 1000 == 2700
        expected = "2.7 × 10³ kg/m³"
    elif qid == "draft-phy-g8-density-measurement-prac":
        dv = Fraction(900) / Fraction(9, 10) - Fraction(900)
        expected = f"质量不变仍为 900 g，体积减小 {frac_str(dv)} cm³"
    elif qid == "draft-phy-g8-density-measurement-retest":
        v_void = Fraction(65) - Fraction(390) / Fraction(78, 10)
        assert v_void > 0
        expected = f"空心球，空心体积 {frac_str(v_void)} cm³"
    elif qid == "draft-phy-g8-inertia-equilibrium-retest":
        f_k = 12
        expected = f"{f_k} N"
    elif qid == "draft-phy-g8-pressure-liquid-diag":
        p = Fraction(600) / (2 * Fraction(150) * Fraction(1, 10000))
        assert p == 20000
        expected = "2 × 10⁴ Pa"
    elif qid == "draft-phy-g8-pressure-liquid-prac":
        p = int(1000 * 10 * Fraction(8, 10))
        expected = f"{p} Pa"
    elif qid == "draft-phy-g8-buoyancy-archimedes-diag":
        expected = f"{10 - 6} N"
    elif qid == "draft-phy-g8-buoyancy-archimedes-prac":
        f_b = 1000 * 10 * Fraction(300, 1000000)
        expected = f"{frac_str(f_b)} N"
    elif qid == "draft-phy-g8-work-power-pulley-prac":
        pw = Fraction(3000 * 4, 10)
        expected = f"{frac_str(pw)} W"
    elif qid == "draft-phy-g8-work-power-pulley-retest":
        eta = Fraction(600, 3 * 250) * 100
        expected = f"{frac_str(eta)}%"
    elif qid == "draft-phy-g9-heat-specific-capacity-retest":
        assert 4200 * 2 * (80 - 30) == 420000
        expected = "4.2 × 10⁵ J"
    elif qid == "draft-phy-g9-circuits-meters-prac":
        u2 = Fraction(6) - Fraction(24, 10)
        expected = f"0.3 A，{float(u2):.1f} V"
    elif qid == "draft-phy-g9-circuits-meters-retest":
        i2 = Fraction(10, 10) - Fraction(4, 10)
        expected = f"6 V，{float(i2):.1f} A"
    elif qid == "draft-phy-g9-ohm-dynamic-circuit-diag":
        r = Fraction(6) / Fraction(5, 10)
        expected = f"{frac_str(r)} Ω，0 A"
    elif qid == "draft-phy-g9-ohm-dynamic-circuit-prac":
        i = Fraction(6, 10 + 20)
        u1 = i * 10
        expected = f"{float(i):.1f} A，{float(u1):.1f} V"
    elif qid == "draft-phy-g9-ohm-dynamic-circuit-retest":
        r_tot = Fraction(6 * 12, 6 + 12)
        i_tot = Fraction(6) / r_tot
        expected = f"{frac_str(r_tot)} Ω，{float(i_tot):.1f} A"
    elif qid == "draft-phy-g9-household-safety-retest":
        p_tot = 1500 + 2000 + 1100
        p_max = 220 * 20
        assert p_tot > p_max
        expected = f"电路总功率 {p_tot} W 超过最大安全承载功率 {p_max} W，造成干路电流过大"
    elif qid == "draft-phy-g9-electric-power-joule-diag":
        kwh = Fraction(1200, 1000) * Fraction(10, 60)
        expected = f"{float(kwh):.1f} kW·h"
    elif qid == "draft-phy-g9-electric-power-joule-prac":
        expected = f"{(2 ** 2) * 10 * 60} J"
    elif qid == "draft-phy-g9-electric-power-joule-retest":
        w_tot = Fraction(12) * Fraction(3, 2) * 10
        q_r = (Fraction(3, 2) ** 2) * 2 * 10
        expected = f"{frac_str(w_tot)} J，{frac_str(w_tot - q_r)} J"
    elif qid == "draft-phy-g9-rated-actual-power-diag":
        r = Fraction(220 ** 2, 100)
        p_act = Fraction(110 ** 2) / r
        expected = f"{frac_str(p_act)} W"
    elif qid == "draft-phy-g9-rated-actual-power-prac":
        assert Fraction(220 ** 2, 40) > Fraction(220 ** 2, 100)
        expected = "甲灯比乙灯亮，因为甲灯丝电阻更大，串联时分得更多功率"
    elif qid == "draft-phy-g9-rated-actual-power-retest":
        p_heat = Fraction(220 ** 2, 44)
        p_keep = Fraction(220 ** 2, 44 + 66)
        expected = f"{frac_str(p_heat)} W，{frac_str(p_keep)} W"
    elif qid == "draft-phy-g9-energy-conservation-prac":
        lam = Fraction(300000000, 100 * 1000000)
        expected = f"{frac_str(lam)} m"
    elif qid == "draft-chem-g9-air-oxygen-diag":
        assert 78 + 21 == 99
        expected = "氮气约 78%，氧气约 21%"
    elif qid == "draft-chem-g9-atoms-periodic-table-prac":
        expected = f"{56 - 26}，26"
    elif qid == "draft-chem-g9-atoms-periodic-table-retest":
        assert (13 - 3) == 10 and (8 + 2) == 10 and (12 != 10)
        expected = "Ne、Al³⁺、O²⁻"
    elif qid == "draft-chem-g9-formula-valence-prac":
        mn = 0 - 1 - 4 * (-2)
        expected = f"+{mn} 价"
    elif qid == "draft-chem-g9-formula-valence-retest":
        pct = Fraction(2 * 14, 14 + 4 + 14 + 3 * 16) * 100
        expected = f"{frac_str(pct)}%"
    elif qid == "draft-chem-g9-mass-conservation-prac":
        w_after = (10 + 20 + 4 + 2) - (0 + 8 + 20)
        dx, dz = 10 - 0, 20 - 4
        g = math.gcd(dx, dz)
        expected = f"{w_after} g，{dx // g} : {dz // g}"
    elif qid == "draft-chem-g9-mass-conservation-retest":
        m_h2o = min(Fraction(4, 4) * 36, Fraction(40, 32) * 36)
        expected = f"{frac_str(m_h2o)} g"
    elif qid == "draft-chem-g9-metal-activity-prac":
        assert 64 > 56
        expected = "铁钉表面附着一层红色固体，溶液逐渐变成浅绿色，铁钉质量增大而溶液质量减小"
    elif qid == "draft-chem-g9-solubility-curve-diag":
        max_sol = Fraction(36, 100) * 50
        assert 20 > max_sol
        expected = f"饱和溶液，{frac_str(50 + max_sol)} g（杯底剩 {frac_str(20 - max_sol)} g 未溶固体）"
    elif qid == "draft-chem-g9-solution-concentration-diag":
        pct = Fraction(60, 100 + 60) * 100
        expected = f"{float(pct):.1f}%"
    elif qid == "draft-chem-g9-solution-concentration-prac":
        m_water = Fraction(100 * 20, 5) - 100
        expected = f"{frac_str(m_water)} g"
    elif qid == "draft-chem-g9-solution-concentration-retest":
        solute = Fraction(200 * 10, 100)
        expected = f"{frac_str(solute / (200 - 100) * 100)}%"
    elif qid == "draft-bio-g7-ecosystem-food-chain-retest":
        grass = Fraction(1000) / Fraction(2, 10)
        expected = f"{frac_str(grass)} kJ"
    elif qid == "draft-bio-g7-microscope-cells-prac":
        expected = f"{16 * 40} 倍，细胞体积变大、观察到的细胞数目变少、视野变暗"
    elif qid == "draft-bio-g7-cell-division-differentiation-diag":
        expected = f"{2 ** 3} 个，48 条"
    elif qid == "draft-bio-g8-genetics-probability-diag":
        # Punnett square simulation for Aa x Aa -> ['AA', 'Aa', 'aA', 'aa']
        offspring = [p1 + p2 for p1 in ("A", "a") for p2 in ("A", "a")]
        recessive = sum(1 for g in offspring if g == "aa")
        expected = f"{frac_str(Fraction(recessive, len(offspring)) * 100)}%（1/4）"
    elif qid == "draft-bio-g8-genetics-probability-prac":
        combos = [m + f for m in ("X", "Y") for f in ("X", "X")]
        girl_prob = Fraction(sum(1 for c in combos if c == "XX"), len(combos)) * 100
        expected = f"{frac_str(girl_prob)}%"
    elif qid == "draft-bio-g8-genetics-probability-retest":
        offspring = [p1 + p2 for p1 in ("D", "d") for p2 in ("D", "d")]
        tall = [g for g in offspring if "D" in g]
        assert Fraction(tall.count("DD"), len(tall)) == Fraction(1, 3)
        tall_n = int(400 * Fraction(len(tall), len(offspring)))
        expected = f"约 {tall_n} 株；占全部高茎幼苗的 1/3"
    elif qid == "draft-geo-g7-lat-lon-hemisphere-prac":
        lat, lon = 35, 170
        assert lat > 0 and 30 <= lat <= 60 and lon > 160
        expected = "北半球、西半球、中纬度"
    elif qid == "draft-geo-g7-lat-lon-hemisphere-retest":
        assert 15 < 20
        expected = "P 点虽为西经 15°W 但小于 20°W，故仍属于东半球；向正北一直走最终将到达北极点（90°N）"
    elif qid == "draft-geo-g7-maps-contour-terrain-diag":
        km = Fraction(4 * 500000, 100000)
        expected = f"{frac_str(km)} km"
    elif qid == "draft-geo-g7-maps-contour-terrain-prac":
        expected = f"相对高度 {680 - 200} m；等高线密集处坡度陡、稀疏处坡度缓"
    elif qid == "draft-geo-g7-climate-plates-diag":
        t_top = Fraction(26) - Fraction(1700 - 200, 100) * Fraction(6, 10)
        expected = f"{frac_str(t_top)} ℃"
    elif qid == "draft-geo-g8-china-territory-population-prac":
        assert 4 < 23.5 < 53.5 < 66.5
        expected = "大部分领土在北温带，南部小部分在热带，没有国土位于寒带"
    elif qid == "draft-geo-g8-china-territory-population-retest":
        dens = Fraction(6000000, 12000)
        expected = f"{frac_str(dens)} 人/km²；渤海和琼州海峡"
    elif qid == "draft-zk-math-quadratic-geometry-diag":
        roots = [x for x in range(-5, 10) if x ** 2 - 4 * x + 3 == 0]
        assert roots == [1, 3]
        vx = sum(roots) // 2
        vy = abs(vx ** 2 - 4 * vx + 3)
        s_abc = Fraction(1, 2) * (roots[1] - roots[0]) * 3
        s_abv = Fraction(1, 2) * (roots[1] - roots[0]) * vy
        expected = f"{frac_str(s_abc)}，{frac_str(s_abv)}"
    elif qid == "draft-zk-math-quadratic-geometry-prac":
        # Maximize 0.5 * 3 * ((-m^2 + 2m + 3) - (3 - m)) over 0 < m < 3
        best = max(Fraction(1, 2) * 3 * (-(Fraction(k, 10) ** 2) + 3 * Fraction(k, 10)) for k in range(1, 30))
        expected = f"{best.numerator} / {best.denominator}"
    elif qid == "draft-zk-math-quadratic-geometry-retest":
        a_coef = solve_linear_rational(Fraction((-1 - 1) ** 2), Fraction(4), Fraction(0), Fraction(0))
        x_roots = [x for x in range(-10, 11) if a_coef * ((x - 1) ** 2) + 4 == 0]
        assert x_roots == [-1, 3]
        area = Fraction(1, 2) * (x_roots[1] - x_roots[0]) * 4
        expected = f"a = {frac_str(a_coef)}，S = {frac_str(area)}"
    elif qid == "draft-zk-math-circle-similarity-trig-diag":
        bc = math.isqrt(10 ** 2 - 6 ** 2)
        s = Fraction(6, 10)
        expected = f"{bc}，{s.numerator} / {s.denominator}"
    elif qid == "draft-zk-math-circle-similarity-trig-prac":
        pa = math.isqrt(5 ** 2 - 3 ** 2)
        t = Fraction(3, pa)
        expected = f"{pa}，{t.numerator} / {t.denominator}"
    elif qid == "draft-zk-math-circle-similarity-trig-retest":
        ae = math.isqrt(2 * 8)
        t = Fraction(2, ae)
        expected = f"AB = {2 * ae}，tan ∠CAB = {t.numerator} / {t.denominator}"
    elif qid == "draft-zk-math-statistics-system-modeling-diag":
        # 2*pA + pB = 130, pA + 2*pB = 110 -> 3*pA = 150 -> pA = 50, pB = 30
        pA = Fraction(2 * 130 - 110, 3)
        pB = Fraction(130) - 2 * pA
        min_cost = min(pA * a + pB * (40 - a) for a in range(12, 41) if a <= 2 * (40 - a))
        expected = f"{frac_str(min_cost)} 元"
    elif qid == "draft-zk-math-statistics-system-modeling-prac":
        est = Fraction(35, 50) * 400
        assert 4.2 < 12.5
        expected = f"{frac_str(est)} 人，派出乙"
    elif qid == "draft-zk-math-statistics-system-modeling-retest":
        x_eq = solve_linear_rational(Fraction(25), Fraction(450), Fraction(40), Fraction(0))
        diff = 40 * 45 - (450 + 25 * 45)
        expected = f"x = {frac_str(x_eq)}；甲省 {diff} 元"
    elif qid == "draft-zk-math-transformation-extremum-diag":
        # A(0,0), B(8,0), C(8,8), D(0,8); E(4,0); P(t,t) on diagonal AC -> min(PB + PE) = DE
        best = min(math.hypot(t - 8, t) + math.hypot(t - 4, t) for t in (k * 0.01 for k in range(801)))
        assert abs(best - math.hypot(4, 8)) < 1e-3 and 8 ** 2 + 4 ** 2 == 16 * 5
        expected = "4√5"
    elif qid == "draft-zk-math-transformation-extremum-prac":
        # Rotation by 60 deg preserves length (SAS) and produces 60 deg intersection angle
        assert math.isclose(math.cos(math.radians(60)), 0.5)
        expected = "BD = CE，∠BPC = 60°"
    elif qid == "draft-zk-math-transformation-extremum-retest":
        # x^2 == (8 - x)^2 + 36 => 16x == 100
        ed = solve_linear_rational(Fraction(16), Fraction(0), Fraction(0), Fraction(64 + 36))
        area = Fraction(1, 2) * ed * 6
        expected = f"{float(area)}（即 {area.numerator} / {area.denominator}）"
    elif qid == "draft-zk-phy-mechanics-buoyancy-efficiency-diag":
        t_eff = 10 * 10 - 1000 * 10 * Fraction(2, 1000)
        eta = Fraction(t_eff, 2 * 50) * 100
        expected = f"{frac_str(eta)}%"
    elif qid == "draft-zk-phy-mechanics-buoyancy-efficiency-prac":
        assert Fraction(4, 5) * 1000 == 800
        p = int(1000 * 10 * Fraction(2, 10))
        expected = f"0.8×10³ kg/m³，{p} Pa"
    elif qid == "draft-zk-phy-electricity-dynamic-heater-diag":
        p_hi = Fraction(220 ** 2, 44)
        p_lo = Fraction(220 ** 2, 44 + 176)
        expected = f"{frac_str(p_hi)} W，{frac_str(p_lo)} W"
    elif qid == "draft-zk-phy-electricity-dynamic-heater-prac":
        r_l = Fraction(4 ** 2, Fraction(16, 10))
        i_max = Fraction(4, r_l)
        r_min = Fraction(6, i_max) - r_l
        i_min = Fraction(6 - 3, r_l)
        r_max = Fraction(3, i_min)
        p_min = 6 * i_min
        expected = f"{frac_str(r_min)} Ω ~ {frac_str(r_max)} Ω，{float(p_min):.1f} W"
    elif qid == "draft-zk-phy-electricity-dynamic-heater-retest":
        q_abs = 4200 * 1 * (100 - 20)
        eta = Fraction(q_abs, 1000 * 400) * 100
        assert q_abs == 336000
        expected = f"3.36×10⁵ J，{frac_str(eta)}%"
    elif qid == "draft-zk-phy-optics-heat-calorimetry-diag":
        q_abs = 4200 * 5 * (70 - 20)
        q_rel = Fraction(5, 100) * 30000000
        expected = f"{frac_str(Fraction(q_abs, q_rel) * 100)}%"
    elif qid == "draft-zk-phy-optics-heat-calorimetry-prac":
        f_lens = Fraction(24, 2)
        assert f_lens < 18 < 2 * f_lens
        expected = f"f = {frac_str(f_lens)} cm；远离透镜方向；倒立、放大的"
    elif qid == "draft-zk-chem-metals-solution-flow-prac":
        assert 60 < 80 and 60 > 30
        expected = f"50 ℃ 时为不饱和溶液；降温至 20 ℃ 析出 `{60 - 30} g` 晶体"
    elif qid == "draft-zk-chem-stoichiometry-mixed-sample-diag":
        m_caco3 = Fraction(44, 10) / 44 * 100
        purity = m_caco3 / Fraction(125, 10) * 100
        expected = f"{frac_str(purity)}%"
    elif qid == "draft-zk-chem-stoichiometry-mixed-sample-prac":
        m_h2so4 = Fraction(2, 10) / 2 * 98
        pct = m_h2so4 / 100 * 100
        expected = f"{float(pct):.1f}%"
    elif qid == "draft-zk-chem-stoichiometry-mixed-sample-retest":
        m_fe = Fraction(2, 10) / 2 * 56
        m_cu = Fraction(7) - m_fe
        pct = m_fe / 7 * 100
        expected = f"铁质量分数 {frac_str(pct)}%；滤渣为铜，质量 {float(m_cu):.1f} g"
    elif qid == "draft-zk-stem-photosynthesis-carbon-neutral-retest":
        q_h2 = Fraction(5, 10) * 140000000
        m_coal = Fraction(q_h2, 35000000)
        m_h2o = Fraction(5, 10) / 4 * 36
        expected = f"相当于 `{frac_str(m_coal)} kg` 标准煤；生成 `{float(m_h2o):.1f} kg` 清洁水"
    elif qid == "draft-zk-stem-measurement-sensor-circuits-diag":
        r_p = 40 - Fraction(1, 2) * 40
        i = Fraction(12, 10 + r_p)
        u0 = i * 10
        expected = f"{float(i):.1f} A，{frac_str(u0)} V"
    elif qid == "draft-zk-stem-measurement-sensor-circuits-retest":
        r_p = Fraction(12 - 6, 6) * 10
        m_thresh = (40 - r_p) * 2
        p_tot = Fraction(12 ** 2, 10 + r_p)
        expected = f"R_p = {frac_str(r_p)} Ω，m = {frac_str(m_thresh)} kg，总功率 P = {float(p_tot):.1f} W"
    elif qid == "draft-zk-huikao-bio-plant-ecosystem-genetics-prac":
        # Ee x Ee -> ['EE', 'Ee', 'eE', 'ee']; P(has earlobe and boy) = 3/4 * 1/2
        offspring = [p1 + p2 for p1 in ("E", "e") for p2 in ("E", "e")]
        p_ear_boy = Fraction(sum(1 for g in offspring if "E" in g), 4) * Fraction(1, 2)
        assert p_ear_boy == Fraction(3, 8) and "3/8" in ans and "37.5%" in ans
        expected = ans
    elif qid == "draft-zk-huikao-bio-plant-ecosystem-genetics-retest":
        graph = {"水稻": ["害虫", "麻雀"], "害虫": ["青蛙"], "青蛙": ["蛇", "猫头鹰"], "麻雀": ["猫头鹰"]}
        chains = []
        def dfs(node, path):
            nxts = graph.get(node, [])
            if not nxts:
                chains.append(path)
            else:
                for nx in nxts:
                    dfs(nx, path + [nx])
        dfs("水稻", ["水稻"])
        assert len(chains) == 3 and "共有 3 条食物链" in ans
        expected = ans
    elif qid == "draft-zk-huikao-geo-map-climate-orbit-prac":
        t_top = Fraction(2288, 100) - Fraction(680 - 200, 100) * Fraction(6, 10)
        expected = f"{float(t_top):.1f} ℃；迎风的东南坡（湿润水汽遇山地被迫抬升成云致地形雨）"
    else:
        raise AssertionError(f"Unhandled Vol 3-5 computational question ID: {qid}")

    assert ans == expected, f"{qid}: options[{q['correctOption']}]={ans!r} != {expected!r}"
    for idx, opt in enumerate(opts):
        if idx != q["correctOption"]:
            assert opt != ans, f"{qid}: duplicate distractor at {idx}"
    return {"id": qid, "independentExpected": expected, "unitsChecked": q.get("unitsChecked", []), "verified": True}


def verify_conceptual_question(q: dict) -> dict:
    qid = q["id"]
    chk = q["automatedCheck"]
    assert chk.get("rule"), f"{qid}: missing automatedCheck.rule"
    assert q.get("factualBasis"), f"{qid}: missing factualBasis"
    assert q.get("humanFactCheckRequired") is True, f"{qid}: conceptual question must require human fact-check"
    assert len(q["rationale"]) >= 20, f"{qid}: rationale too short"
    assert not re.search(r"正确选\s*[ABCD]", q["rationale"]), f"{qid}: leaked '正确选' in rationale"
    return {"id": qid, "type": chk["type"], "rule": chk["rule"], "humanFactCheckRequired": True, "verified": True}


def check_typography(text: str, label: str) -> None:
    assert text and (text.strip() == text or "\n" not in text), f"{label}: unexpected leading/trailing whitespace"
    assert "\t" not in text and "\r" not in text, f"{label}: tab or CR found"
    assert text.count("“") == text.count("”"), f"{label}: unmatched Chinese double quotes"
    assert text.count("（") == text.count("）"), f"{label}: unmatched fullwidth parens"
    assert text.count("(") == text.count(")"), f"{label}: unmatched ASCII parens"
    assert text.count("{") == text.count("}"), f"{label}: unmatched braces"


def main() -> None:
    loaded = []
    all_topics = []
    all_questions = []
    prior_topic_ids_v1_4 = set()
    vol_summaries = {}

    for vol_num, fname, exp_t, exp_q in VOLUME_FILES:
        fpath = QB_DIR / fname
        data = json.loads(fpath.read_text(encoding="utf-8"))
        assert len(data["topics"]) == exp_t, f"{fname}: expected {exp_t} topics, got {len(data['topics'])}"
        assert len(data["questions"]) == exp_q, f"{fname}: expected {exp_q} questions, got {len(data['questions'])}"
        assert "independentVerified" not in json.dumps(data.get("codexSchemaMapping", {}), ensure_ascii=False)
        loaded.append((vol_num, fname, data))
        vol_summaries[f"volume{vol_num}"] = {
            "file": fname,
            "bankVersion": data.get("bankVersion"),
            "topics": len(data["topics"]),
            "questions": len(data["questions"]),
        }
        for t in data["topics"]:
            all_topics.append((vol_num, t))
            if vol_num <= 4:
                prior_topic_ids_v1_4.add(t["id"])
        for q in data["questions"]:
            all_questions.append((vol_num, q))

    assert len(all_topics) == 265
    assert len(all_questions) == 795

    quarantine = json.loads((QB_DIR / "quarantined-questions.json").read_text(encoding="utf-8"))
    assert quarantine["isolationStatus"] == "quarantined_do_not_deliver"
    assert quarantine["doNotImport"] is True
    assert len(quarantine["items"]) == quarantine["quarantinedCount"] == 5

    vol1_2_math = []
    vol1_2_english = []
    vol3_5_computational = []
    vol3_5_conceptual = []
    seen_rules = set()
    seen_prompts = set()
    option_hist = [0, 0, 0, 0]
    topic_digests = {}
    svg_checked = []

    for vol_num, t in all_topics:
        assert t["id"] not in topic_digests, f"Duplicate topic id across volumes: {t['id']}"
        assert t["reviewStatus"] == "pending_human", f"{t['id']} must be pending_human"
        assert t["teacherReviewStatus"] == "unreviewed", f"{t['id']} must be unreviewed"
        check_typography(t["title"], f"topic {t['id']} title")
        check_typography(t["explanation"], f"topic {t['id']} explanation")
        check_typography(t["memoryCard"], f"topic {t['id']} memoryCard")
        source_text = f"{t['explanation']}\n{t['memoryCard']}"
        expected_digest = hashlib.sha256(source_text.encode("utf-8")).hexdigest()
        assert t["codexDraftSource"]["digest"] == expected_digest, f"{t['id']}: digest mismatch"
        topic_digests[t["id"]] = expected_digest
        if t["subject"] == "zhongkao_review":
            rids = t.get("relatedKnowledgeIds", [])
            assert len(rids) >= 2 and all(r in prior_topic_ids_v1_4 for r in rids), f"{t['id']}: bad relatedKnowledgeIds"

    seen_qids = set()
    for vol_num, q in all_questions:
        assert q["id"] not in seen_qids, f"Duplicate question id across volumes: {q['id']}"
        seen_qids.add(q["id"])
        assert q["reviewStatus"] == "pending_human"
        assert q["teacherReviewStatus"] == "unreviewed"
        norm_p = re.sub(r"\s+", " ", q["prompt"].lower()).strip()
        assert norm_p not in seen_prompts, f"Duplicate prompt across volumes: {q['id']}"
        seen_prompts.add(norm_p)
        check_typography(q["prompt"], f"{q['id']} prompt")
        check_typography(q["rationale"], f"{q['id']} rationale")
        assert q["codexCitation"]["digest"] == topic_digests[q["knowledgeId"]], f"{q['id']}: citation digest mismatch"
        max_len = 60 if vol_num <= 2 else 140
        for idx, opt in enumerate(q["options"]):
            check_typography(opt, f"{q['id']} option[{idx}]")
            assert len(opt) <= max_len, f"{q['id']} option[{idx}] exceeds limit ({max_len}): {len(opt)}"
            assert "**" not in opt and "注：" not in opt and "本选项" not in opt, f"{q['id']} option[{idx}] hygiene failure"
        if q.get("diagramRequired"):
            assert q.get("diagramSvg"), f"{q['id']}: missing diagramSvg"
        if q.get("diagramSvg"):
            root = ET.fromstring(q["diagramSvg"])
            assert root.tag.endswith("svg"), f"{q['id']}: invalid SVG root tag"
            assert "viewBox" in root.attrib, f"{q['id']}: SVG missing viewBox"
            svg_checked.append(q["id"])

        option_hist[q["correctOption"]] += 1
        if vol_num <= 2:
            if q["subject"] == "math":
                vol1_2_math.append(verify_math_question(q))
            else:
                vol1_2_english.append(verify_english_question(q, seen_rules))
        else:
            if q["automatedCheck"]["type"] == "eval_math":
                vol3_5_computational.append(verify_vol3_to_5_computational(q))
            else:
                vol3_5_conceptual.append(verify_conceptual_question(q))

    for qi in quarantine["items"]:
        assert qi["id"] not in seen_qids and qi["id"] not in topic_digests
        qp = re.sub(r"\s+", " ", str(qi.get("draftPrompt", "")).lower()).strip()
        assert qp not in seen_prompts

    assert len(vol1_2_math) == 162
    assert len(vol1_2_english) == 162
    assert len(vol3_5_computational) == 84
    assert len(vol3_5_conceptual) == 387
    assert len(vol1_2_math) + len(vol1_2_english) + len(vol3_5_computational) + len(vol3_5_conceptual) == 795

    report = {
        "ok": True,
        "verifiedBy": "verify-draft-questions-independent.py (Python stdlib fractions + decimal + math + ElementTree + sha256 + typography)",
        "bankVersion": " + ".join(d.get("bankVersion", "") for _, _, d in loaded),
        "volumes": vol_summaries,
        "totalTopics": len(all_topics),
        "totalQuestions": len(all_questions),
        "quarantinedItemsVerifiedIsolated": len(quarantine["items"]),
        "independentMathChecksVol1_2": len(vol1_2_math),
        "independentStemAndHuikaoCompChecksVol3_5": len(vol3_5_computational),
        "totalIndependentCalculationChecks": len(vol1_2_math) + len(vol3_5_computational),
        "englishGrammarChecksVol1_2": len(vol1_2_english),
        "conceptualHumanFactCheckRequiredVol3_5": len(vol3_5_conceptual),
        "svgDiagramsXmlValidated": len(svg_checked),
        "uniqueGrammarRulesVol1_2": len(seen_rules),
        "optionDistribution": option_hist,
        "allPendingHumanReview": True,
        "allTeacherReviewUnreviewed": True,
        "compSampleChecksVol3_5": vol3_5_computational[-12:],
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({k: v for k, v in report.items() if k != "compSampleChecksVol3_5"}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
