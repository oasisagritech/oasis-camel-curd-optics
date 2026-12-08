# Pendulum cradle: design and 10-minute bench test (revision 2 option)

Status: **proposed design, CAD drafted, not rendered, printed or tested.** Nothing here has been measured. Numbers marked *target* are acceptance goals set by the author, not results. Prices are the author's unverified estimates.

## What it is for

Revision 1 asks a person to lift the cup edge to a stop by hand. A person cannot repeat that motion exactly, so any run-to-run difference mixes the curd with the hand. Revision 2 replaces the hand with a pendulum cradle: cock it to a fixed angle, pull a pin, and gravity drops it onto a soft stop. The same step goes in every time.

The cup tilts about a single horizontal axle that points along the camera's line of sight. The cup surface therefore moves only inside the image plane (the 320 x 180 analysis view), not toward or away from the lens.

## Geometry

| Item | Value | Note |
|---|---|---|
| Axle | M8 bolt through two 608-2RS bearings | Both bearings sit in one stanchion behind the cup |
| Axle height | 5 to 10 mm above the filled cup's centre of mass | Estimated centre of mass 15 mm above the cup floor; **measure it** for your cup |
| Weight arm | 100 mm from axle to weight bolt | Hangs behind the stanchion, out of the camera's view |
| Counterweight | about 200 g of steel on an M12 bolt | Stack runs along the viewing axis, behind the arm (about 80 mm of washers) |
| Cocking angle | 12 degrees, optional 15 | Removable M4 pin |
| Stop | 20 x 20 x 4 mm Shore 20A silicone or neoprene pad | The 24 mm weight boss lands on it at 0 degrees |
| Reference marker | Fixed to the base, never to the cradle | Left of the cup, about 12 percent across the frame |

**Drop time.** For a simple pendulum, release to the stop is a quarter period: (pi/2) x sqrt(L/g) = 1.571 x sqrt(0.100/9.81) = 0.159 s. The default lab entry "Level-stop release" is 0.55 s, which fits: start recording at 0, pull the pin at about 0.35 to 0.40 s, contact at about 0.55 s. The real time depends on friction in the bearings and the cup's mass, so **measure it from video and enter that value**, not 0.55.

**Impact.** Rotational energy at the stop is a few millijoules, so a 4 mm soft pad is plenty. Bounce shows up as a second peak in the marker track.

## Changes from the first draft, and why

1. **No witness flag on the counterweight.** The analysis view is 320 x 180 pixels at about 2.5 px/mm, which is only about 128 x 72 mm. The counterweight is 100 mm below the axle, so it is never in frame. Instead, paint a contrasting dot on the front edge of the cup tray. The first frame where the dot stops moving marks contact.
2. **Cantilevered cradle instead of a U-cradle.** A bearing ear in front of the cup would block the camera. Both bearings are behind the cup; the tray sticks out toward the lens.
3. **Level the base.** The first draft said not to level the bench and to let the counterweight find vertical. But the stop is fixed to the base, so a tilted base changes the angle the cradle travels and the impact speed. Set the base level to within 0.5 degrees (bubble level or phone level), and write the reading on the run sheet.
4. **Printable stanchion block, not a printed baseplate.** A 300 x 200 mm printed base does not fit most 256 mm beds. Keep the existing sheet-stock base and print the stanchion, stop post and marker post, which bolt to it.
5. **Larger step than revision 1.** Revision 1 uses about 2 degrees (2.8 mm at 80 mm). This design starts at 12 degrees, about six times larger. Peak displacement, pixel scale and the 5 percent target below are untested at that size. If the surface sloshes or the tracked edge leaves its box, try a smaller angle before changing anything else.

## Parts added to the bench list

About 5 to 8 USD (250 to 400 EGP) in local hardware, **unverified**:

- 2 x 608-2RS bearings (8 x 22 x 7 mm)
- 1 x M8 bolt, 80 to 120 mm, with 2 locknuts and 4 washers (80 mm is enough; 120 mm also works)
- 1 x M4 x 40 mm pin with pull ring
- about 200 g of steel M12 washers or nuts, plus an M12 bolt and nut
- 1 x 20 x 20 x 4 mm silicone or neoprene pad, glued with cyanoacrylate or epoxy
- printed parts (PETG or PLA+, 30 percent gyroid, 0.2 mm layers): cradle, arm, stanchion, stop post, marker post

CAD: `hardware/openscad/pendulum_cradle.scad`. Part status: **CAD drafted.** It has not been rendered to STL, sliced or printed, so no part is "CAD available", "sliced" or "print-tested" yet.

## 10-minute bench test (before any milk)

**Question:** does the cradle give repeatable peak displacement, no bounce and a steady camera?

**Needed:** the assembled bench, a phone or USB camera at 60 fps (30 fps reads a firm gel that rings quickly about 10 % low; see `sim/README.md`) with focus and exposure locked, 50 mL of tap water, a 50 mL cup of set gelatine, firm yogurt or agar, a timer, and the browser lab (`/products/camel-curd-optics/`).

**Minutes 0 to 2, setup.** Level the base and record the reading. Mount the camera, lock focus and exposure. Check the gold marker is at the left (about X 12, Y 44 percent), the right surface edge at about X 74, Y 48 percent, and the tray dot is visible at the bottom. Measure a 10 mm vertical mark to get the pixel scale (target near 2.5 px/mm).

**Minutes 2 to 5, water, 5 drops (W1 to W5).** Fill 50 mL, seat the cup, cock to 12 degrees, insert the pin. Record; pull the pin smoothly at about 0.4 s; stop at 3.0 s. Wait 10 s between runs.

**Minutes 5 to 8, gel, 5 drops (G1 to G5).** Same cup shape and fill height, same procedure.

**Minutes 8 to 10, analysis.** Load the 10 clips into the lab. For each, find the frame where the tray dot stops and enter that time as the level-stop release. Run "Analyze full clip" and export each observation.

**Acceptance targets (author's goals, not validated):**

| Check | Target |
|---|---|
| Frame stability | marker moves less than 1.0 analysis pixel after impact |
| Bounce | no second peak within 0.10 s of contact |
| Repeatability | coefficient of variation of peak marker-corrected displacement over G1 to G5 below 5 percent |
| Separation | mean peak for water more than 3 times the gel's, with non-overlapping ranges |

**If a check fails:** add rubber feet (stability), use a softer pad (bounce), re-level and re-measure the release time (repeatability), re-check the tracking box position (separation). Keep every original clip and note the failure.

**What a pass means:** this jig is repeatable enough to try camel-milk curd. It does not show the reading predicts firmness; that needs the rheometer comparison in the dairy protocol.
