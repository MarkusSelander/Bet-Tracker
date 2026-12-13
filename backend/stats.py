from collections import Counter
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple


SETTLED_STATUSES = {"won", "lost", "push", "cashed"}
EXACT_FILTERS = ("sport", "bookie", "tipster", "league", "ticket_type", "status")
ODDS_BUCKETS = [
    {"name": "1.00-1.50", "min": 1.0, "max": 1.5},
    {"name": "1.51-2.00", "min": 1.51, "max": 2.0},
    {"name": "2.01-3.00", "min": 2.01, "max": 3.0},
    {"name": "3.01-5.00", "min": 3.01, "max": 5.0},
    {"name": "5.01+", "min": 5.01, "max": float("inf")},
]


def _has_value(value: Any) -> bool:
    return value is not None and value != ""


def _exact_filters(filters: Dict[str, Any]) -> Dict[str, Any]:
    return {key: filters[key] for key in EXACT_FILTERS if _has_value(filters.get(key))}


def filter_bets(bets: List[Dict[str, Any]], **filters: Any) -> List[Dict[str, Any]]:
    date_from = filters.get("date_from")
    date_to = filters.get("date_to")
    exact = _exact_filters(filters)
    odds_min = filters.get("odds_min")
    odds_max = filters.get("odds_max")

    def matches(bet: Dict[str, Any]) -> bool:
        bet_date = bet.get("date") or ""
        if _has_value(date_from) and bet_date < date_from:
            return False
        if _has_value(date_to) and bet_date > date_to:
            return False
        for key, value in exact.items():
            if bet.get(key) != value:
                return False
        odds = bet.get("odds")
        if odds_min is not None and (odds is None or odds < odds_min):
            return False
        if odds_max is not None and (odds is None or odds > odds_max):
            return False
        return True

    return [bet for bet in bets if matches(bet)]


def bets_mongo_query(user_id: str, **filters: Any) -> Dict[str, Any]:
    query: Dict[str, Any] = {"user_id": user_id}
    date_from = filters.get("date_from")
    date_to = filters.get("date_to")
    if _has_value(date_from) or _has_value(date_to):
        date_q: Dict[str, Any] = {}
        if _has_value(date_from):
            date_q["$gte"] = date_from
        if _has_value(date_to):
            date_q["$lte"] = date_to
        query["date"] = date_q
    query.update(_exact_filters(filters))
    odds_min = filters.get("odds_min")
    odds_max = filters.get("odds_max")
    if odds_min is not None or odds_max is not None:
        odds_q: Dict[str, Any] = {}
        if odds_min is not None:
            odds_q["$gte"] = odds_min
        if odds_max is not None:
            odds_q["$lte"] = odds_max
        query["odds"] = odds_q
    return query


def _filter_options(bets: List[Dict[str, Any]], field: str, *, skip_empty: bool = False) -> List[str]:
    # Match compute_breakdown's labels without calculating and sorting every group's ROI.
    return sorted({bet.get(field) or "Unknown" for bet in bets if not skip_empty or bet.get(field)})


def build_analytics_summary(
    bets: List[Dict[str, Any]],
    option_bets: List[Dict[str, Any]],
    chart_bets: List[Dict[str, Any]],
) -> Dict[str, Any]:
    return {
        "stats": compute_stats(bets),
        "chart": build_chart_data(chart_bets),
        "sports": compute_breakdown(bets, "sport"),
        "leagues": compute_breakdown(bets, "league"),
        "odds_range": compute_odds_range_breakdown(bets),
        "bookmakers": compute_breakdown(bets, "bookie"),
        "tipsters": compute_breakdown(bets, "tipster", skip_empty=True),
        "ticket_types": compute_breakdown(bets, "ticket_type"),
        "sport_options": _filter_options(option_bets, "sport"),
        "bookie_options": _filter_options(option_bets, "bookie"),
        "tipster_options": _filter_options(option_bets, "tipster", skip_empty=True),
    }


def _empty_group(name: str) -> Dict[str, Any]:
    return {
        "name": name,
        "bets": 0,
        "stake": 0,
        "result": 0,
        "won": 0,
        "lost": 0,
        "push": 0,
        "pending": 0,
    }


def _accumulate(group: Dict[str, Any], bet: Dict[str, Any]) -> None:
    group["bets"] += 1
    status = bet.get("status")
    if status in SETTLED_STATUSES:
        group["stake"] += bet.get("stake", 0) or 0
        group["result"] += bet.get("result", 0) or 0
    if status in ("won", "lost", "push", "pending"):
        group[status] += 1


def _finalize_group(group: Dict[str, Any]) -> Dict[str, Any]:
    decided = group["won"] + group["lost"]
    stake = group["stake"]
    result = group["result"]
    return {
        "name": group["name"],
        "bets": group["bets"],
        "win_rate": (group["won"] / decided * 100) if decided > 0 else 0,
        "stake": stake,
        "result": result,
        "roi": (result / stake * 100) if stake > 0 else 0,
        "profit_loss": result,
        "won": group["won"],
        "lost": group["lost"],
        "push": group["push"],
        "pending": group["pending"],
    }


