"""CheckInAdapter (spec, architecture): how a stamp is proven.

Today: a button tap (`ButtonCheckIn`). Later: GPS near the location, or a QR code at the venue. The stamps
route only talks to this interface, so swapping the proof is a new class and one line in `ADAPTERS`.
"""

from typing import Protocol

from app import models


class CheckInAdapter(Protocol):
    method: str

    def verify(self, user: models.User, location: models.Location) -> None:
        """Raise an HTTPException when the visitor may not collect this stamp. Return when they may."""


class ButtonCheckIn:
    """The POC: tapping "Collect stamp" is the proof."""

    method = "button"

    def verify(self, user: models.User, location: models.Location) -> None:
        return None


class GpsCheckIn:
    """STUB. Shaped for real GPS: accepts the stamp without checking distance.

    To go live: take the browser's coordinates in the request, compare with `location.lat/lng`
    (app/geo.py haversine_km) and raise HTTPException(403, "You need to be at <name> to collect this
    stamp.") when too far.
    """

    method = "gps"

    def verify(self, user: models.User, location: models.Location) -> None:
        return None


ADAPTERS: dict[str, CheckInAdapter] = {a.method: a for a in (ButtonCheckIn(), GpsCheckIn())}


def get_checkin_adapter(method: str) -> CheckInAdapter:
    return ADAPTERS[method]
