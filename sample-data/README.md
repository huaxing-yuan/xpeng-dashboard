# Sample driving day

A desensitized one-day sample for trying the dashboard without exporting your own data.

- **One day:** two drives on 2025-11-12 (date shifted) — 9.2 km and 14.0 km — **23.3 km** total, **max 94 km/h**
- **9,563 rows per file** (1 Hz), covering 08:29–15:55 UTC (09:29–16:55 CET)
- The longest continuous drive is 14.0 km; no single drive in the source data exceeds 15 km. The 15+ km figure is the day total across both drives.
- Drop all three CSVs onto the landing page, or use **Import data**

| File | Contents |
| --- | --- |
| `sample-day-operation.csv` | Speed, longitudinal/lateral acceleration, steering angle, pedals, gear, odometer |
| `sample-day-power-energy.csv` | Motor speed and torque, battery voltage/current, SOC, temperatures, remaining range |
| `sample-day-status.csv` | Doors, windows, trunk, tire pressures |

## How it was anonymized

- `vin` and `vmodel` columns removed.
- Absolute odometer rebased to 0 km.
- Timestamps shifted by a fixed offset: the date is changed, the time of day is preserved.
- Original file names (which contained a device/session ID) replaced with generic names.
- No GPS coordinates are present in the source export; the 3D route is reconstructed in the browser from speed and steering.

The sample is illustrative only, not for diagnostics or warranty.
