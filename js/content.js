// Words and figures shown on the page. Edit freely: no 3D code here.
// `m` picks the meshes that belong to an entry. Masses are for all of them together,
// worked out from the 3D volumes and the material densities.

export const PROCESS = [
  { name: 'Sketch', style: 'photo', title: 'Capture the character', text: 'A C-shaped orange body, a tube handle at the front, large round side discs and fold-down pedals. The sketch leaves almost everything else open: there are no dimensions, no rear view and no interior.' },
  { name: 'Blocks', style: 'blocks', title: 'Set the big sizes', text: 'Simple solids fix the proportions first: the wheel, a body to wrap around it, round pods for the batteries and two pedals to stand on. Changing your mind costs nothing at this point.' },
  { name: 'Shape', style: 'clay', title: 'Model the side nobody drew', text: 'The body, handle, discs and pedals follow the sketch. The back had to be worked out in 3D, and the front lip moved up, so it should clear the road until the body pitches about 23 degrees forward.' },
  { name: 'Inside', style: 'xray', title: 'Give everything a place', text: 'Motor, batteries, electronics and a load-bearing frame all share the space around the wheel. Your weight runs through the pedals and two aluminum side frames into the axle. The shell carries the look, not the rider.' },
  { name: 'Product', style: 'final', title: 'Finish the product', text: 'Painted shell, anodized metal, smoked side covers, and visible bolts, because the two shell halves are screwed together so they can be opened and repaired. A heat sink and tail light were added at the back.' },
];

export const PARTS = [
  { k: 'shell', sys: 'Body', name: 'Body shell', m: /^shell_/, text: 'Two mirrored halves that wrap the wheel and form the top handle.', mat: 'Glass-filled nylon, painted', how: 'Injection molded', g: 2025 },
  { k: 'handle', sys: 'Body', name: 'Front handle', m: /^handle$/, text: 'A 28 mm tube, bent to follow the body. Two bolts pass through its ends.', mat: '6061-T6 aluminum', how: 'Tube bending', g: 157 },
  { k: 'trim', sys: 'Body', name: 'Highlight trims', m: /^(trim|crease)/, text: 'Thin raised lines that pick out the edges of the shell.', mat: 'ABS, painted', how: 'Injection molded', g: 9 },
  { k: 'lamp', sys: 'Body', name: 'Lights', m: /^(lamp|tail_lamp)/, text: 'Two 34 mm LED lamps in the nose and a red light at the back.', mat: 'Polycarbonate', how: 'Bought, 12 V', g: 44 },
  { k: 'seam', sys: 'Body', name: 'Shell bolts', m: /^(seam|screws_)/, text: 'Eight screws hold the shell to the frames. Four more bolts clamp its two halves together.', mat: 'Steel', how: 'Bought', g: 82 },
  { k: 'tire', sys: 'Wheel and motor', name: 'Tire', m: /^(tire|valve)$/, text: 'Tubeless, size 70/100-10. It has to be rated for at least 145 kg.', mat: 'Butyl rubber', how: 'Bought', g: 1484 },
  { k: 'hub', sys: 'Wheel and motor', name: 'Motor drum', m: /^hub/, text: 'The outside of the motor is also the rim. Magnets sit inside, and it turns with the tire.', mat: '6061-T6 aluminum', how: 'Cast, then machined', g: 4113 },
  { k: 'stator', sys: 'Wheel and motor', name: 'Shaft and stator', m: /^(stator|grommet)$/, text: 'The part of the motor that stands still. Its hollow 30 mm shaft carries the machine and lets the cable out. A placeholder shape for now.', mat: '4140 steel', how: 'Bought, power not set yet', g: 5007 },
  { k: 'bearing', sys: 'Wheel and motor', name: 'Bearings and nuts', m: /^(bearing|spacer|nut|tab_washer)/, text: 'Two 6006 bearings let the drum spin. Nuts, spacers and tab washers lock the shaft to the frames.', mat: 'Steel', how: 'Bought and turned', g: 506 },
  { k: 'frame', sys: 'Structure', name: 'Side frames', m: /^frame_/, text: 'The backbone. These 12 mm plates take the load from your feet to the axle.', mat: '7075-T6 aluminum', how: 'Machined, anodized', g: 2022 },
  { k: 'pedal', sys: 'Structure', name: 'Folding pedals', m: /^(pedal|grip)/, text: 'Hollow inside to save weight, with a grip pad on top. They fold up through 90 degrees.', mat: '6061-T6 aluminum, TPU pads', how: 'Extruded, machined', g: 1541 },
  { k: 'pin', sys: 'Structure', name: 'Hinges', m: /^(pin|hinge)/, text: 'A 12 mm hardened pin with spring washers, so a folded pedal is meant to stay up by itself.', mat: 'Hardened steel', how: 'Bought', g: 188 },
  { k: 'fender', sys: 'Structure', name: 'Inner fender', m: /^fender/, text: 'Keeps water and dirt from the tire away from the electronics.', mat: 'Polypropylene', how: 'Injection molded', g: 172 },
  { k: 'cells', sys: 'Power', name: 'Battery packs', m: /^(cells|battery)/, text: 'Sixteen cells on each side, in closed cases with their own protection board and a vent.', mat: 'Lithium-ion, PC/ABS', how: 'Bought cells, molded cases', g: 2004 },
  { k: 'controller', sys: 'Power', name: 'Controller', m: /^(controller|bracket)/, text: 'Keeps the machine upright by driving the motor. It is a placeholder shape for now.', mat: 'Sealed aluminum case', how: 'Bought, on a welded bracket', g: 372 },
  { k: 'heatsink', sys: 'Power', name: 'Heat sink', m: /^heatsink$/, text: 'Fins at the back, out in the airflow, to cool the controller.', mat: '6061-T6 aluminum', how: 'Machined, anodized', g: 117 },
  { k: 'pod', sys: 'Power', name: 'Side pods', m: /^(pod|cover|accent)/, text: 'A ring, a smoked cover and a painted accent close off each battery.', mat: 'PC/ABS and polycarbonate', how: 'Injection molded', g: 1342 },
];