def compute_breakdown(
    bets: List[Dict[str, Any]],
    field: str,
    *,
    skip_empty: bool = False,
) -> List[Dict[str, Any]]:
    groups: Dict[str, Dict[str, Any]] = {}
    for bet in bets:
        raw = bet.get(field)
        if skip_empty and not raw:
            continue
        name = raw if raw else "Unknown"
        if name not in groups:
            groups[name] = _empty_group(name)
        _accumulate(groups[name], bet)
    rows = [_finalize_group(group) for group in groups.values()]
    return sorted(rows, key=lambda row: row["result"], reverse=True)


def compute_odds_range_breakdown(bets: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    groups = {bucket["name"]: _empty_group(bucket["name"]) for bucket in ODDS_BUCKETS}
    for bet in bets:
        odds = bet.get("odds")
        if odds is None:
            continue
        for bucket in ODDS_BUCKETS:
            if bucket["min"] <= odds <= bucket["max"]:
                _accumulate(groups[bucket["name"]], bet)
                break
    return [_finalize_group(group) for group in groups.values() if group["bets"] > 0]


def parse_days(days: Optional[str]) -> Optional[int]:
    if days is None or days == "" or str(days).lower() == "all":
        return None
    return int(days)


def chart_date_bounds(
    *,
    days: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    now: Optional[datetime] = None,
) -> Tuple[Optional[str], Optional[str]]:
    if _has_value(date_from) or _has_value(date_to):
        return (date_from or None, date_to or None)
    parsed = parse_days(days)
    if days is not None and parsed is None:
        return (None, None)
    window = parsed if parsed is not None else 30
    now = now or datetime.now(timezone.utc)
    start = (now - timedelta(days=window)).strftime("%Y-%m-%d")
    return (start, None)


def build_chart_data(bets: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    daily_data: Dict[str, Dict[str, Any]] = {}

    for bet in bets:
        date = bet.get("date")
        if not date:
            continue
        if date not in daily_data:
            daily_data[date] = {
                "date": date,
                "daily_pl": 0,
                "cumulative_pl": 0,
                "bets": 0,
                "daily_stake": 0,
                "cumulative_stake": 0,
            }
        daily_data[date]["bets"] += 1
        if bet.get("status") in SETTLED_STATUSES:
            daily_data[date]["daily_pl"] += bet.get("result", 0) or 0
            daily_data[date]["daily_stake"] += bet.get("stake", 0) or 0

    chart_data = []
    cumulative_pl = 0
    cumulative_stake = 0
    for date in sorted(daily_data.keys()):
        row = daily_data[date]
        cumulative_pl += row["daily_pl"]
        cumulative_stake += row["daily_stake"]
        row["cumulative_pl"] = cumulative_pl
        row["cumulative_stake"] = cumulative_stake
        chart_data.append(row)
    return chart_data


def _bet_chrono_key(bet: Dict[str, Any]) -> Tuple[str, str]:
    return (bet.get("date") or "", bet.get("time") or "00:00:00")


def compute_stats(all_bets: List[Dict[str, Any]]) -> Dict[str, Any]:
    settled = [bet for bet in all_bets if bet.get("status") in SETTLED_STATUSES]
    total_stake = sum(bet.get("stake", 0) for bet in settled)
    total_profit_loss = sum(bet.get("result", 0) for bet in settled)

    counts = Counter(bet.get("status") for bet in all_bets)
    current_streak = 0
    current_streak_type: Optional[str] = None
    best_win_streak = 0
    worst_loss_streak = 0
    settled.sort(key=_bet_chrono_key)
    for bet in settled:
        status = bet.get("status")
        if status not in ("won", "lost"):
            continue
        current_streak = current_streak + 1 if status == current_streak_type else 1
        current_streak_type = status
        if status == "won":
            best_win_streak = max(best_win_streak, current_streak)
        else:
            worst_loss_streak = max(worst_loss_streak, current_streak)

    decided = counts["won"] + counts["lost"]
    return {
        "total_bets": len(all_bets),
        "total_stake": total_stake,
        "total_profit_loss": total_profit_loss,
        "roi": (total_profit_loss / total_stake * 100) if total_stake > 0 else 0,
        "won_count": counts["won"],
        "lost_count": counts["lost"],
        "push_count": counts["push"],
        "pending_count": counts["pending"],
        "cashed_count": counts["cashed"],
        "win_rate": (counts["won"] / decided * 100) if decided > 0 else 0,
        "current_streak": current_streak,
        "current_streak_type": current_streak_type,
        "recent_form": [
            {
                "bet_id": bet.get("bet_id"),
                "date": bet.get("date"),
                "status": bet["status"],
                "game": bet.get("game"),
            }
            for bet in settled[-10:]
        ],
        "best_win_streak": best_win_streak,
        "worst_loss_streak": worst_loss_streak,
    }
