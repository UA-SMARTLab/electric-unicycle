// Power and electronics: parts, schematics (drawn as SVG) and the cell comparison.
const $ = id => document.getElementById(id);
export const EPARTS = {
  cell: { n: 'Molicel INR-18650-M35A', r: 'Battery cell', q: '32', s: '3.5 Ah, 10 A continuous, 3.6 V', w: 'Sixteen in series on each side. It matches the 400 Wh in the design.', u: 'https://www.nkon.nl/en/rechargeable/molicel-inr18650-m35a-3500mah-10a.html', f: 'NKON' },
  bms: { n: 'TI BQ76952', r: 'Battery monitor', q: '2', s: '3 to 16 cells in series, cell balancing', w: 'Watches all sixteen cells, balances them, and drives the switches that connect the pack.', u: 'https://www.ti.com/product/BQ76952', f: 'TI' },
  fuse: { n: 'Mersen MDC08B40B', r: 'Pack fuse', q: '2', s: '40 A, 80 V DC, breaks up to 10 kA', w: 'Ordinary 32 V car fuses are not enough here. This one is made for battery modules and rated above 67.2 V.', u: 'https://www.mersen.com/en/products/mdc08b-dc-distribution/mdc08b40b', f: 'Mersen' },
  fet: { n: 'Infineon IPT015N10N5', r: 'Power switch (MOSFET)', q: '10', s: '100 V, 1.5 mΩ, 300 A', w: 'Six switch the motor phases and two sit in each battery. Low resistance means less heat in a sealed box.', u: 'https://www.mouser.com/datasheet/3/70/1/Infineon_IPT015N10N5_DataSheet_v02_04_EN.pdf', f: 'Datasheet' },
  drv: { n: 'TI DRV8353', r: 'Motor gate driver', q: '1', s: '9 to 100 V, three phases, three current amplifiers', w: 'Turns the processor’s signals into gate pulses and measures the current in each phase.', u: 'https://www.ti.com/product/DRV8353', f: 'TI' },
  mcu: { n: 'ST STM32G474RE', r: 'Balance computer', q: '1', s: '170 MHz, motor timers, five fast ADCs, CAN', w: 'Reads the tilt, works out the balance and controls the motor current.', u: 'https://www.st.com/en/microcontrollers-microprocessors/stm32g474re.html', f: 'ST' },
  safe: { n: 'ST STM32G0B1RE', r: 'Safety and pack processor', q: '3', s: '64 MHz, CAN, two watchdogs', w: 'One checks the balance computer with its own tilt sensor. One in each battery reports its state.', u: 'https://www.st.com/resource/en/datasheet/stm32g0b1re.pdf', f: 'Datasheet' },
  imu: { n: 'Bosch BMI088', r: 'Tilt sensor', q: '2', s: '3-axis gyroscope and accelerometer, built for vibration', w: 'Two of them, so one faulty sensor can be noticed.', u: 'https://www.bosch-sensortec.com/products/motion-sensors/imus/bmi088/', f: 'Bosch' },
  hall: { n: 'TI DRV5013', r: 'Wheel position sensor', q: '3', s: 'Hall latch, 2.5 to 38 V supply', w: 'Three in the motor tell the controller where the magnets are, also at standstill.', u: 'https://www.ti.com/product/DRV5013', f: 'TI' },
  can: { n: 'TI TCAN332', r: 'Data link (CAN)', q: '4', s: '3.3 V supply, up to 1 Mbit/s', w: 'Carries battery data on a twisted pair that copes with motor noise.', u: 'https://www.ti.com/product/TCAN332', f: 'TI' },
  buck: { n: 'TI LM5164', r: '12 V supply', q: '1', s: '6 to 100 V in, 1 A out', w: 'Makes 12 V for the lights straight from the batteries, whatever their charge.', u: 'https://www.ti.com/product/LM5164', f: 'TI' },
  ldo: { n: 'TI TPS560430', r: '5 V and 3.3 V supplies', q: '2', s: '4 to 36 V in, 0.6 A out', w: 'One feeds the wheel sensors and buzzer, one feeds the processors.', u: 'https://www.ti.com/product/TPS560430', f: 'TI' },
  plug: { n: 'Amass XT90-S', r: 'Battery connector', q: '2', s: 'Anti-spark contact, 40 to 45 A by most sellers’ ratings', w: 'Lets a pack come out for service. The precharge circuit still does the real work.', u: 'https://www.rotorama.com/product/xt90s-antispark-konektor-par', f: 'Rotorama' },
  motor: { n: 'Not chosen yet', r: 'Hub motor', q: '1', s: '58 V, inside a 10 inch tubeless rim', w: 'The drum is also the rim, so an off-the-shelf scooter motor will not drop in. A motor supplier has to size it.' },
};
const INFO = {
  over: ['The whole system', 'Either battery can feed the motor on its own. Power runs in blue, signals are thin.'],
  pack: ['One battery pack', 'Sixteen cells in a row, a fuse, and two switches back to back so the pack can block current both ways. The left and right packs are the same.'],
  drive: ['Motor drive', 'Six switches turn battery power into three phases. Current is measured under each leg.'],
  ctrl: ['Balance and safety', 'Two processors, each with its own tilt sensor, compare notes many times a second.'],
  low: ['Lights and logic power', 'Three converters step the battery voltage down to 12, 5 and 3.3 volts.'],
};
// ---- drawing helpers: every shape is a string of SVG
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const t = (x, y, s, c = 'l', a = 'start') => `<text x="${x}" y="${y}" class="${c}" text-anchor="${a}">${esc(s)}</text>`;
const w = (c, ...p) => `<polyline class="${c}" points="${p.map(q => q.join()).join(' ')}"/>`;
const dot = (x, y, c = 'p') => `<circle class="d${c}" cx="${x}" cy="${y}" r="4"/>`;
const part = (k, body, [x, y, a, b]) => `<g class="part" data-p="${k}" tabindex="0" role="button" aria-label="${esc(EPARTS[k].r + ': ' + EPARTS[k].n)}"><rect class="hit" x="${x}" y="${y}" width="${a}" height="${b}"/>${body}</g>`;
const box = (k, x, y, a, b, lines) => { const body = `<rect class="b" x="${x}" y="${y}" width="${a}" height="${b}"/>` + lines.map((s, i) => t(x + a / 2, y + b / 2 + 5 + (i - (lines.length - 1) / 2) * 19, s, i ? 'l' : 'h', 'middle')).join(''); return k ? part(k, body, [x - 4, y - 4, a + 8, b + 8]) : body; };
const gnd = (x, y) => w('g', [x, y], [x, y + 10]) + w('g', [x - 12, y + 10], [x + 12, y + 10]) + w('g', [x - 7, y + 15], [x + 7, y + 15]) + w('g', [x - 3, y + 20], [x + 3, y + 20]);
const fuseV = (x, y, k = 'fuse') => part(k, `<rect class="b" x="${x - 8}" y="${y}" width="16" height="36"/>` + w('p', [x, y], [x, y + 36]), [x - 14, y - 4, 28, 44]);
const fuseH = (x, y, k) => { const s = `<rect class="b" x="${x}" y="${y - 8}" width="40" height="16"/>` + w('p', [x, y], [x + 40, y]); return k ? part(k, s, [x - 4, y - 14, 48, 28]) : s; };
const resV = (x, y, h = 34) => `<rect class="b" x="${x - 7}" y="${y}" width="14" height="${h}"/>`;
const resH = (x, y, h = 34) => `<rect class="b" x="${x}" y="${y - 7}" width="${h}" height="14"/>`;
const capV = (x, y) => w('s2', [x - 14, y], [x + 14, y]) + w('s2', [x - 14, y + 8], [x + 14, y + 8]);
// N-channel MOSFET: drain on top, source below, gate on the left
const fetV = (x, y) => part('fet', w('p', [x, y], [x, y + 14], [x - 14, y + 14]) + w('p', [x, y + 60], [x, y + 46], [x - 14, y + 46]) + w('s2', [x - 14, y + 8], [x - 14, y + 20]) + w('s2', [x - 14, y + 24], [x - 14, y + 36]) + w('s2', [x - 14, y + 40], [x - 14, y + 52]) + w('s2', [x - 20, y + 10], [x - 20, y + 50])
  + w('s', [x - 14, y + 30], [x, y + 30], [x, y + 46]) + `<path class="a" d="M${x - 13} ${y + 30}l9 -5v10z"/>` + w('s', [x, y + 14], [x + 14, y + 14], [x + 14, y + 46], [x, y + 46]) + `<path class="a" d="M${x + 14} ${y + 24}l6 11h-12z"/>` + w('s2', [x + 8, y + 24], [x + 20, y + 24]), [x - 26, y, 50, 60]);