// Production: which meshes stand in for each made part, and what to call it.
export const MADE = {
  frame: ['Side frame', ['frame_r'], '7075-T6 aluminum', '#c9ccd1'], hub: ['Motor drum', ['hub'], '6061-T6 aluminum', '#c9ccd1'],
  pedal: ['Pedal', ['pedal_r'], '6061-T6 aluminum', '#c9ccd1'], handle: ['Front handle', ['handle'], '6061-T6 aluminum', '#2b2d31'],
  shell: ['Body shell', ['shell_r'], 'Glass-filled nylon', 'shell'], pod: ['Pod ring', ['pod_r'], 'Flame-rated PC/ABS', '#2b2d31'],
  accent: ['Accent ring', ['accent_r'], 'ABS', 'accent'], cover: ['Side cover', ['cover_r', 'coverband_r'], 'Polycarbonate', '#54575d'],
  grip: ['Grip pad', ['grip_r'], 'TPU', '#2b2d31'], trim: ['Trims', ['trim_r', 'crease_r'], 'ABS', 'trim'],
  hub_plate: ['Motor side plate', ['hub_plate'], '6061-T6 aluminum', '#c9ccd1'], spacer: ['Axle spacer', ['spacer_r'], '4140 steel', '#8d9096'],
  tab_washer: ['Tab washer', ['tab_washer_r'], '1018 steel', '#8d9096'], bracket: ['Controller bracket', ['bracket'], '6061-T6 aluminum', '#8d9096'],
  heatsink: ['Heat sink', ['heatsink'], '6061-T6 aluminum', '#2b2d31'], battery: ['Battery case', ['battery_r'], 'Flame-rated PC/ABS', '#2b2d31'],
  battery_lid: ['Battery lid', ['battery_lid_r'], 'Flame-rated PC/ABS', '#2b2d31'], fender: ['Inner fender', ['fender'], 'Polypropylene', '#2b2d31'],
};
export const METHODS = { mold: 'Molding', mill: 'Milling', turn: 'Turning', coat: 'Finishing', thread: 'Tapping', bend: 'Bending', extrude: 'Extruding', cut: 'Laser cutting', weld: 'Welding' };

// Landing tests from the product documentation: load in newtons, highest stress in MPa,
// and candidate materials as [name, yield strength in MPa, note]. The first is the chosen one.
export const TESTS = {
  frame: { name: 'Side frame', n: 2450, peak: 250, max: 3, draw: 5, text: 'The pedal bends the lower plate, which makes this the part with the smallest margin.', yaw: 1.15, pitch: .18, at: [0, 0, 197], alt: [['7075 aluminum', 503, '1.0 kg per frame.'], ['6061 aluminum', 276, '0.97 kg per frame.'], ['4140 steel', 415, '2.8 kg per frame, almost three times as heavy.']] },
  axle: { name: 'Axle', n: 2500, peak: 188, max: 3, draw: 160, text: 'Two bearings hold the shaft while the side frame pushes one end down. The peak sits at a sharp corner, where the real stress may be higher.', yaw: .55, pitch: .28, at: [0, 0, 197], alt: [['4140 steel', 415, ''], ['304 stainless', 205, ''], ['7075 aluminum', 503, 'But threads and bearing seats would wear faster.']] },
  pedal: { name: 'Pedal', n: 2450, peak: 37, max: 8, draw: 70, text: 'The rider presses down, and the hinge stop pushes back with 11,100 N because it sits so close to the hinge.', yaw: .7, pitch: .42, at: [118, 0, 105], alt: [['6061 aluminum', 276, '']] },
};

export const PRESETS = [
  ['Signal orange', '#d2431f', '#d2431f', '#f0b59f', '#c9ccd1'], ['Lamp aqua', '#4fc4bc', '#17191b', '#d5f6f3', '#c9ccd1'],
  ['Chalk', '#f1f0ec', '#d2431f', '#c9ccd1', '#c9ccd1'], ['Night', '#24272b', '#8ff0e6', '#5a6066', '#33363a'],
  ['Cobalt', '#1f4fc4', '#f4c430', '#b9cdf6', '#c9ccd1'], ['Moss', '#5d7348', '#e9dfb8', '#a9b98f', '#33363a'],
];
export const SWATCHES = {
  shell: ['Body', ['#d2431f', '#f4c430', '#5d7348', '#4fc4bc', '#1f4fc4', '#7a4bb5', '#f1f0ec', '#24272b']],
  accent: ['Side rings', ['#d2431f', '#f4c430', '#5d7348', '#8ff0e6', '#1f4fc4', '#e87aa4', '#f1f0ec', '#17191b']],
  trim: ['Trim lines', ['#f0b59f', '#f6e3a1', '#a9b98f', '#d5f6f3', '#b9cdf6', '#d9c6ef', '#c9ccd1', '#5a6066']],
  metal: ['Frames and pedals', ['#c9ccd1', '#33363a', '#c9a96a', '#a86b4f']],
};
