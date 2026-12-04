// SVG ornaments from kangchainx/github-christmas-kit (MIT, public/ornaments/LICENSE). Stored as 'svg:<file>' in wishes.ornament; old emoji values are mapped by ornamentOf.
const KIT = [
  ['ornament-red', 'Châu đỏ lấp lánh'], ['ornament-blue', 'Châu xanh lấp lánh'], ['ornament-gold', 'Châu vàng'], ['ornament-green', 'Châu xanh lá'],
  ['ornament-purple', 'Châu tím'], ['ornament-ball', 'Quả châu'], ['christmas-star', 'Sao Giáng Sinh'], ['snowflake', 'Bông tuyết xinh'],
  ['jingle-bell', 'Chuông vàng'], ['jingle-bells', 'Đôi chuông'], ['candy-cane', 'Kẹo gậy'], ['lollipop', 'Kẹo mút'],
  ['gingerbread-man', 'Người bánh gừng'], ['christmas-cookie', 'Bánh quy'], ['snowman', 'Người tuyết vui'], ['santa-face', 'Mặt ông già Noel'],
  ['santa-hat', 'Mũ Noel'], ['emoji-santa-hat', 'Mặt cười đội mũ Noel'], ['elf-hat', 'Mũ yêu tinh'], ['reindeer', 'Tuần lộc nhỏ'],
  ['sleigh', 'Xe trượt tuyết'], ['red-stocking', 'Tất đỏ'], ['mittens', 'Đôi găng'], ['gift-box', 'Hộp quà xinh'],
  ['christmas-bow', 'Nơ Giáng Sinh'], ['christmas-cracker', 'Pháo giấy'], ['holiday-heart', 'Trái tim Noel'], ['holly-branch', 'Cành nhựa ruồi'],
  ['mistletoe', 'Tầm gửi'], ['poinsettia', 'Hoa trạng nguyên'], ['wreath', 'Vòng nguyệt quế'], ['christmas-tree', 'Cây thông nhỏ'],
  ['christmas-lights', 'Dây đèn'], ['candle', 'Nến'], ['hot-chocolate', 'Sô-cô-la nóng'], ['snow-globe', 'Quả cầu tuyết'],
  ['snowy-house', 'Nhà phủ tuyết'], ['fireplace', 'Lò sưởi'], ['campfire', 'Lửa trại'], ['yule-log', 'Bánh khúc cây'],
  ['advent-calendar', 'Lịch Mùa Vọng'], ['carolers', 'Nhóm hát mừng'], ['magic-wand', 'Đũa phép'],
].map(([file, name]) => ({ emoji: `svg:${file}`, name }));

export const ORNAMENTS = KIT;

// Wishes saved before the SVG kit stored an emoji; show the closest kit SVG instead (unknown ones get a plain bauble).
const LEGACY = {
  '🔴': 'ornament-red', '🟡': 'ornament-gold', '🔵': 'ornament-blue', '🟢': 'ornament-green', '🟣': 'ornament-purple',
  '⭐': 'christmas-star', '🌟': 'christmas-star', '🎁': 'gift-box', '🔔': 'jingle-bell', '🍬': 'lollipop', '🍭': 'lollipop',
  '❄️': 'snowflake', '🧦': 'red-stocking', '🦌': 'reindeer', '⛄': 'snowman', '☃️': 'snowman', '🐧': 'snowman', '🐼': 'snowman',
  '🍪': 'christmas-cookie', '🎀': 'christmas-bow', '🎅': 'santa-face', '🤶': 'santa-face', '🧤': 'mittens', '🧸': 'gift-box',
  '🦄': 'magic-wand', '✨': 'magic-wand', '💌': 'holiday-heart', '💖': 'holiday-heart', '❤️': 'holiday-heart', '🕯️': 'candle',
  '🍫': 'hot-chocolate', '☕': 'hot-chocolate', '🛷': 'sleigh', '🎄': 'christmas-tree', '🔥': 'campfire',
};
export const ornamentOf = (e) => (e.startsWith('svg:') ? e : `svg:${LEGACY[e] ?? 'ornament-ball'}`);

