import unittest
from itertools import permutations
from math import nan

from delivery import Event, reconcile
from rank_ic import rank_ic, ranks


class EvidenceTests(unittest.TestCase):
    def test_replay_is_order_independent(self):
        output = Event("a", "t", 1, "produced", "v1")
        view = Event("b", "t", 1, "visible", "v1")
        for sequence in permutations([view, output, view]):
            self.assertEqual(reconcile(sequence, "t", 1), "visible")

    def test_cross_attempt_or_cross_task_is_not_proof(self):
        events = [Event("a", "t", 1, "produced", "v1"),
                  Event("b", "t", 2, "visible", "v1"),
                  Event("c", "u", 1, "visible", "v1")]
        self.assertEqual(reconcile(events, "t", 1), "awaiting-evidence")
        self.assertEqual(reconcile(events, "t", 3), "unknown")

    def test_conflicts_are_never_marked_complete(self):
        view = Event("a", "t", 1, "visible", "v2")
        for event in (Event("b", "t", 1, "produced", "v1"), Event("c", "t", 1, "rejected")):
            self.assertEqual(reconcile([view, event], "t", 1), "review-conflict")
        with self.assertRaises(ValueError):
            reconcile([view, Event("a", "t", 1, "visible", "v3")], "t", 1)

    def test_invalid_events_fail_closed(self):
        for kind in ["invented", "visible", "produced"]:
            with self.assertRaises(ValueError):
                reconcile([Event("x", "t", 1, kind)], "t", 1)


class ResearchTests(unittest.TestCase):
    def test_ties_use_average_rank(self):
        self.assertEqual(ranks([2, 1, 4, 2]), [2.5, 1, 4, 2.5])

    def test_align_then_rank(self):
        scores = {"A": 1, "B": 5, "C": 3, "D": 2, "F": 1}
        returns = {"B": -1, "C": 2, "A": 4, "D": nan, "E": 5}
        self.assertEqual(rank_ic(scores, returns), (3, -1.0))

    def test_ties_in_both_series(self):
        scores = {"A": 1, "B": 1, "C": 3, "D": 4}
        returns = {"D": 3, "C": 3, "B": 2, "A": 1}
        n, value = rank_ic(scores, returns)
        self.assertEqual(n, 4)
        self.assertAlmostEqual(value, 8 / 9)

    def test_uninformative_input_has_no_score(self):
        flat = {"A": 3, "B": 3, "C": 3}
        self.assertEqual(rank_ic(flat, flat), (3, None))
        self.assertEqual(rank_ic(flat, {"B": 2}), (1, None))


if __name__ == "__main__":
    unittest.main()
