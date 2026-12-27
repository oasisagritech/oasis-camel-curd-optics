// Camel Curd Optics: single-axis pendulum cradle (revision 3a: revision 3 plus a base-foot overlap fix)
// Oasis Agritech, CERN-OHL-P-2.0 (hardware design). Author: Hicham Haddad (ORCID 0009-0006-3958-1190).
// STATUS: CAD drafted. Rendered to STL; not sliced or printed. Check clearances before printing.
//
// Export one part at a time, for example:
//   openscad -o cradle.stl     -D 'part="cradle"'     pendulum_cradle.scad
//   openscad -o arm.stl        -D 'part="arm"'        pendulum_cradle.scad
//   openscad -o stanchion.stl  -D 'part="stanchion"'  pendulum_cradle.scad
//   openscad -o stop_post.stl  -D 'part="stop_post"'  pendulum_cradle.scad
//   openscad -o marker_post.stl -D 'part="marker_post"' pendulum_cradle.scad
// part="assembly" shows everything in place, cocked by cock_deg, for a visual check.
//
// Axes (millimetres): x = right in the camera image, y = away from the camera,
// z = up. The axle runs along y, so the cup tilts inside the image plane.
// The camera looks along +y. The tray holding the cup sticks out toward the camera
// (negative y). The stanchion and weight arm sit behind the cup, out of view.

// ---------- material profile: https://oasisagritech.org/designs/print-guide/ ----------
// Starting values, not print-tested. Export mating parts with the same profile.
material_profile = "PLA_BENCH";  // "PLA_BENCH" (geometry as drawn) | "PETG_FIELD" | "ASA_FIELD"
shrink_comp = -1;                // added size in percent; -1 = profile value (ASA 0.3, others 0)
fit_clearance = -1;              // added radial clearance in mm on sliding and snap fits; -1 = profile value
mat_shrink = shrink_comp >= 0 ? shrink_comp : material_profile == "ASA_FIELD" ? 0.3 : 0;
mat_fit = fit_clearance >= 0 ? fit_clearance : material_profile == "ASA_FIELD" ? 0.2 : material_profile == "PETG_FIELD" ? 0.1 : 0;
assert(material_profile == "PLA_BENCH" || material_profile == "PETG_FIELD" || material_profile == "ASA_FIELD", "unknown material_profile");
module mat_scale() { scale((1 + mat_shrink / 100) * [1, 1, 1]) children(); }

part = "assembly";
cock_deg = 12;          // 12 or 15; used only by the assembly preview
$fn = 64;

// ---- sample cup (check against the cup you actually use) ----
cup_od = 50 + 4;        // 50 mm inside diameter plus an assumed 2 mm wall
cup_h = 50;
fill_h = 25;            // fill depth above the inner floor
cup_com_h = 15;         // ASSUMED centre-of-mass height above cup floor when filled
axle_above_com = 7.5;   // spec: 5 to 10 mm
axle_to_floor = cup_com_h + axle_above_com;   // 22.5

// ---- pendulum ----
arm_len = 100;          // axle centre to the weight-bolt centre
weight_bolt_d = 12;     // M12
wash_od = 24;
base_clear = 10;        // lowest part above the base board
axle_z = arm_len + wash_od / 2 + base_clear;  // axle height above the base top

// ---- 608-2RS bearing and M8 axle ----
brg_od = 22; brg_w = 7; brg_fit = 0.15;
m8_clear = 8.4;
m8_nut_af = 13; m8_nut_h = 6.5;

// ---- layout along y (negative = toward the camera) ----
stan_len = 22;          // stanchion occupies y = 0 .. stan_len
gap = 4;                // washer gap between parts
plate_t = 8;
plate_y1 = -gap;                 // plate back face
plate_y0 = plate_y1 - plate_t;   // plate front face (-12)
arm_t = 12;
arm_y0 = stan_len + gap;         // 26
arm_y1 = arm_y0 + arm_t;         // 38

plate_w = 52;           // kept inside the cup's silhouette so its edge is not seen
plate_top = 32;
tray_t = 4;
tray_w = 60;
cup_cy = plate_y0 - 2 - cup_od / 2;   // cup axis position along y

// cocking pin holes, measured above the axle, rotated by the cocking angle
pin_d = 4.3;
pin_r12 = 17; pin_r15 = 26;

module cyl_y(d, y0, y1) { translate([0, y1, 0]) rotate([90, 0, 0]) cylinder(d = d, h = y1 - y0); }
module hex_y(af, y0, y1) { translate([0, y1, 0]) rotate([90, 0, 0]) cylinder(d = af / cos(30), h = y1 - y0, $fn = 6); }

