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

The Level 2 scene was visually checked with its four-node vernier and off-beat dampener status displayed. The full three-tine Level 2 run has not yet been verified. No browser console errors were observed; `node --check game.js` passed.
