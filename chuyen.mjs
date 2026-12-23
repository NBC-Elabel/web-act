// Địa chỉ cũ https://nbc-elabel.github.io/web-act/: mọi trang tự chuyển khách sang địa chỉ mới.
// Riêng Chính sách bảo mật và Điều khoản giữ nguyên nội dung tại đây, vì ứng dụng đăng bài trên Meta đang khai báo hai địa chỉ này.
// Dùng: node chuyen.mjs [thư mục ra]
import fs from 'node:fs';
import path from 'node:path';

const MOI = 'https://giaiphapvacongngheactvietnam.github.io/', TAI = process.env.TAI || MOI, RA = process.argv[2] || '_site';
const GIU = ['chinh-sach-bao-mat/index.html', 'dieu-khoan/index.html'];
const tai = async d => { const r = await fetch(TAI + d, { signal: AbortSignal.timeout(30e3) }); if (!r.ok) throw new Error(`${r.status} ${d}`); return Buffer.from(await r.arrayBuffer()); };
const hopLe = d => typeof d === 'string' && /^[\w.\-/]+$/.test(d) && !d.split('/').includes('..') && !d.startsWith('/');
const ghi = (d, b) => { const f = path.join(RA, d); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, b); };
const trang = (toi, them = '') => `<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ACT đã chuyển sang địa chỉ mới</title>
<link rel="canonical" href="${toi}"><meta http-equiv="refresh" content="0; url=${toi}">${them}</head>
<body style="font:17px/1.6 system-ui,sans-serif;margin:64px 20px;text-align:center"><p>Trang web ACT đã chuyển sang địa chỉ mới.</p><p><a href="${toi}">${toi}</a></p></body></html>
`;

const ds = JSON.parse(await tai('ban-sao.json')), tep = Object.keys(ds.tep);
if (ds.goc !== MOI || ![...ds.trang, ...tep].every(hopLe)) throw new Error('Danh mục ở địa chỉ mới không đúng, giữ nguyên bản đang chạy');
fs.rmSync(RA, { recursive: true, force: true });
for (const d of ds.trang) if (d.endsWith('index.html') && !GIU.includes(d)) ghi(d, trang(MOI + d.replace(/index\.html$/, '')));
for (const d of [...GIU, 'web.css', ...tep.filter(d => d === 'web.js' || /^(logo-|fonts\/)/.test(d))]) ghi(d, await tai(d));
// trang không có trong danh mục: giữ nguyên phần sau của đường dẫn
ghi('404.html', trang(MOI, `<script>location.replace(${JSON.stringify(MOI)} + location.pathname.replace(/^\\/web-act\\//, '') + location.search + location.hash)</script>`).replace(/<meta http-equiv="refresh"[^>]*>/, ''));
console.log(`Đã tạo ${fs.readdirSync(RA, { recursive: true }).length} mục, chuyển sang ${MOI}`);
