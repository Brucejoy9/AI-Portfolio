"""Replay synthetic task observations. No device, server or message API is used."""
from dataclasses import dataclass
from typing import Iterable


@dataclass(frozen=True)
class Event:
    event_id: str
    task: str
    attempt: int
    kind: str
    artifact: str = ""


def reconcile(events: Iterable[Event], task: str, attempt: int) -> str:
    """Fold unordered, possibly duplicated evidence about one attempt."""
    unique: dict[str, Event] = {}
    for event in events:
        if event.task != task or event.attempt != attempt:
            continue
        if event.kind not in {"started", "rejected", "produced", "visible"}:
            raise ValueError("unknown event")
        if not event.event_id or unique.setdefault(event.event_id, event) != event:
            raise ValueError("conflicting event identity")
        if (event.kind in {"produced", "visible"}) != bool(event.artifact):
            raise ValueError("unexpected or missing artifact identity")

    observed = list(unique.values())
    outputs = {e.artifact for e in observed if e.kind == "produced"}
    views = {e.artifact for e in observed if e.kind == "visible"}
    rejected = any(e.kind == "rejected" for e in observed)
    if rejected:
        return "review-conflict" if outputs or views else "rejected"
    if len(outputs | views) > 1 or (views and not outputs):
        return "review-conflict"
    if views and outputs == views:
        return "visible"
    if outputs:
        return "awaiting-evidence"
    return "started" if observed else "unknown"


if __name__ == "__main__":
    history = [
        Event("a", "digest", 1, "rejected"),
        Event("b", "digest", 1, "visible", "edition-A"),
        Event("c", "digest", 2, "produced", "edition-B"),
        Event("d", "digest", 2, "visible", "edition-B"),
    ]
    for attempt in (1, 2):
        print(f"attempt {attempt}: {reconcile(history, 'digest', attempt)}")
