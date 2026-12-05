const fs = require('fs');
const p = 'data/admin-translations.ts';
let s = fs.readFileSync(p, 'utf8');
// English: add keys before the closing of first line's object? Insert after 'banner: "Banner"' on line 5
s = s.replace('banner: "Banner",', 'banner: "Banner", live: "Live", ended: "Ended", slotsFree: "slots free", allSlotsUsed: "All 5 slots are used. Delete one to add a new banner.", addBannerSlots: "+ Add banner",');
// Amharic
s = s.replace('banner: "ባነር",', 'banner: "ባነር", live: "ንቁ", ended: "አብቅቷል", slotsFree: "ክፍት ቦታዎች", allSlotsUsed: "ሁሉም 5 ቦታዎች ተይዘዋል። አዲስ ለመጨመር አንዱን ይሰርዙ።", addBannerSlots: "+ ባነር ጨምር",');
fs.writeFileSync(p, s, 'utf8');
console.log('done');
