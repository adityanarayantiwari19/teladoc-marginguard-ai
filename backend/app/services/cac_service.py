"""Agent 4 Service: Closed-Loop Margin-Aware CAC & Ad-Bid Optimizer."""

from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timezone

from app.models import CACOptimizationResult, CampaignOptimizationAction


def _state_capacity_map(conn: sqlite3.Connection) -> dict[str, float]:
    """Compute average therapist utilization % per licensed state."""
    rows = conn.execute("SELECT licensed_states, capacity_pct FROM therapists").fetchall()
    totals: dict[str, list[float]] = {}
    for row in rows:
        states = json.loads(row["licensed_states"])
        cap = float(row["capacity_pct"])
        for st in states:
            totals.setdefault(st, []).append(cap)
    return {st: round(sum(vals) / len(vals), 1) for st, vals in totals.items()}


def optimize_ad_bids(conn: sqlite3.Connection, persist: bool = True) -> CACOptimizationResult:
    """
    Evaluate every `(state, payer_id, campaign)` cohort against:
      - Payer denial rate (`payers_rules.denial_rate`)
      - State therapist capacity (`>= 90%` triggers capacity throttle)
      - Net margin per patient (`claims` average + campaign baseline)
    Reallocates cut ad budget proportionally to highest-margin open-capacity cohorts.
    """
    state_caps = _state_capacity_map(conn)
    payer_rows = conn.execute("SELECT payer_id, denial_rate FROM payers_rules").fetchall()
    denial_map = {str(r["payer_id"]): float(r["denial_rate"]) for r in payer_rows}

    claim_rows = conn.execute(
        """
        SELECT state, payer_id, AVG(net_margin) AS avg_margin
        FROM claims
        GROUP BY state, payer_id
        """
    ).fetchall()
    observed_margin_map = {
        (str(r["state"]), str(r["payer_id"])): float(r["avg_margin"])
        for r in claim_rows
    }

    campaigns = conn.execute("SELECT * FROM ad_campaigns ORDER BY campaign_id").fetchall()
    staged: list[dict] = []
    freed_dollars = 0.0
    total_before = 0.0

    for cmp in campaigns:
        cid = str(cmp["campaign_id"])
        st = str(cmp["state"])
        pid = str(cmp["payer_id"])
        prev_budget = float(cmp["daily_budget"])
        total_before += prev_budget
        cac = float(cmp["current_cac"])
        cap_pct = state_caps.get(st, 75.0)
        denial_rate = denial_map.get(pid, 0.05)
        net_margin = round(observed_margin_map.get((st, pid), float(cmp["net_margin_per_patient"])), 2)

        if denial_rate >= 0.50 or net_margin <= -15.0:
            action = "PAUSE_REALLOCATE"
            target_budget = round(prev_budget * 0.15, 2)
            reason = f"High denial/OON rate ({denial_rate*100:.0f}%) & negative net margin (${net_margin:.2f}). Redirected to Cash-Pay / In-Network."
        elif cap_pct >= 90.0:
            action = "THROTTLE_CAPACITY"
            target_budget = round(prev_budget * 0.55, 2)
            reason = f"{st} therapist supply at {cap_pct:.1f}% (>=90% threshold). Throttled bids to prevent intake waitlist churn."
        elif denial_rate >= 0.12 or net_margin < 5.0:
            action = "THROTTLE_DENIALS"
            target_budget = round(prev_budget * 0.65, 2)
            reason = f"Elevated denial rate ({denial_rate*100:.1f}%) compressing unit economics (${net_margin:.2f}/pt)."
        elif net_margin >= 30.0 and cap_pct < 85.0:
            action = "SCALE_UP"
            target_budget = prev_budget  # receives reallocated dollars below
            reason = f"High net margin (${net_margin:.2f}/pt) with {100.0 - cap_pct:.1f}% open {st} therapist capacity."
        else:
            action = "MAINTAIN"
            target_budget = prev_budget
            reason = f"Balanced unit economics (${net_margin:.2f}/pt) at {cap_pct:.1f}% {st} capacity."

        delta = prev_budget - target_budget
        if delta > 0:
            freed_dollars += delta

        staged.append(
            {
                "campaign_id": cid,
                "state": st,
                "payer_id": pid,
                "channel": str(cmp["channel"]),
                "previous_daily_budget": prev_budget,
                "new_daily_budget": target_budget,
                "current_cac": cac,
                "net_margin_per_patient": net_margin,
                "denial_rate": denial_rate,
                "state_capacity_pct": cap_pct,
                "action": action,
                "reason": reason,
            }
        )

    winners = [item for item in staged if item["action"] == "SCALE_UP"]
    if not winners:
        winners = [item for item in staged if item["action"] == "MAINTAIN"]

    if freed_dollars > 0 and winners:
        weight_sum = sum(max(w["net_margin_per_patient"], 10.0) for w in winners)
        for w in winners:
            share = max(w["net_margin_per_patient"], 10.0) / weight_sum
            add_amt = round(freed_dollars * share, 2)
            w["new_daily_budget"] = round(w["new_daily_budget"] + add_amt, 2)
            w["reason"] += f" +${add_amt:,.0f}/day shifted from throttled cohorts."

    actions: list[CampaignOptimizationAction] = []
    now = datetime.now(timezone.utc).isoformat()
    total_after = 0.0
    weighted_margin_before = 0.0
    weighted_margin_after = 0.0

    for item in staged:
        prev_b = item["previous_daily_budget"]
        new_b = item["new_daily_budget"]
        total_after += new_b
        delta_pct = round(((new_b - prev_b) / prev_b) * 100.0, 1) if prev_b > 0 else 0.0
        cac = max(item["current_cac"], 1.0)
        weighted_margin_before += (prev_b / cac) * item["net_margin_per_patient"]
        weighted_margin_after += (new_b / cac) * item["net_margin_per_patient"]

        status_str = (
            "PAUSED"
            if item["action"] == "PAUSE_REALLOCATE"
            else ("THROTTLED" if "THROTTLE" in item["action"] else "ACTIVE")
        )
        roas_net = round((item["net_margin_per_patient"] + cac) / cac, 2)

        if persist:
            conn.execute(
                """
                UPDATE ad_campaigns
                SET daily_budget = ?, net_margin_per_patient = ?, roas_net = ?,
                    status = ?, bid_rule = ?, updated_at = ?
                WHERE campaign_id = ?
                """,
                (
                    new_b,
                    item["net_margin_per_patient"],
                    roas_net,
                    status_str,
                    item["action"],
                    now,
                    item["campaign_id"],
                ),
            )

        actions.append(
            CampaignOptimizationAction(
                campaign_id=item["campaign_id"],
                state=item["state"],
                payer_id=item["payer_id"],
                channel=item["channel"],
                previous_daily_budget=round(prev_b, 2),
                new_daily_budget=round(new_b, 2),
                budget_delta_pct=delta_pct,
                current_cac=cac,
                net_margin_per_patient=item["net_margin_per_patient"],
                denial_rate=round(item["denial_rate"], 3),
                state_capacity_pct=item["state_capacity_pct"],
                action=item["action"],
                reason=item["reason"],
            )
        )

    if abs(weighted_margin_before) > 1e-6:
        lift_pct = round(((weighted_margin_after - weighted_margin_before) / abs(weighted_margin_before)) * 100.0, 1)
    else:
        lift_pct = 0.0

    summary = (
        f"Reallocated ${freed_dollars:,.0f}/day out of saturated/high-denial cohorts into "
        f"{len(winners)} high-margin in-network campaigns (+{lift_pct:.1f}% projected daily net contribution)."
    )

    return CACOptimizationResult(
        total_budget_before=round(total_before, 2),
        total_budget_after=round(total_after, 2),
        projected_net_margin_lift_pct=lift_pct,
        reallocated_dollars=round(freed_dollars, 2),
        actions=actions,
        executive_summary=summary,
    )
