import pytest

from sport_detection import detect_sport_from_game


@pytest.mark.parametrize(("game", "sport"), [
    ("NHL Kings vs Jets", "Ice Hockey"),
    ("MLB Giants vs Cubs", "Baseball"),
    ("EHF Barcelona", "Handball"),
    ("Bulls - Lakers", "Basketball"),
    ("Arsenal vs Chelsea", "Football"),
    ("A. Fox v B. Cruz", "Tennis"),
    ("", "Other"),
    ("Unclassified", "Other"),
])
def test_csv_fallback_prioritizes_leagues_then_names_then_match_format(game, sport):
    assert detect_sport_from_game(game) == sport
