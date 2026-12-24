export type ArtworkField = "name" | "hosts" | "date" | "time" | "schedule" | "venue" | "contact" | "school" | "age" | "year" | "note";
// Names have an explicit position inside every native design.
export const captionNameDesigns = new Set<string>();
export type TextSlot = {
  field: ArtworkField;
  box: [left: number, top: number, width: number, height: number];
  size: number;
  font?: "arabic" | "script" | "serif" | "sans" | "typewriter";
  color?: string;
  background?: string;
  part?: number;
  align?: "start" | "center";
  format?: "weekday" | "short" | "month" | "day";
  uppercase?: boolean;
  weight?: number;
  erase?: [left: number, top: number, width: number, height: number] | false;
  eraseOnly?: boolean;
};

const slot = (field: ArtworkField, box: TextSlot["box"], size: number, options: Partial<TextSlot> = {}): TextSlot => ({ field, box, size, ...options });
const name = (box: TextSlot["box"], size = 7, options: Partial<TextSlot> = {}) => slot("name", box, size, options);
const date = (box: TextSlot["box"], size = 3.4, options: Partial<TextSlot> = {}) => slot("date", box, size, options);
const time = (box: TextSlot["box"], size = 3.2, options: Partial<TextSlot> = {}) => slot("time", box, size, options);
const venue = (box: TextSlot["box"], size = 3, options: Partial<TextSlot> = {}) => slot("venue", box, size, options);
const schedule = (box: TextSlot["box"], size = 3.4, options: Partial<TextSlot> = {}) => slot("schedule", box, size, options);

