identification division.
program-id. dynamics.
data division.
local-storage section.
01 acceleration comp-2.
01 ax comp-2.
01 ay comp-2.
01 radians-now comp-2.
01 delta-t comp-2.
01 spent comp-2.
linkage section.
copy flight.
procedure division using flight-data.
    move 0.05 to delta-t
    *> A rate-limited attitude servo, 12 degrees per second.
    compute angle-deg = angle-deg + function min(0.6,
        function max(-0.6, tilt-deg - angle-deg))
    compute angle-deg = function min(40, function max(-40, angle-deg))
    compute radians-now = angle-deg / 57.29578
    *> First order engine lag. Exhaust velocity 3050 m/s.
    compute burn-pct = burn-pct + (function min(100,
        function max(0, throttle)) - burn-pct) * 0.2
    compute spent = burn-pct * engine-n * delta-t / 305000
    if spent > fuel-kg
        move fuel-kg to spent
        compute burn-pct = spent * 305000 / (engine-n * delta-t)
    end-if
    compute acceleration = engine-n * burn-pct
        / (100 * (dry-kg + fuel-kg - 0.5 * spent))
    compute fuel-kg = fuel-kg - spent
    compute ax = acceleration * function sin(radians-now)
    compute ay = acceleration * function cos(radians-now) - 1.62
    compute offset-m = offset-m + (lateral-v + 0.5 * ax * delta-t) * delta-t
    compute altitude-m = altitude-m + (vertical-v + 0.5 * ay * delta-t) * delta-t
    compute lateral-v = lateral-v + ax * delta-t
    compute vertical-v = vertical-v + ay * delta-t

    *> Contact codes: 1 soft, 2 hard, 3 missed pad, 4 tipped.
    if altitude-m <= 0
        move 0 to altitude-m
        move 1 to ground-flag
        if function abs(angle-deg) > 8
            move 4 to ground-flag
        end-if
        if function abs(offset-m) > 15
            move 3 to ground-flag
        end-if
        if function abs(lateral-v) > 1
            move 2 to ground-flag
        end-if
        if function abs(vertical-v) > 2.5
            move 2 to ground-flag
        end-if
    end-if
    goback.
