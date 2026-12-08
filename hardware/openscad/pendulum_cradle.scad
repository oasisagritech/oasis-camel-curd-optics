// Camel Curd Optics: single-axis pendulum cradle (revision 2 option)
// Oasis Agritech, CERN-OHL-P-2.0 (hardware design). Author: Hicham Haddad (ORCID 0009-0006-3958-1190).
// STATUS: CAD drafted. Not yet rendered, exported to STL, sliced or printed.
//         Open in OpenSCAD, render each part, and check clearances before printing.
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

// ---------- cradle: plate + tray + cup lip (z relative to the axle) ----------
module cradle() {
  difference() {
    union() {
      // plate
      translate([-plate_w/2, plate_y0, -(axle_to_floor + tray_t)])
        cube([plate_w, plate_t, plate_top + axle_to_floor + tray_t]);
      // tray under the cup, reaching toward the camera
      translate([-tray_w/2, plate_y0 - (cup_od + 4), -(axle_to_floor + tray_t)])
        cube([tray_w, cup_od + 4 + plate_t, tray_t]);
      // lip around the cup base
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
module arm() {
  difference() {
    union() {
      translate([0, arm_y0, 0]) rotate([-90, 0, 0]) cylinder(d = 24, h = arm_t);          // top disc
      translate([-7, arm_y0, -arm_len]) cube([14, arm_t, arm_len]);                        // bar
      translate([0, arm_y0, -arm_len]) rotate([-90, 0, 0]) cylinder(d = 24, h = arm_t);    // bottom boss
    }
    cyl_y(m8_clear, arm_y0 - 1, arm_y1 + 1);
    // M8 bolt head sits in a hex pocket on the back face so the arm turns with the bolt
    hex_y(m8_nut_af + 0.4, arm_y1 - 5.5, arm_y1 + 1);
    // M12 weight bolt along y at the bottom; head in a hex pocket on the front face
    translate([0, 0, -arm_len]) cyl_y(weight_bolt_d + 0.5, arm_y0 - 1, arm_y1 + 1);
    translate([0, 0, -arm_len]) hex_y(18 + 0.4, arm_y0 - 1, arm_y0 + 7.5);
  }
}

// ---------- stanchion block (z measured from the base top) ----------
module stanchion() {
  difference() {
    union() {
      // foot, bolted to the base board
      translate([-40, -8, 0]) cube([80, stan_len + 16, 6]);
      // column
      translate([-15, 0, 0]) cube([30, stan_len, axle_z]);
      // head block, wide enough for the pin holes
      translate([-28, 0, axle_z - 28]) cube([56, stan_len, 62]);
    }
    translate([0, 0, axle_z]) {
      // bearing pockets: one from each face, with a thin web between
      translate([0, 0, 0]) cyl_y(brg_od + brg_fit, -1, brg_w + 0.2);
      translate([0, 0, 0]) cyl_y(brg_od + brg_fit, stan_len - brg_w - 0.2, stan_len + 1);
      cyl_y(m8_clear + 0.6, -1, stan_len + 1);
      // pin holes at the cocked positions (cradle turns counter-clockwise seen from the camera)
      for (p = [[pin_r12, 12], [pin_r15, 15]])
        translate([-p[0] * sin(p[1]), 0, p[0] * cos(p[1])]) cyl_y(pin_d, -1, stan_len + 1);
    }
    // four M5 holes in the foot
    for (x = [-32, 32], y = [-2, stan_len + 2])
      translate([x, y, -1]) cylinder(d = 5.4, h = 8);
  }
}

// ---------- level stop post: damped stop for the weight boss ----------
// The 20 x 20 x 4 mm silicone pad is glued into the pocket; the 24 mm weight boss (x = -12 at rest) rests against it at 0 degrees.
module stop_post() {
  difference() {
    union() {
      translate([-40, arm_y0 - 4, 0]) cube([30, arm_t + 8, 6]);                       // foot
      translate([-26, arm_y0, 0]) cube([14, arm_t, axle_z - arm_len + 14]);           // column (+x face at x = -12)
    }
    // pad pocket on the +x face, centred on the weight-bolt height
    translate([-12 - 4, arm_y0 - 0.1, axle_z - arm_len - 10]) cube([4.1, arm_t + 0.2, 20]);
    for (y = [arm_y0 - 2, arm_y1 + 2]) translate([-34, y, -1]) cylinder(d = 5.4, h = 8);
  }
}

// ---------- marker post: holds the fixed gold reference marker in the meniscus plane ----------
marker_x = -55;         // left of the cup, from the default tracking box at 12 percent of the frame
marker_h = axle_z - axle_to_floor + fill_h + 2.9;   // a little above the liquid level
module marker_post() {
  translate([marker_x, cup_cy - 5, 0]) difference() {
    union() {
      translate([-15, -5, 0]) cube([30, 20, 6]);
      translate([-5, 0, 0]) cube([10, 10, marker_h]);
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

if (part == "assembly") assembly();
else if (part == "cradle") cradle();
else if (part == "arm") arm();
else if (part == "stanchion") stanchion();
else if (part == "stop_post") stop_post();
else if (part == "marker_post") marker_post();