// the same, lying in a horizontal line; way 1 = source on the right
const fetH = (x, y, way) => part('fet', w('p', [x, y], [x + 14, y], [x + 14, y + 12]) + w('p', [x + 60, y], [x + 46, y], [x + 46, y + 12]) + w('s2', [x + 8, y + 12], [x + 20, y + 12]) + w('s2', [x + 24, y + 12], [x + 36, y + 12]) + w('s2', [x + 40, y + 12], [x + 52, y + 12]) + w('s2', [x + 10, y + 18], [x + 50, y + 18])
  + w('s', [x + 14, y], [x + 14, y - 14], [x + 46, y - 14], [x + 46, y]) + (way > 0 ? `<path class="a" d="M${x + 24} ${y - 14}l11 -6v12z"/>` + w('s2', [x + 24, y - 20], [x + 24, y - 8]) : `<path class="a" d="M${x + 36} ${y - 14}l-11 -6v12z"/>` + w('s2', [x + 36, y - 20], [x + 36, y - 8])), [x, y - 24, 60, 50]);

const DRAW = {
  over() {
    let s = '';
    s += part('cell', `<rect class="b" x="30" y="40" width="210" height="150"/>` + t(135, 66, 'Left battery', 'h', 'middle') + t(135, 88, '16 cells, 58 V', 'l', 'middle') + t(135, 107, '202 Wh', 'l', 'middle'), [26, 36, 218, 158]);
    s += part('cell', `<rect class="b" x="720" y="40" width="210" height="150"/>` + t(825, 66, 'Right battery', 'h', 'middle') + t(825, 88, '16 cells, 58 V', 'l', 'middle') + t(825, 107, '202 Wh', 'l', 'middle'), [716, 36, 218, 158]);
    for (const x of [46, 736]) s += box('bms', x, 128, 92, 46, ['BMS']) + part('fuse', `<rect class="b" x="${x + 104}" y="128" width="74" height="46"/>` + t(x + 141, 156, '40 A', 'l', 'middle'), [x + 100, 124, 82, 54]);
    s += box(null, 370, 36, 220, 80, ['Charge port', '67.2 V, 3 A charger', '5 A fuse']) + w('c', [370, 62], [240, 62]) + w('c', [590, 62], [720, 62]);
    s += w('p', [187, 174], [187, 240], [420, 240], [420, 300]) + w('p', [877, 174], [877, 240], [540, 240], [540, 300]) + part('plug', `<rect class="k" x="290" y="228" width="34" height="24"/>` + t(307, 218, 'XT90-S', 'l', 'middle'), [272, 202, 70, 54]) + part('plug', `<rect class="k" x="640" y="228" width="34" height="24"/>` + t(657, 218, 'XT90-S', 'l', 'middle'), [622, 202, 70, 54]) + t(480, 232, '2 × 4 mm² each', 'l', 'middle');
    s += `<rect class="z" x="150" y="272" width="660" height="146"/>` + t(164, 294, 'Controller, on the heat sink', 'l');
    s += box('mcu', 170, 310, 180, 88, ['Balance computer', 'two processors,', 'two tilt sensors']) + box('drv', 390, 300, 180, 98, ['Motor drive', 'three phases,', 'current sensing']) + box('buck', 610, 310, 180, 88, ['12 V converter', 'then 5 V and 3.3 V']);
    s += w('s', [350, 354], [390, 354]) + w('c', [570, 354], [610, 354]);
    s += w('s', [92, 174], [92, 354], [170, 354]) + t(102, 220, 'CAN,', 'l') + t(102, 238, 'from each', 'l') + t(102, 256, 'pack', 'l');
    s += w('p', [480, 398], [480, 460]) + t(492, 444, '3 × 2.5 mm²', 'l') + part('motor', `<circle class="b" cx="480" cy="510" r="50"/>` + t(480, 507, 'Hub motor', 'h', 'middle') + t(480, 526, '3 phases', 'l', 'middle'), [426, 456, 108, 108]);
    s += w('s', [432, 520], [330, 520], [330, 398]) + t(340, 480, 'position', 'l') + t(340, 498, 'and heat', 'l') + w('s', [220, 398], [220, 470]) + box(null, 120, 470, 190, 74, ['Rider', 'button, light, buzzer']) + w('c', [700, 398], [700, 470]) + box(null, 620, 470, 160, 74, ['Lights', 'two front, one rear']) + t(712, 440, '3 A fuse, 2 × 0.5 mm²', 'l');
    return s;
  },
  pack() {
    const x = 100, y0 = 100; let s = '', c = '';
    [[190, 'Cell 16'], [245, 'Cell 15'], [355, 'Cell 2'], [410, 'Cell 1']].forEach(([y, n]) => { c += w('p', [x, y - 20], [x, y]) + w('p2', [x - 24, y], [x + 24, y]) + w('p3', [x - 12, y + 9], [x + 12, y + 9]) + w('p', [x, y + 9], [x, y + 35]) + t(x - 34, y + 9, n, 'l', 'end'); });
    s += part('cell', c + w('pd', [x, 280], [x, 335]) + t(x - 34, 312, '12 more', 'l', 'end'), [4, 160, 126, 290]);
    s += w('p', [x, 170], [x, y0], [160, y0]) + fuseH(160, y0, 'fuse') + t(180, y0 - 20, 'F1  40 A', 'l', 'middle') + w('p', [200, y0], [350, y0]) + fetH(350, y0, -1) + w('p', [410, y0], [500, y0]) + fetH(500, y0, 1) + w('p', [560, y0], [800, y0]);
    s += t(380, y0 - 32, 'Q1 charge', 'l', 'middle') + t(530, y0 - 32, 'Q2 discharge', 'l', 'middle');
    s += dot(455, y0) + dot(605, y0) + w('c', [455, y0], [455, 40], [500, 40]) + resH(500, 40, 60) + w('c', [560, 40], [605, 40], [605, y0]) + t(618, 38, 'Precharge fills the controller’s', 'l') + t(618, 56, 'capacitors gently at switch-on', 'l');
    [[170, 190], [225, 225], [390, 340], [445, 375]].forEach(([a, b]) => { s += dot(x, a) + w('s', [x, a], [150, a], [150, b], [186, b]) + resH(186, b, 28) + w('s', [214, b], [290, b]); });
    s += t(200, 278, '17 sense', 'l', 'middle') + t(200, 296, 'wires', 'l', 'middle');
    s += box('bms', 290, 170, 200, 230, ['BQ76952', 'cell voltages,', 'balancing,', 'current, heat']) + w('s', [380, 170], [380, y0 + 18]) + w('s', [460, 170], [460, 146], [530, 146], [530, y0 + 18]) + t(372, 160, 'CHG', 'l', 'end') + t(470, 163, 'DSG', 'l');
    s += w('p', [x, 445], [x, 500], [300, 500]) + resH(300, 500, 60) + t(330, 532, 'Current shunt', 'l', 'middle') + w('p', [360, 500], [800, 500]) + w('s', [312, 493], [312, 400]) + w('s', [348, 493], [348, 400]);
    s += w('s', [490, 230], [560, 230]) + box('safe', 560, 190, 150, 80, ['STM32G0B1', 'pack processor']) + t(525, 222, 'I²C', 'l', 'middle') + w('s', [710, 230], [760, 230]) + box('can', 760, 190, 130, 80, ['TCAN332', 'CAN']) + w('s', [890, 218], [935, 218]) + w('s', [890, 242], [935, 242]) + t(935, 292, 'to controller', 'l', 'end');
    s += w('s', [490, 350], [560, 350]) + `<rect class="b" x="560" y="336" width="60" height="28"/>` + t(590, 355, 'NTC', 'l', 'middle') + t(632, 355, 'heat sensors between the cells', 'l');
    s += part('plug', `<rect class="k" x="800" y="80" width="60" height="40"/>` + t(830, 105, 'P+', 'h', 'middle') + t(870, 105, 'XT90-S', 'l'), [796, 74, 140, 52]) + part('plug', `<rect class="k" x="800" y="480" width="60" height="40"/>` + t(830, 505, 'P−', 'h', 'middle'), [796, 474, 68, 52]);
    return s + t(400, 556, '58 V nominal, 67.2 V full, 40 V empty', 'l');
  },
  drive() {
    let s = w('p', [40, 60], [800, 60]) + t(40, 44, 'Battery + (40 to 67 V)', 'l') + w('g2', [40, 440], [800, 440]) + t(40, 464, 'Battery −', 'l');
    s += dot(110, 60) + w('s', [110, 60], [110, 240]) + capV(110, 240) + w('s', [110, 248], [110, 440]) + dot(110, 440, 'g') + t(130, 236, 'Capacitors,', 'l') + t(130, 254, '100 V', 'l');
    s += part('drv', `<rect class="b" x="240" y="130" width="160" height="240"/>` + t(320, 222, 'DRV8353', 'h', 'middle') + t(320, 243, 'gate driver,', 'l', 'middle') + t(320, 262, 'current amplifiers', 'l', 'middle'), [236, 126, 168, 248]) + dot(320, 60) + w('s', [320, 60], [320, 130]);
    [500, 620, 740].forEach((x, i) => {
      s += dot(x, 60) + w('p', [x, 60], [x, 110]) + fetV(x, 110) + w('p', [x, 170], [x, 250]) + fetV(x, 250) + w('p', [x, 310], [x, 350]) + resV(x, 350) + w('p', [x, 384], [x, 440]) + dot(x, 440, 'g') + dot(x, 190 + i * 20);
      s += t(x + 30, 146, 'Q' + (i * 2 + 1)) + t(x + 30, 286, 'Q' + (i * 2 + 2)) + t(x + 12, 372, 'R' + (i + 1), 'l');
      s += w('p', [x, 190 + i * 20], [830, 190 + i * 20]);
    });
    s += w('s', [400, 150], [480, 150]) + w('s', [400, 290], [480, 290]) + w('s', [580, 150], [600, 150]) + w('s', [580, 290], [600, 290]) + w('s', [700, 150], [720, 150]) + w('s', [700, 290], [720, 290]) + t(334, 96, 'Six gate lines,', 'l') + t(334, 115, 'one pair drawn', 'l') + w('s', [400, 345], [493, 345], [493, 356]) + t(405, 338, 'current', 'l');
    s += part('motor', `<circle class="b" cx="880" cy="210" r="50"/>` + t(880, 208, 'Motor', 'h', 'middle') + t(880, 227, 'U V W', 'l', 'middle'), [826, 156, 108, 108]) + w('s', [880, 260], [880, 320]) + part('hall', `<rect class="b" x="810" y="320" width="130" height="58"/>` + t(875, 345, '3 × DRV5013', 'h', 'middle') + t(875, 364, 'position', 'l', 'middle'), [806, 316, 138, 66]);
    s += w('s', [875, 378], [875, 510], [360, 510]) + box('mcu', 190, 480, 170, 60, ['STM32G474', 'motor control']) + w('s', [275, 480], [275, 370]) + t(265, 402, '6 PWM, SPI,', 'l', 'end') + t(265, 421, 'fault', 'l', 'end') + w('s', [340, 480], [340, 370]) + t(350, 412, '3 currents', 'l') + t(640, 502, 'Hall signals, shielded cable', 'l', 'middle');
    return s;
  },
  ctrl() {
    let s = box('mcu', 360, 60, 240, 170, ['STM32G474', 'balance computer', 'and motor control']) + box('safe', 360, 330, 240, 130, ['STM32G0B1', 'safety processor']);
    s += box('imu', 90, 80, 170, 66, ['BMI088', 'tilt sensor A']) + box('imu', 90, 362, 170, 66, ['BMI088', 'tilt sensor B']) + w('s', [260, 113], [360, 113]) + t(310, 104, 'SPI', 'l', 'middle') + w('s', [260, 395], [360, 395]) + t(310, 386, 'SPI', 'l', 'middle');
    s += w('s', [440, 230], [440, 330]) + w('s', [520, 230], [520, 330]) + t(430, 276, 'compare tilt', 'l', 'end') + t(430, 294, 'and speed', 'l', 'end') + t(530, 285, 'heartbeat', 'l');
    s += box(null, 700, 40, 200, 54, ['Motor drive']) + w('s', [600, 67], [700, 67]) + t(650, 58, 'PWM', 'l', 'middle') + box('hall', 700, 112, 200, 54, ['3 × DRV5013', 'wheel position']) + w('s', [600, 139], [700, 139]);
    s += box('can', 700, 194, 200, 54, ['2 × TCAN332', 'CAN to both packs']) + w('s', [600, 213], [700, 213]) + w('s', [600, 350], [660, 350], [660, 234], [700, 234]);
    s += box(null, 700, 330, 200, 54, ['Drive enable']) + w('s', [600, 370], [700, 370]) + t(700, 404, 'blocks a start after a fault,', 'l') + t(700, 422, 'does not cut power mid-ride', 'l');
    s += box(null, 90, 200, 170, 66, ['Power button', 'and status light']) + w('s', [260, 213], [360, 213]) + box(null, 700, 450, 200, 54, ['Buzzer']) + w('s', [600, 440], [650, 440], [650, 477], [700, 477]) + t(480, 520, 'Either processor can warn the rider and ask for a slower speed.', 'l', 'middle');
    return s;
  },
  low() {
    let s = w('p', [40, 120], [170, 120]) + t(40, 100, 'Battery +', 'l') + t(40, 146, '40 to 67 V', 'l');
    s += dot(140, 120) + w('s', [140, 120], [140, 180]) + capV(140, 180) + w('s', [140, 188], [140, 230]) + gnd(140, 230) + box('buck', 170, 80, 170, 80, ['LM5164', '12 V, 1 A']) + w('s', [255, 160], [255, 230]) + gnd(255, 230);
    const coil = (x, y) => `<path class="s2" d="M${x} ${y}${'a8 8 0 0 1 16 0'.repeat(4)}"/>`;
    s += w('c', [340, 120], [356, 120]) + coil(356, 120) + w('c', [420, 120], [640, 120]) + dot(450, 120, 'c') + w('s', [450, 120], [450, 180]) + capV(450, 180) + w('s', [450, 188], [450, 230]) + gnd(450, 230) + t(470, 108, '12 V', 'h');
    s += `<rect class="b" x="640" y="112" width="40" height="16"/>` + w('c', [640, 120], [680, 120]) + t(660, 100, 'F3  3 A', 'l', 'middle') + w('c', [680, 120], [760, 120]);
    [['Front lamps', 80, 97], ['Tail light', 150, 167]].forEach(([n, y, m]) => { s += w('c', [730, 120], [730, m + 8], [760, m + 8]) + box(null, 760, y, 160, 50, [n]); });
    s += dot(540, 120, 'c') + w('c', [540, 120], [540, 420]);
    s += dot(540, 310, 'c') + w('c', [540, 310], [470, 310]) + dot(540, 420, 'c') + w('c', [540, 420], [470, 420]);
    s += box('ldo', 300, 275, 170, 70, ['TPS560430', '5 V, 0.6 A']) + box('ldo', 300, 385, 170, 70, ['TPS560430', '3.3 V, 0.6 A']);
    s += w('c', [300, 310], [240, 310]) + box(null, 60, 280, 180, 60, ['Wheel sensors,', 'buzzer']) + w('c', [300, 420], [240, 420]) + box(null, 60, 385, 180, 70, ['Processors,', 'tilt sensors, CAN']);
    return s + t(580, 330, 'Everything here keeps running from', 'l') + t(580, 349, 'one battery if the other is lost.', 'l');
  },
};
const STYLE = `text{font-family:"Space Grotesk",Arial,sans-serif;fill:#10151c}.h{font-weight:600;font-size:17px}.l{font-size:15px;fill:#414c58}polyline,path,rect,circle{fill:none}.p{stroke:#1b5cf5;stroke-width:3}.pd{stroke:#1b5cf5;stroke-width:3;stroke-dasharray:3 7}.p2{stroke:#1b5cf5;stroke-width:3}.p3{stroke:#1b5cf5;stroke-width:6}.c{stroke:#d2431f;stroke-width:2}.s{stroke:#10151c;stroke-width:1.3}.s2{stroke:#10151c;stroke-width:2.2}.g{stroke:#10151c;stroke-width:1.6}.g2{stroke:#10151c;stroke-width:3}.b{fill:#fff;stroke:#10151c;stroke-width:1.5}.k{fill:#10151c22;stroke:#10151c;stroke-width:1.5}.z{fill:#1b5cf50d;stroke:#1b5cf5;stroke-dasharray:6 5}.a{fill:#10151c}.dp{fill:#1b5cf5}.dc{fill:#d2431f}.dg{fill:#10151c}.hit{fill:#fff;fill-opacity:0}`;
const svg = k => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 570" role="group" aria-label="${esc(INFO[k][0])}: schematic"><style>${STYLE}</style>${DRAW[k]()}</svg>`;