// Coordinates refer to the original artwork, so text remains aligned at any size.
// Each slot replaces only its printed field, leaving the illustration intact.
export const invitationTextLayouts: Record<string, TextSlot[]> = {
  "arabesque-burgundy": [
    name([20, 50.5, 60, 8.5], 9, { font: "arabic", color: "#795019" }),
    time([22,69,14,3],2.8,{erase:[21,68,16,5]}),venue([39,69,24,10],2.8,{erase:[38,68,26,12]}),date([63,69,18,6],2.8,{erase:[62,68,20,8]}),
  ],
  "arabic-satin": [name([27, 37, 50, 27], 14, { font: "arabic", color: "#573a26" }), date([38, 68, 23, 7], 2.8), time([63, 68, 16, 7], 2.8), venue([22, 68, 16, 7], 2.8)],
  "blush-embossed": [name([25,63,23,6],5.5,{part:0,font:"arabic",color:"#91694c",erase:false}),name([52,63,23,6],5.5,{part:1,font:"arabic",color:"#91694c",erase:false})],
  "garden-couple": [name([24, 50, 25, 7], 5.8, { part: 0,erase:[23,49,27,11] }), name([53, 50, 25, 7], 5.8, { part: 1,erase:[52,49,27,11] }), date([29, 61, 42, 5]), time([29, 67, 42, 5]), venue([29, 73, 42, 7])],
  "classic-ivory": [name([24, 50, 25, 7], 5.8, { part: 0,erase:[23,49,27,11] }), name([53, 50, 25, 7], 5.8, { part: 1,erase:[52,49,27,11] }), date([29, 61, 42, 5]), time([29, 67, 42, 5]), venue([29, 73, 42, 7])],
  "photo-frame": [name([28,23,45,28],9,{font:"serif",erase:[27,26.5,47,23.5]}),date([14,61.5,20,4],2.8,{format:"weekday",erase:[13,61,22,5]}),date([38,61,27,5],2.8,{erase:[37,60,29,6]}),time([68,61.5,18,4],2.8,{erase:[67,61,20,5]}),venue([25,69,50,7],3,{erase:[24,69,52,8]})],
  "illustrated-photo": [name([9, 75, 82, 13], 10, { font: "script" }), date([27, 21, 47, 7], 6)],
  "teal-love": [name([23,18,65,16],9,{font:"script",color:"#286c61",erase:[23,17,65,21]}),date([72,57,21,3],2.6),venue([72,60,21,8],2.6,{erase:[72,60,21,3.5]})],
  "garden-hands": [name([12,21,34,5],6.5,{part:0,weight:700}),name([62,36,23,6],6.5,{part:1,weight:700}),date([39,45,28,4],4.5,{format:"month",erase:[39,45,28,13]}),date([44,51,16,4],5,{format:"day",weight:700,erase:false}),slot("year",[43,55.5,18,3],3.5,{erase:false}),date([14,50,24,4],3,{format:"weekday"}),time([68,50,23,4]),venue([59,90,35,5])],
  "ring-promise": [name([11,21,35,5],6.5,{part:0,weight:700,uppercase:true}),name([57,36,27,5],6.5,{part:1,weight:700,uppercase:true}),date([39,45,28,4],4.5,{format:"month",uppercase:true,erase:[39,45,28,13]}),date([44,49.5,16,5],7,{format:"day",erase:false}),slot("year",[44,55.5,16,3],3.5,{erase:false}),date([14,50,24,4],3,{format:"weekday"}),time([67,50,23,4]),venue([22,85,55,4])],
  "intimate-vows": [name([10,13,80,14],10,{font:"script",color:"#fff8ee",erase:[9,12,82,17]}), date([25,52,50,7],6,{format:"month",font:"sans",color:"#fff8ee",uppercase:true}), date([9,63,33,4],3,{format:"weekday",font:"sans",color:"#fff8ee"}), date([44,63,10,4],4,{format:"day",font:"sans",color:"#fff8ee"}), slot("year",[43,68,12,4],3,{color:"#fff8ee",font:"sans"}), time([58,63,32,4],3,{font:"sans",color:"#fff8ee"}), venue([24,85,52,9],3,{color:"#fff8ee",erase:[22,84,56,14]})],
  "childhood-love": [name([11,45,30,4], 5, { part: 0, font: "sans",erase:[10,44,32,5.5] }), name([64,45,30,4], 5, { part: 1, font: "sans",erase:[63,44,32,5.5] }), date([28, 32, 44, 4], 3.2)],
  "birthday-disco": [name([19,80,63,5],4,{font:"script",erase:[19,80,63,4]}), slot("age", [29, 47, 34, 23], 20, { color: "#df7497" }), schedule([19, 73, 64, 3.5], 3.5), venue([25, 77, 52, 2.8], 2.6)],
  // This collage has no printed event details: keep the cake, candles and lettering intact.
  "blue-cake": [name([26,13,59,6],5,{font:"script",erase:false}), slot("age", [2, 47, 39, 29], 20)],
  "cool-kid": [name([28, 11, 45, 6], 5, { font: "sans",uppercase:true }), date([22, 29, 58, 6]), time([26, 35, 50, 5]), venue([32,87,37,6],3,{color:"#fff",erase:[26,86,48,9]})],
  "disco-eighteen": [name([11,91,54,5],4,{font:"script",erase:[10,89,56,8]}), slot("age", [63, 42, 35, 23], 20), schedule([20,80,49,3.5],3.4,{erase:[24,79,49,4.5]}), venue([5,85,56,6],2.8,{erase:[5,84,57,7]})],
  "pink-night": [name([26,13,47,10],8,{font:"script",color:"#c96e96",erase:[23,13,50,11.5]}), date([58, 38, 36, 6], 3.5, { color: "#eee" }), time([54,43,39,5],3.5,{color:"#eee",erase:[51,43,42,5.5]}), venue([64,58,27,10],2.8,{color:"#34251f",erase:[62,58,31,11]})],
  "pink-sparkle": [name([19, 75, 61, 6], 6, { font: "script" }), time([32, 81.5, 34, 4], 5, {color:"#ee9bbb",font:"sans"}), venue([17, 87, 67, 3], 3, {font:"sans"}), slot("note",[22,90.5,56,2.5],2.8,{color:"#9e9a8d",font:"sans",erase:[17,88.5,67,5.5]})],
  "silver-fourteen": [name([22,92,43,5],4,{font:"script",erase:[22,92,43,5]}), slot("age", [68, 32, 30, 26], 19), date([24,83.5,35,3],3.4), venue([24,87.3,35,2.6],2.8), time([24,89.5,35,2.6],2.8)],
  "tiffs-party": [name([8,13.5,48,7.5], 8, { font: "serif" }), slot("age", [20, 37, 28, 8], 7), date([8,60.5,34,3],2.6), time([8,63.3,30,2.5],2.8), venue([8,77,35,6.5],2.6), slot("note",[8,69,30,4.5],2.6)],
  "family-roots": [name([15,71,70,7],4,{font:"serif",erase:[12,70,76,10]}), schedule([15,83,70,3],2.8), venue([15,86,70,3],2.6), slot("hosts",[15,89,70,3],2.6), slot("contact",[15,92,70,3],2.6)],
  "gathering-brunch": [name([23,23,55,5],4,{font:"serif",erase:[23,23,55,5]}), date([7, 43, 45, 5]), time([50, 43, 44, 5]), slot("contact",[47,91,42,4],2.6,{erase:[45,90,47,7]})],
  "green-tradition": [name([20,49,60,7],4,{font:"serif",erase:[19,49,62,8]}), date([16, 62, 47, 8], 4, { background: "#627435", color: "#fff" }), time([62, 62, 25, 8], 4, { background: "#627435", color: "#fff" }), venue([13,72,76,5],3,{erase:[12,71.5,78,4.5]})],
  "nouveau-florals": [name([30, 29, 40, 5], 4.5, { font: "serif", color: "#805638", uppercase: true }), schedule([28,57.5,44,4],2.8), venue([27,61.5,47,7],2.8),slot("contact",[30,70,40,7],2.8)],
  "blue-florals": [name([19,48,62,4.5],6,{font:"script",color:"#61798c"}),venue([24,59,52,5.5],5,{font:"script"}),slot("venue",[25,65.5,50,7],3,{eraseOnly:true}),date([31,81,38,3.5],4.5,{format:"weekday",font:"script"}),date([25,85,50,5],5,{font:"script",erase:[24,84,52,6]}),time([32,89.8,36,4.5],4.5,{erase:[31,89,38,6]})],
  "classic-mortarboard": [name([15,41,70,9],6),slot("year",[35,52,30,8],7),date([22,62,56,5]),time([30,67,40,4]),venue([18,71,64,6],3,{erase:[17,70,66,9]}),slot("hosts",[17,83,66,5],3,{erase:[16,81,68,9]}),slot("contact",[22,89,56,3],2.8)],
  "disco-graduate": [name([30,5,51,16],5,{font:"script",erase:[29,5,53,16]}),date([23,72,53,4.5],4.4,{font:"sans"}),time([29,78.5,43,4.5],5,{font:"sans",color:"#df5589"}),venue([25,85,52,5],3,{font:"sans"})],
  "midnight-silver": [name([11,62,80,7],5,{color:"#fff"}),slot("year",[12,39,15,6],5,{color:"#fff",part:0,erase:[10,38,19,8]}),slot("year",[74,39,15,6],5,{color:"#fff",part:1,erase:[72,38,19,8]}),date([18,70,64,3],3,{color:"#fff"}),time([20,73,60,3],3,{color:"#fff"}),venue([14,76,72,5],2.8,{color:"#fff"}),slot("contact",[20,83,60,5],2.8,{color:"#fff"})],
  "red-tassel": [name([32, 68, 63, 9], 5.5, { font: "script" }), date([35, 79, 60, 7]), time([35, 86, 60, 4]), venue([35, 91, 60, 6])],
  "velvet-bow": [name([40,61.5,49,4],4.8,{uppercase:true}),slot("year",[20,42,10,4],3.8,{color:"#b99449"}),date([60,69.5,29,3],3.3),time([24,72,65,3],3.2),venue([58,75,31,3],3),name([65,81,21,5],3.6,{font:"script"}),slot("hosts",[33,89,60,4],3,{erase:[32,88,62,5]})],
  "bold-coffee": [name([9,5,78,7],4,{font:"sans",color:"#ef2529",align:"start"}),date([9,70,29,10],4.5,{font:"sans",align:"start",erase:[8,69,31,12]}),time([9,81,60,5],4.5,{font:"sans",align:"start"}),venue([9,88.5,75,3.5],2.8,{font:"sans",align:"start",erase:[8,87,78,5]}),slot("contact",[9,92,75,3],2.8,{font:"sans",align:"start",erase:[8,91,78,4]})],
  "burgundy-bow": [name([25,9,50,6],3.5,{font:"sans",erase:[38,9,25,4]}), schedule([22,35,56,8],3.4), venue([15,43,70,5],2.8)],
  "popup-party": [name([60,6,37,15],5.5,{font:"script",erase:[59,5,40,17]}), date([6,5,40,4],2.8,{erase:[6,5,29,3.5]}), time([6,9,40,4],2.8,{erase:[6,8,29,4]}), venue([36,63,37,5.5],3,{erase:[35,62,40,11]})],
  "red-ribbon": [name([18, 87, 65, 6], 5, { font: "sans", color: "#b32b31" }), schedule([38,28,27,6],3), venue([17,94,68,3],2.5)],
  // Event details belong in the following sections; the illustrated cover has no spare text area.
  "kindergarten-welcome": [name([15,8,70,12],6,{font:"sans",color:"#d83158",erase:[8,7.5,84,12.5]})],
  "school-registration": [name([16,2,68,5],4,{font:"sans",color:"#2b83ba",erase:false}), slot("year",[27,13,46,5],6,{color:"#4597b3",erase:[22,13,56,5]})],
  "eid-school-welcome": [name([20,91,60,7],3.5,{font:"sans",color:"#523b7a",erase:false})],
  "weekly-star-blue": [name([24, 65, 40, 8], 4.5, { font: "sans", color: "#25558d", background: "#dcefff" }), slot("hosts", [24, 79, 37, 9], 4, { font: "sans", color: "#426928", background: "#eef5db" })],
  "weekly-star-pink": [name([39, 57, 33, 7], 4.5, { font: "sans", color: "#8e335f", background: "#fce4ee" }), slot("hosts", [41, 84, 27, 7], 4, { font: "sans", color: "#684572", background: "#e8d4ef" })],
  "quran-certificate-blue": [name([28, 48, 44, 7], 4.5, { font: "arabic", color: "#25558d" }), slot("hosts", [52, 87, 23, 7], 3, { font: "sans", color: "#25558d",erase:[57,87,12,7] }), date([24, 87, 16, 7], 2.5, { format: "short", color: "#25558d",erase:[27,87,10,7] })],
  "quran-certificate-pink": [name([23, 48, 49, 8], 4.5, { font: "arabic", color: "#a34870" }), slot("hosts", [55, 81, 23, 7], 3, { font: "sans", color: "#a34870",erase:[61,81,11,7] }), date([16, 81, 16, 7], 2.5, { format: "short", color: "#a34870",erase:[19,81,10,7] })],
};
