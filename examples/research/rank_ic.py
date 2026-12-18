"""A one-date Rank IC experiment with fictional observations."""
from math import isfinite, sqrt
from statistics import fmean
from typing import Mapping, Optional


def ranks(values: list[float]) -> list[float]:
    """Average the one-based ranks of exact ties, keeping input order."""
    order = sorted(range(len(values)), key=values.__getitem__)
    result = [0.0] * len(order)
    start = 0
    while start < len(order):
        stop = start + 1
        while stop < len(order) and values[order[start]] == values[order[stop]]:
            stop += 1
        for i in order[start:stop]:
            result[i] = (start + 1 + stop) / 2
        start = stop
    return result


def rank_ic(scores: Mapping[str, float], forward: Mapping[str, float]) -> tuple[int, Optional[float]]:
    """Align by instrument before ranking. Report undefined values explicitly."""
    keys = sorted(k for k in scores.keys() & forward.keys()
                  if isfinite(scores[k]) and isfinite(forward[k]))
    n = len(keys)
    if n < 3:
        return n, None
    xs = ranks([scores[k] for k in keys])
    ys = ranks([forward[k] for k in keys])
    mx, my = fmean(xs), fmean(ys)
    dx, dy = [x - mx for x in xs], [y - my for y in ys]
    scale = sqrt(sum(x*x for x in dx) * sum(y*y for y in dy))
    if scale == 0:
        return n, None
    return n, sum(x*y for x, y in zip(dx, dy)) / scale


if __name__ == "__main__":
    factor = {"A": 2, "B": 2, "C": 1, "D": 3, "E": 5, "F": 4}
    next_period = {"D": -2, "C": 1, "B": 3, "A": 4, "E": float("nan"), "G": 0}
    n, ic = rank_ic(factor, next_period)
    print(f"paired={n}, rank_ic={ic:.6f}" if ic is not None else f"paired={n}, undefined")
