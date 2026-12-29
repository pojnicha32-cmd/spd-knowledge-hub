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

/* เช็กลิสต์ (บันทึกในเบราว์เซอร์) */
const KEY = 'kyp-checklist';
let done = [];
try { done = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) {}
function drawChecks() {
  $('checklist').innerHTML = D.checklist.map(c => `<li><label><input type="checkbox" value="${esc(c.id)}" ${done.includes(c.id)?'checked':''}> ${esc(c.text)}</label></li>`).join('');
  progress();
}
function progress() {
  const n = D.checklist.filter(c => done.includes(c.id)).length;
  $('bar').max = D.checklist.length || 1;
  $('bar').value = n;
  $('barText').textContent = `ทำแล้ว ${n} จาก ${D.checklist.length} ข้อ`;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) {} }
$('checklist').onchange = e => {
  done = done.filter(x => x !== e.target.value);
  if (e.target.checked) done.push(e.target.value);
  save(); progress();
};
$('reset').onclick = () => { done = []; save(); drawChecks(); };
drawChecks();

/* กลุ่มงาน และ SOP */
$('groups').innerHTML = D.groups.map(g => `<article><h3>${esc(g.name)}</h3><div>${esc(g.scope)}</div><span class="tag">ติดต่อเรื่อง</span>${esc(g.ask)}</article>`).join('');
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
  const id = a.hash.slice(1);
  // ล้างตัวกรองก่อน เพื่อให้รายการที่ค้นเจอแสดงแน่นอน
  if (id.startsWith('form-')) { $('fCat').value = $('fType').value = ''; drawForms(); }
  if (id.startsWith('faq-')) { faqCat = 'ทั้งหมด'; drawFaq(); }
  const el = $(id); el.open = true; el.scrollIntoView();
};

/* เมนูมือถือ ปุ่มค้นหา และคู่มือผู้ดูแล */
const toggle = open => { $('menu').classList.toggle('open', open); $('burger').setAttribute('aria-expanded', open); };
$('burger').onclick = () => toggle(!$('menu').classList.contains('open'));
$('menu').onclick = () => toggle(false);
$('searchBtn').onclick = () => { $('home').scrollIntoView(); $('search').focus({preventScroll:true}); };
$('adminBtn').onclick = () => $('admin').showModal();
