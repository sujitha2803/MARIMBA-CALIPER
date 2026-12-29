# G1142 Playthrough Verification

Level 1 is an untimed, two-tine calibration puzzle. Acoustic dampeners are inactive. Both tines must be clamped within their labelled +/-0.06 mm tolerance to complete the level.

## Fresh-load verification

| Step | Input | Observed result |
| --- | --- | --- |
| Fresh load | Reload `index.html` with a clean best-score entry | Opening 3.50 mm; progress 0/2; elapsed 00:00; best 0000. |
| First hint | Click **START TRIAL** | `FIRST TINE · A / D → 3.65 mm` appears. |
| Incorrect action | Click the `+` jaw button once to 3.55 mm; wait for the tine and click the gate | The 3.65 mm tine's interval is 3.59–3.71 mm, so 3.55 mm is out of tolerance. Progress stays 0/2 and the first-tine hint remains visible. |
| Restart | Click **RESTART INTRO** | Opening returns to 3.50 mm; progress and elapsed reset to 0/2 and 00:00; the first-tine hint returns. |
| Stage 1 | Click the `+` jaw button three times to 3.65 mm; wait for the tine and click the gate | Tine accepted; progress 1/2; score 0100; first hint dismissed. |
| Stage 2 | Click the `+` jaw button five times to 3.90 mm; wait for the tine and click the gate | Tine accepted within 3.84–3.96 mm; progress 2/2; score 0225; `Level 1 complete.` appears. Elapsed reads 00:08 and remains frozen after completion. |

Gate clicks were made at reference canvas coordinates `(565, 280)` after mapping them through the visible canvas bounds. No countdown is used. The browser console reported no errors, and `node --check game.js` passed.

## Level 2 layout and transition verification

| Step | Input | Observed result |
| --- | --- | --- |
| Fresh load | Reload `index.html` | Level 1 remains selected: lower bowl, two-stage progress 0/2, opening 3.50 mm, elapsed 00:00, and no Next Level button. |
| Tutorial win | Set the jaws to 3.65 mm and 3.90 mm, then clamp both tines at the gate | Level 1 reaches 2/2 and reveals **NEXT LEVEL**. |
| Enter Level 2 | Click **NEXT LEVEL** | Advanced Network / Upper Bowl 02 appears with the four-node layout, active dampener status, progress 0/3, opening 3.50 mm, timer 00:00, and the 3.35 mm first-network hint. The Next Level button is hidden. |
| Reset Level 2 | Adjust the jaws once, then press `R` | Opening returns to 3.50 mm; progress and elapsed reset to 0/3 and 00:00; the next button stays hidden. Starting Level 2 again restores its first-tine hint. |
| Return to Level 1 | Reload after entering Level 2 | The original Level 1 setup returns, including its 3.50 mm opening, two-stage goal, lower bowl, and 3.65 mm first-tine hint. |

## Level 2 playthrough

Level 2 adds `constraints.requireCenteredPayloadAtClamp` independently of the width tolerance and dampener timing. It is not set for Level 1. A calibrated clamp with a drifting payload is blocked only in Level 2; the player must counterbalance before sorting.

The Level 2 dampener cycle repeats every 3.2 seconds: warning from 0.20–0.85 s, active surge from 0.85–1.35 s, and recovery from 1.35–2.10 s. The canvas status, segmented cycle bar, dampener lights, and footer identify each phase. Jaw changes add 0.24 sway during warning/off-beat, 0.42 during the active surge, and 0.075 during recovery.

Opening bounds, jaw step, width tolerance, gate capture distance, payload tilt thresholds, incoming speed, and dampener sway are now configured per level. Level 1's values are unchanged. Level 2 keeps the exact ±0.06 mm width tolerance, 158 px/s part speed, and 0.035 centered-payload limit.

Tuning was done one parameter at a time. A Level 2 speed trial at 145 px/s reached 2/3 with the existing balance timing but missed the final centered gate window, so speed was restored to 158 px/s. The only retained difficulty adjustment is `limits.gateCaptureDistance`: 102 → 120 px for Level 2 only. This widens its catch window by about 0.23 s without relaxing width or payload rules.

| Rule check | Input | Observed result |
| --- | --- | --- |
| Level 1 remains unchanged | Tune the first tine to 3.65 mm, let the balance drift, then clamp | Progress advances to 1/2. |
| Level 2 old tactic | Tune the first network tine to 3.35 mm, leave the beam drifting, then clamp | Width is in range (3.29–3.41 mm), but progress stays 0/3; center the payload before clamping. |

| Difficulty run | Input | Observed result |
| --- | --- | --- |
| Clean | Use the recovery window for the first adjustment; counterbalance at each stage before clamping | Level 1 remains 2/2; Level 2 clears 3/3 at 00:11. |
| Delayed | Wait until 00:02 before adjusting the first Level 2 tine, then balance and complete the same three stages | Level 2 clears 3/3 at 00:12. |

| Hazard timing check | Input | Observed result |
| --- | --- | --- |
| Just before | At 0.70 s, decrease one step | Visible warning reports surge in 0.1 s; opening 3.45 mm; balance marker 44.55% after 160 ms. |
| During | Restart and decrease at 1.00 s | Active-surge warning; opening 3.45 mm; marker 40.45% after 160 ms. |
| Recovery | Restart and decrease at 1.55 s | Recovery-window status; opening 3.45 mm; marker 48.30% after 160 ms. |
| Restart | Press `R` after the recovery test | Opening 3.50 mm; elapsed 00:00; progress 0/3; Level 2 start button restored. |

| Stage | Input | Observed result |
| --- | --- | --- |
| 1 · 3.35 mm | Wait for the recovery window, decrease the opening three steps, counterbalance right as the beam drifts, then clamp when centered | Accepted within 3.29–3.41 mm; progress 1/3. |
| 2 · 4.10 mm | Hold `D` to 4.05 mm; counterbalance against the displayed beam drift and clamp during the centered gate window | Accepted within 4.04–4.16 mm; progress 2/3. |
| 3 · 3.55 mm | Hold `A` to 3.60 mm; counterbalance against the displayed beam drift and clamp during the centered gate window | Accepted within 3.49–3.61 mm; progress 3/3; `Level 2 complete.` appears. Elapsed reads 00:11. |

The browser console reported no errors during either level. `node --check game.js` passed.