export const TREE_STYLES = [
  { id: 'forest', name: 'Rừng xanh', light: '#4fa760', dark: '#145030' },
  { id: 'blush', name: 'Hồng phấn', light: '#f6bfd0', dark: '#b8607f' },
  { id: 'aurora', name: 'Cực quang', light: '#6fd3c6', dark: '#17506a' },
  { id: 'frost', name: 'Tuyết trắng', light: '#a8c0b6', dark: '#46605a', frost: 0.7 },
  { id: 'gold', name: 'Vàng hoàng kim', light: '#f6d27a', dark: '#6b4a12', flecks: 0.08 },
  { id: 'silver', name: 'Bạc xanh', light: '#9cc6cf', dark: '#29505b', flecks: 0.06 },
  { id: 'ruby', name: 'Đỏ rượu vang', light: '#e8475f', dark: '#4a0c1a' },
  { id: 'lavender', name: 'Tím oải hương', light: '#e6d6f7', dark: '#5f4f8c' },
  { id: 'midnight', name: 'Xanh nửa đêm', light: '#6a80b8', dark: '#0a1430', frost: 0.18 },
  { id: 'snowman', name: 'Người tuyết 3D', light: '#eef4fb', dark: '#9fb3c8' }, // no topper, see TreeArt
];

// Toppers are stored as these emoji (old trees too); each maps to a painted image public/toppers/topper-<file>.webp.
// Optional 3rd value: x of the mount (the part that sits on the tree tip) in % of the image width, when it is off-centre.
export const TOPPER_ART = {
  '⭐': ['star', 'Ngôi sao vàng'],
  '🎅': ['santa-hat', 'Mũ ông già Noel', 44.8],
  '🎀': ['bow', 'Nơ nhung đỏ'],
  '❤️': ['heart', 'Trái tim thủy tinh'],
  '❄️': ['snowflake', 'Bông tuyết pha lê'],
  '🔔': ['bells', 'Chuông vàng', 48.2],
  '👑': ['crown', 'Vương miện'],
  '👼': ['angel', 'Thiên thần'],
  '🌺': ['poinsettia', 'Hoa trạng nguyên', 48.1],
  '🌙': ['moon', 'Trăng lưỡi liềm'],
  '✨': ['north-star', 'Sao Bắc Đẩu'],
  '🦌': ['reindeer', 'Tuần lộc'],
  '🎁': ['gift-box', 'Hộp quà'],
  '🍬': ['candy-canes', 'Kẹo gậy'],
  '🔮': ['glass-bauble', 'Quả châu thủy tinh'],
  '🐦': ['robin', 'Chim cổ đỏ'],
  '🏮': ['lantern', 'Đèn lồng'],
  '⛄': ['snowman', 'Người tuyết'],
  '🌠': ['shooting-star', 'Sao băng'],
  '🍪': ['gingerbread-man', 'Bánh gừng'],
  '🦉': ['snowy-owl', 'Cú tuyết'],
};
export const TOPPERS = Object.keys(TOPPER_ART);

export const SCENES = [
  { id: 'pines', name: 'Đêm rừng thông' },
  { id: 'room', name: 'Phòng ấm áp' },
  { id: 'aurora', name: 'Bắc cực quang' },
  { id: 'village', name: 'Làng tuyết' },
  { id: 'sunset', name: 'Hoàng hôn hồng' },
  { id: 'market', name: 'Chợ Giáng Sinh' },
  { id: 'workshop', name: 'Xưởng ông già Noel' },
  { id: 'starry', name: 'Dải ngân hà' },
  { id: 'lake', name: 'Hồ băng' },
];

export const PROMPTS = [
  ['✨', 'Cảm ơn bạn vì…', 'Cảm ơn bạn vì '],
  ['🎄', 'Kỷ niệm đẹp nhất', 'Kỷ niệm đẹp nhất của mình với bạn là '],
  ['☀️', 'Điều ước năm mới', 'Điều mình mong nhất cho bạn năm mới là '],
  ['💌', 'Điều chưa từng nói', 'Có một điều mình chưa từng nói với bạn: '],
  ['❄️', 'Điều mình ngưỡng mộ', 'Điều mình ngưỡng mộ nhất ở bạn là '],
  ['🎁', 'Biết ơn vì có bạn', 'Mình biết ơn vì có bạn, bởi '],
];
