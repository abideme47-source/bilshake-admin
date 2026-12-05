const fs = require('fs');
const p = 'components/admin/admin-workspace.tsx';
let s = fs.readFileSync(p, 'utf8');
const old = "import { SalesDashboard } from \"@/components/admin/sales-dashboard\";";
const neu = old + "\nimport BannerList from \"@/components/admin/banner-list\";";
if (s.indexOf(old) === -1) { console.log('NOT FOUND'); process.exit(1); }
s = s.replace(old, neu);
fs.writeFileSync(p, s, 'utf8');
console.log('done');