// ---------- shared shape helpers (revision 3: rounded, ribbed, lighter) ----------
// rr2d: rounded rectangle, centred. ext_y: extrude a 2D profile drawn in (x, z) along y.
module rr2d(w, d, r) {   // hull of four corner circles: stays solid even when r = d/2 (a slot)
  rr = min(r, w / 2, d / 2);
  hull() for (sx = [-1, 1], sy = [-1, 1]) translate([sx * (w/2 - rr), sy * (d/2 - rr)]) circle(r = rr);
}
module ext_y(y0, y1) { translate([0, y1, 0]) rotate([90, 0, 0]) linear_extrude(height = y1 - y0) children(); }
// rounded plate with a 0.6 mm chamfer on the bed edge (also stops elephant's foot)
module plate(cx, cy, w, d, h, r) {
  translate([cx, cy, 0]) hull() {
    linear_extrude(height = 0.6) rr2d(w - 1.2, d - 1.2, max(r - 0.6, 0.5));
    translate([0, 0, 0.6]) linear_extrude(height = h - 0.6) rr2d(w, d, r);
  }
}

// ---------- cradle: rounded plate + spoked tray + cup lip (z relative to the axle) ----------
tray_z0 = -(axle_to_floor + tray_t);   // -26.5, the bed face
tray_ro = (cup_od + 7) / 2;            // tray ring outer radius = lip outer radius
tray_ri = 18;                          // ring inner radius; the cup rim rests on r 18..30.5
module cradle_plate_2d() {
  r_top = plate_w / 2;
  hull() {
    translate([0, plate_top - r_top]) circle(r = r_top);
    translate([0, tray_z0 + 3]) rr2d(plate_w, 6, 3);
  }
}
module cradle() {
  difference() {
    union() {
      // plate: rounded arch (no window: its flat ceiling would need bridging, and the cup hides it anyway)
      ext_y(plate_y0, plate_y1) cradle_plate_2d();
      translate([0, 0, tray_z0]) {
        // ring under the cup rim, with four spokes
        translate([0, cup_cy, 0]) {
          difference() { cylinder(r = tray_ro, h = tray_t); translate([0, 0, -0.1]) cylinder(r = tray_ri, h = tray_t + 0.2); }
          for (a = [0, 90]) rotate([0, 0, a]) translate([-3, -tray_ro + 1, 0]) cube([6, 2 * tray_ro - 2, tray_t]);
        }
        // neck joining the ring to the plate, with rounded flanks
        hull() {
          translate([0, cup_cy + tray_ri, 0]) cylinder(r = 8, h = tray_t);
          translate([-plate_w/2, plate_y0 - 1, 0]) cube([plate_w, plate_t + 1, tray_t]);
        }
      }
      // lip around the cup base (fit unchanged)
      translate([0, cup_cy, -axle_to_floor])
        difference() {
          cylinder(d = cup_od + 7, h = 6);
          translate([0, 0, -0.1]) cylinder(d = cup_od + 0.8, h = 6.2);
        }
    }
    // axle clearance and nut pocket (nut on the front face)
    cyl_y(m8_clear, plate_y0 - 1, plate_y1 + 1);
    hex_y(m8_nut_af + 0.4, plate_y0 - 1, plate_y0 + m8_nut_h);
    // cocking pin holes: rest positions straight above the axle
    translate([0, 0, pin_r12]) cyl_y(pin_d, plate_y0 - 1, plate_y1 + 1);
    translate([0, 0, pin_r15]) cyl_y(pin_d, plate_y0 - 1, plate_y1 + 1);
    // two M3 holes through the lip for nylon thumbscrews that hold the cup
    translate([0, cup_cy, -axle_to_floor + 3])
      rotate([0, 90, 0]) cylinder(d = 3.2, h = cup_od + 12, center = true);
  }
}

// ---------- weight arm (behind the stanchion; z relative to the axle) ----------
// Note: the slot makes the printed arm about 4 g lighter than revision 2, which shifts the
// pendulum period slightly; the bench calibration (docs) measures the period, so no constant changes.
module arm() {
  difference() {
    ext_y(arm_y0, arm_y1) difference() {
      // two bosses joined by a 14 mm bar, with 6 mm fillets where they meet
      offset(r = -6) offset(r = 6) union() {
        circle(d = 24); translate([0, -arm_len]) circle(d = 24);
        translate([0, -arm_len / 2]) square([14, arm_len], center = true);
      }
      translate([0, -arm_len / 2]) rr2d(5, arm_len - 36, 2.5);    // lightening slot
    }
    cyl_y(m8_clear, arm_y0 - 1, arm_y1 + 1);
    // M8 bolt head sits in a hex pocket on the back face so the arm turns with the bolt
    hex_y(m8_nut_af + 0.4, arm_y1 - 5.5, arm_y1 + 1);
    // M12 weight bolt along y at the bottom; head in a hex pocket on the front face
    translate([0, 0, -arm_len]) cyl_y(weight_bolt_d + 0.5, arm_y0 - 1, arm_y1 + 1);
    translate([0, 0, -arm_len]) hex_y(18 + 0.4, arm_y0 - 1, arm_y0 + 7.5);
  }
}

