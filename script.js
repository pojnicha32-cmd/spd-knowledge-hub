const D = window.SITE_DATA;
const $ = id => document.getElementById(id);
// กันอักขระพิเศษจาก data.js ไม่ให้ทำหน้าเว็บเสีย
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const link = (url, label) => /^https?:\/\//.test(url)
  ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`
  : `<span>ยังไม่มีลิงก์ [แก้ไขข้อมูลจริง]</span>`;

['title','welcome','notice','mission'].forEach(k => $(k).textContent = D[k]);
$('meta').innerHTML = [['อัปเดตล่าสุด',D.updated],['ผู้ตรวจสอบ/อนุมัติเนื้อหา',D.approver],['เวอร์ชันคู่มือ',D.version],['ติดต่อส่วนกลาง',D.contact]]
  .map(([a,b]) => `<div>${a}: ${esc(b)}</div>`).join('');

/* กลุ่มงาน และ SOP */
$('groups').innerHTML = D.groups.map(g => `<article><h3>${esc(g.name)}</h3><div>${esc(g.scope)}</div><span class="tag">ติดต่อเรื่อง</span>${esc(g.ask)}<div>${g.pdf ? `<a href="${esc(encodeURI(g.pdf))}" target="_blank" rel="noopener noreferrer">เปิดคู่มือ PDF</a>` : 'ยังไม่มีคู่มือ'}</div></article>`).join('');
$('sopList').innerHTML = D.sops.map((s,i) => `<details id="sop-${i}"><summary>${esc(s.title)}</summary><ol>${s.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol><p class="note">ข้อควรระวัง: ${esc(s.note)}</p>${s.pdf ? link(s.pdf,'เปิดคู่มือ PDF') : ''}</details>`).join('');

/* แบบฟอร์มและตัวกรอง */
const options = (key, all) => `<option value="">${all}</option>` + [...new Set(D.forms.map(f => f[key]))].map(v => `<option>${esc(v)}</option>`).join('');
$('fCat').innerHTML = options('cat','ทุกหมวดงาน');
$('fType').innerHTML = options('type','ทุกประเภทไฟล์');
function drawForms() {
  const c = $('fCat').value, t = $('fType').value;
  $('formList').innerHTML = D.forms.map((f,i) => [f,i]).filter(([f]) => (!c || f.cat===c) && (!t || f.type===t))
    .map(([f,i]) => `<article id="form-${i}"><h3>${esc(f.name)}</h3><div>${esc(f.desc)}</div><span class="tag">${esc(f.type)}</span><span class="tag">${esc(f.cat)}</span><div>อัปเดตล่าสุด: ${esc(f.updated)}</div>${link(f.url,'เปิดใน Google Drive')}</article>`).join('')
    || '<p>ไม่มีแบบฟอร์มตามตัวกรองนี้ ลองเลือก "ทุกหมวดงาน" หรือ "ทุกประเภทไฟล์"</p>';
}
$('fCat').onchange = $('fType').onchange = drawForms;
drawForms();

/* FAQ */
let faqCat = 'ทั้งหมด';
function drawFaq() {
  const cats = ['ทั้งหมด', ...new Set(D.faqs.map(f => f.cat))];
  $('faqTabs').innerHTML = cats.map(c => `<button aria-pressed="${c===faqCat}">${esc(c)}</button>`).join('');
  $('faqList').innerHTML = D.faqs.map((f,i) => faqCat==='ทั้งหมด' || f.cat===faqCat
    ? `<details id="faq-${i}"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>` : '').join('');
}
$('faqTabs').onclick = e => { if (e.target.tagName==='BUTTON') { faqCat = e.target.textContent; drawFaq(); } };
drawFaq();

/* ค้นหารวม: SOP + แบบฟอร์ม + FAQ */
const index = [
  ...D.sops.map((s,i) => ['ขั้นตอนงาน', s.title, [s.title,...s.steps,s.note], 'sop-'+i]),
  ...D.forms.map((f,i) => ['แบบฟอร์ม', f.name, [f.name,f.desc,f.cat,f.type], 'form-'+i]),
  ...D.faqs.map((f,i) => ['FAQ', f.q, [f.q,f.a,f.cat], 'faq-'+i])
];
$('search').oninput = () => {
  const q = $('search').value.trim().toLowerCase();
  const hits = index.filter(x => x[2].join(' ').toLowerCase().includes(q));
  $('results').innerHTML = !q ? '' : hits.map(([type,name,,id]) => `<a href="#${id}"><span class="tag">${type}</span>${esc(name)}</a>`).join('')
    || '<p>ไม่พบผลลัพธ์ ลองใช้คำที่สั้นลง</p>';
};
$('results').onclick = e => {
  const a = e.target.closest('a'); if (!a) return;
  e.preventDefault();
  if (location.hash === a.hash) route(); else location.hash = a.hash;
};

/* สลับหน้าตามลิงก์ท้าย URL เช่น #sop หรือ #faq */
function route() {
  const id = location.hash.slice(1);
  const prefix = id.split('-')[0];
  const names = { home:'home', about:'about', sop:'sop', forms:'forms', form:'forms', faq:'faq' };
  const page = names[prefix] || 'home';
  document.querySelectorAll('main>section').forEach(s => s.classList.toggle('active', s.id === page));
  document.querySelectorAll('#menu a').forEach(a => a.hash === '#' + page
    ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (!id.includes('-')) return;
  // เปิดรายการที่ค้นเจอ โดยล้างตัวกรองก่อน
  if (prefix === 'form') { $('fCat').value = $('fType').value = ''; drawForms(); }
  if (prefix === 'faq') { faqCat = 'ทั้งหมด'; drawFaq(); }
  const el = $(id);
  if (el) { el.open = true; el.scrollIntoView(); }
}
window.addEventListener('hashchange', route);
route();

/* เมนูมือถือ ปุ่มค้นหา และคู่มือผู้ดูแล */
const toggle = open => { $('menu').classList.toggle('open', open); $('burger').setAttribute('aria-expanded', open); };
$('burger').onclick = () => toggle(!$('menu').classList.contains('open'));
$('menu').onclick = () => toggle(false);
$('searchBtn').onclick = () => { location.hash = 'home'; route(); $('search').focus({preventScroll:true}); };
$('adminBtn').onclick = () => $('admin').showModal();
