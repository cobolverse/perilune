identification division.
program-id. guidance.
data division.
local-storage section.
01 sink-rate   comp-2.
01 seconds-to-go comp-2.
01 push-x      comp-2.
01 push-y      comp-2.
linkage section.
copy flight.
procedure division using flight-data.
    *> Brake to 1.2 m/s as the surface approaches.
    compute sink-rate = function sqrt(0.72 * altitude-m + 1.44)
    compute push-y = 1.62 + (0 - sink-rate - vertical-v) * 0.65
    compute push-y = function max(0.85, push-y)

    *> Cubic intercept with zero horizontal speed at the pad.
    compute seconds-to-go = function max(3,
        2 * altitude-m / (sink-rate + 1.2) - 6.5)
    compute push-x = (0 - 6 * offset-m / seconds-to-go
        - 4 * lateral-v) / seconds-to-go
    if altitude-m < 18
        compute push-x = 0 - lateral-v * 0.55
    end-if
    compute tilt-deg = function atan(push-x / push-y) * 57.29578

    *> Convert commanded acceleration to percent thrust.
    compute throttle = function sqrt(push-x * push-x
        + push-y * push-y) * (dry-kg + fuel-kg) * 100 / engine-n
    goback.
