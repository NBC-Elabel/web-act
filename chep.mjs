// Chép trang web ACT từ máy chủ vào _site để GitHub Pages phục vụ.
// Máy chủ quyết định bài nào hiện, hiện lúc nào; ở đây chỉ chép lại nên bài gỡ trên app cũng tự biến mất.
// Dùng: node chep.mjs [thư mục ra] [thư mục nhớ đệm ảnh]
//   MAY_CHU  địa chỉ máy chủ, có dấu / cuối; nhiều địa chỉ thì cách nhau bằng dấu cách, thử lần lượt
//   GOC      địa chỉ chính thức của bản này, có dấu / cuối; khác địa chỉ máy chủ ghi thì thay trong mọi trang
//            (chỉ dùng khi máy chủ còn ghi địa chỉ github.io; máy chủ ghi tên miền riêng thì theo máy chủ)
//   BAT_BUOC 1 thì chép lại dù không có gì đổi
import fs from 'node:fs';
import path from 'node:path';

let MAY_CHU = '';
const RA = process.argv[2] || '_site', NHO = process.argv[3] || '.nho-anh';
const nghi = ms => new Promise(r => setTimeout(r, ms));
// Máy chủ cho mỗi địa chỉ 1.500 lượt mỗi phút; giữ dưới 1.000 để không bị chặn
let luot = 0;
const xepHang = () => { const cho = luot - Date.now(); luot = Math.max(luot, Date.now()) + 60; return cho > 0 ? nghi(cho) : null; };
async function tai(url, lan = 4) {
  for (let i = 1; ; i++) {
    try {
      await xepHang();
      const r = await fetch(url, { signal: AbortSignal.timeout(30e3), headers: { 'X-Ban-Sao': '1' } });
      if (r.ok) return Buffer.from(await r.arrayBuffer());
      throw new Error(`${r.status} ${url}`);
    } catch (e) { if (i >= lan) throw e; await nghi(/^(429|503)/.test(e.message) ? 20e3 : 2000 * i); }
  }
}
const hopLe = d => typeof d === 'string' && /^[\w.\-/]+$/.test(d) && !d.split('/').includes('..') && !d.startsWith('/');
const ghi = (d, b) => { const f = path.join(RA, d); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, b); };
const baoRa = (k, v) => process.env.GITHUB_OUTPUT && fs.appendFileSync(process.env.GITHUB_OUTPUT, `${k}=${v}\n`);

let goi;
for (const m of (process.env.MAY_CHU || 'https://23.94.128.180/ http://23.94.128.180/').split(' ')) {
  try { goi = await tai(`${m}ban-sao.json`, 2); MAY_CHU = m; break; } catch (e) { console.log(`Không đọc được từ ${m}: ${e.cause?.code || e.message}`); }
}
if (!goi) throw new Error('Máy chủ không trả lời, giữ nguyên bản đang chạy');
const ds = JSON.parse(goi), tep = Object.entries(ds.tep || {}), gocCu = ds.goc, GOC = /^https:\/\/[^/]+\.github\.io\//.test(gocCu || '') && process.env.GOC || gocCu; // máy chủ đã ghi tên miền riêng thì theo máy chủ, khỏi sửa quy trình ở kho gọi
if (GOC !== gocCu) { ds.goc = GOC; ds.ma += '-' + GOC.length; goi = Buffer.from(JSON.stringify(ds)); }
const chu = b => GOC === gocCu ? b : Buffer.from(b.toString('utf8').replaceAll(gocCu, GOC).replaceAll(encodeURIComponent(gocCu), encodeURIComponent(GOC)));
if (!/^https:\/\//.test(ds.goc) || !ds.trang?.includes('index.html') || ![...ds.trang, ...tep.map(([d]) => d)].every(hopLe)) throw new Error('Danh mục từ máy chủ không đúng, giữ nguyên bản đang chạy');

const dangChay = await fetch(`${ds.goc}ban-sao.json?t=${Date.now()}`, { signal: AbortSignal.timeout(20e3) }).then(r => r.ok ? r.json() : null).catch(() => null);
if (dangChay?.ma === ds.ma && process.env.BAT_BUOC !== '1') { console.log(`Không có gì mới (${ds.ma})`); baoRa('co_moi', '0'); process.exit(0); }

fs.rmSync(RA, { recursive: true, force: true });
const nen = new URL(ds.goc).pathname; // trang 404 dùng địa chỉ tính từ gốc, nên phải thêm tên kho khi chưa có tên miền riêng
const viec = [
  ...ds.trang.map(d => async () => {
    let b = chu(await tai(MAY_CHU + d.replace(/(^|\/)index\.html$/, '$1')));
    if (d === '404.html') b = b.toString('utf8').replace(/(href|src|action)="\//g, `$1="${nen}`);
    ghi(d, b);
  }),
  ...tep.map(([d, co]) => async () => { // ảnh, phông chữ: cùng tên cùng cỡ thì lấy lại bản đã tải lần trước
    const n = path.join(NHO, d); let b = fs.existsSync(n) && fs.statSync(n).size === co ? fs.readFileSync(n) : null;
    if (!b) { b = await tai(MAY_CHU + d); if (b.length !== co) throw new Error(`${d} tải thiếu`); fs.mkdirSync(path.dirname(n), { recursive: true }); fs.writeFileSync(n, b); }
    ghi(d, b);
  })
];
const tong = viec.length;
await Promise.all(Array.from({ length: 6 }, async () => { while (viec.length) await viec.shift()(); }));
for (const f of fs.existsSync(NHO) ? fs.readdirSync(NHO, { recursive: true }) : []) { const n = path.join(NHO, f); if (fs.statSync(n).isFile() && !ds.tep[f.split(path.sep).join('/')]) fs.rmSync(n); }

const dau = fs.readFileSync(path.join(RA, 'index.html'), 'utf8');
if (!dau.includes('<main id="noi-dung">') || !dau.includes(ds.goc)) throw new Error('Trang chủ chép về không đúng, giữ nguyên bản đang chạy');
ghi('ban-sao.json', goi);
console.log(`Đã chép ${tong} tệp, ${ds.trang.filter(d => /^bai\/(?!trang-)[^/]+\/index\.html$/.test(d)).length} bài (${ds.ma})`);
baoRa('co_moi', '1');