// ---------- stanchion (z measured from the base top) ----------
foot_t = 5;
head_top = axle_z + 34;                // 156, unchanged overall height
// head: boss round the bearings, flat top that carries the cocking-pin holes (full 22 mm deep)
module stanchion_head_2d() {
  hull() {
    translate([0, axle_z]) circle(r = 20);
    translate([-3, head_top - 9]) rr2d(32, 18, 6);
  }
}
// column: drawn 16 mm deep (y 3..19), stepped in from the head for a lighter I-shaped look
col_y0 = 3; col_y1 = stan_len - 3;
module stanchion_2d() {
  difference() {
    union() {
      // tapered column, flared into the foot
      polygon([[-24, foot_t - 0.01], [24, foot_t - 0.01], [12, axle_z - 14], [-12, axle_z - 14]]);
      for (s = [-1, 1]) translate([s * 24, foot_t]) scale([s, 1]) difference() {
        square([8, 8]); translate([8, 8]) circle(r = 8);
      }
    }
    // A-frame window through the column
    hull() {
      translate([0, foot_t + 14]) rr2d(32, 8, 4);
      translate([0, axle_z - 34]) circle(r = 4);
    }
  }
}
module stanchion() {
  difference() {
    union() {
      plate(0, 8.5, 80, 33, foot_t, 6);   // rev 3a: foot ends at y = 25 so the stop post foot (y >= 26) does not overlap it
      ext_y(0, stan_len) stanchion_head_2d();
      ext_y(col_y0, col_y1) stanchion_2d();
    }
    translate([0, 0, axle_z]) {
      // bearing pockets: one from each face, with a thin web between
      cyl_y(brg_od + brg_fit, -1, brg_w + 0.2);
      cyl_y(brg_od + brg_fit, stan_len - brg_w - 0.2, stan_len + 1);
      cyl_y(m8_clear + 0.6, -1, stan_len + 1);
      // pin holes at the cocked positions (cradle turns counter-clockwise seen from the camera)
      for (p = [[pin_r12, 12], [pin_r15, 15]])
        translate([-p[0] * sin(p[1]), 0, p[0] * cos(p[1])]) cyl_y(pin_d, -1, stan_len + 1);
    }
    // four M5 holes in the foot
    for (x = [-32, 32], y = [-2, stan_len - 2])   // rev 3a: rear holes at y = 20 (were 24)
      translate([x, y, -1]) cylinder(d = 5.4, h = foot_t + 2);
  }
}

// ---------- level stop post: damped stop for the weight boss ----------
// The 20 x 20 x 4 mm silicone pad is glued into the pocket; the 24 mm weight boss (x = -12 at rest) rests against it at 0 degrees.
stop_top = axle_z - arm_len + 14;      // 36
module stop_post() {
  difference() {
    union() {
      plate(-25, 37, 30, 22, foot_t, 4);   // rev 3a: foot y = 26..48 (was 22..42), clear of the stanchion foot
      // wedge column: full-height +x face (x = -12), back face sloping
      ext_y(arm_y0, arm_y1) polygon([[-12, 0], [-12, stop_top], [-19, stop_top], [-27, foot_t], [-27, 0]]);
    }
    // pad pocket on the +x face, centred on the weight-bolt height
    translate([-12 - 4, arm_y0 - 0.1, axle_z - arm_len - 10]) cube([4.1, arm_t + 0.2, 20]);
    for (y = [arm_y0 + 5, arm_y1 + 5]) translate([-34, y, -1]) cylinder(d = 5.4, h = foot_t + 2);   // rev 3a: holes at y = 31 and 43 (were 24 and 40)
  }
}

// ---------- marker post: holds the fixed gold reference marker in the meniscus plane ----------
marker_x = -55;         // left of the cup, from the default tracking box at 12 percent of the frame
marker_h = axle_z - axle_to_floor + fill_h + 2.9;   // a little above the liquid level
module marker_post() {
  translate([marker_x, cup_cy - 5, 0]) difference() {
    union() {
      plate(0, 5, 28, 18, foot_t, 4);
      // cross-section column (two 12 x 4 fins), solid 8 x 8 block at the top for the pin
      translate([0, 5, 0]) {
        for (a = [0, 90]) rotate([0, 0, a]) translate([-6, -2, 0]) cube([12, 4, marker_h - 12]);
        translate([-4, -4, marker_h - 14]) cube([8, 8, 14]);
      }
    }
    translate([0, 5, marker_h - 6]) rotate([0, 90, 0]) cylinder(d = 2.5, h = 12, center = true); // marker pin
  }
}

module assembly() {
  color("gainsboro") translate([0, 0, 0]) stanchion();
  color("dimgray") translate([0, 0, axle_z]) rotate([0, 0, 0])
    rotate([0, -cock_deg, 0]) { cradle(); arm(); }   // rotate about +y; sign matches the right side rising
  color("orange") stop_post();
  color("gold") marker_post();
}

mat_scale() if (part == "assembly") assembly();
else if (part == "cradle") cradle();
else if (part == "arm") arm();
else if (part == "stanchion") stanchion();
else if (part == "stop_post") stop_post();
else if (part == "marker_post") marker_post();