export function electronics() {
  let now = 'over';
  const show = p => { const e = EPARTS[p]; $('ePart').innerHTML = `<p class="mono">${e.r}</p><h3>${e.n}</h3><p>${e.w}</p><dl class="kv"><div><dt>Rating</dt><dd>${e.s}</dd></div><div><dt>Number</dt><dd>${e.q}</dd></div></dl>` + (e.u ? `<p><a href="${e.u}" target="_blank" rel="noopener">Open at ${e.f}</a></p>` : ''); document.querySelectorAll('#eDraw .part').forEach(g => g.classList.toggle('on', g.dataset.p === p)); };
  const open = k => { now = k; $('eDraw').innerHTML = svg(k); $('eText').textContent = INFO[k][1]; [...$('ePick').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); show({ over: 'cell', pack: 'bms', drive: 'fet', ctrl: 'imu', low: 'buck' }[k]); };
  $('ePick').innerHTML = Object.entries(INFO).map(([k, v]) => `<button data-k="${k}">${v[0]}</button>`).join('');
  $('ePick').onclick = e => { const b = e.target.closest('button'); if (b) open(b.dataset.k); };
  const hit = e => { const g = e.target.closest('.part'); if (g) { show(g.dataset.p); return true; } };
  $('eDraw').onclick = hit; $('eDraw').onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && hit(e)) e.preventDefault(); };
  $('eSave').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([svg(now)], { type: 'image/svg+xml' })); a.download = `unicycle-schematic-${now}.svg`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  $('eList').innerHTML = Object.values(EPARTS).map(e => `<tr><td>${e.r}</td><td>${e.u ? `<a href="${e.u}" target="_blank" rel="noopener">${e.n}</a>` : e.n}</td><td>${e.s}</td><td>${e.q}</td></tr>`).join('');
  const CELLS = { m35: [3.5, 10], s25: [2.5, 20] }, n = v => v.toLocaleString('en-US');
  const cell = k => { const [ah, a] = CELLS[k], wh = 16 * 2 * 3.6 * ah, W = 16 * 3.6 * a * 2; $('cWh').textContent = n(Math.round(wh)) + ' Wh'; $('cW').textContent = (W / 1000).toFixed(2) + ' kW'; $('cA').textContent = a + ' A'; $('barWh').style.width = wh / 420 * 100 + '%'; $('barW').style.width = W / 2400 * 100 + '%'; [...$('cPick').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); };
  $('cPick').onclick = e => { const b = e.target.closest('button'); if (b) cell(b.dataset.k); };
  open('over'); cell('m35');
}
