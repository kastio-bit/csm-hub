import { sb } from './api.js';
import { mountCountdown } from './countdown.js';

const app = document.getElementById('app');
const nav = document.getElementById('nav');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const say = (el, text, bad) => { el.textContent = text; el.className = 'msg' + (bad ? ' bad' : ''); };
let stop = null;
let me = null;
const isStaff = p => p && ['admin', 'moderator'].includes(p.role);
const reset = () => { if (stop) { stop(); stop = null; } };

function setNav() {
  if (!me) { nav.innerHTML = ''; return; }
  nav.innerHTML = `<span>${esc(me.display_name)}</span>` +
    (me.role !== 'pending' ? '<button class="btn sm ghost" data-act="home">الرئيسية</button>' : '') +
    (isStaff(me) ? '<button class="btn sm ghost" data-act="admin">الإدارة</button>' : '') +
    '<button class="btn sm ghost" data-act="out">خروج</button>';
}

nav.addEventListener('click', async e => {
  const act = e.target.dataset.act;
  if (act === 'home') viewHome();
  if (act === 'admin') viewAdmin();
  if (act === 'out') { await sb.auth.signOut(); me = null; boot(); }
});

async function boot() {
  reset();
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { me = null; setNav(); return viewAuth('login'); }
  const { data } = await sb.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
  if (!data) { await sb.auth.signOut(); me = null; setNav(); return viewAuth('login'); }
  me = data;
  setNav();
  return me.role === 'pending' ? viewPending() : viewHome();
}

function viewAuth(mode) {
  reset();
  const signup = mode === 'signup';
  app.innerHTML = `<section class="panel narrow"><h1>${signup ? 'طلب انضمام' : 'تسجيل الدخول'}</h1>
<p class="lead">${signup ? 'المنصة مخصصة لطلاب الكلية، ويراجع المشرفون كل طلب قبل التفعيل.' : 'ادخل بالبريد الإلكتروني وكلمة المرور.'}</p>
<form id="f">${signup ? '<label>الاسم<input name="name" required autocomplete="name"></label>' : ''}
<label>البريد الإلكتروني<input name="email" type="email" required autocomplete="email" dir="ltr"></label>
<label>كلمة المرور<input name="password" type="password" minlength="8" required autocomplete="${signup ? 'new-password' : 'current-password'}" dir="ltr"></label>
<button class="btn" type="submit">${signup ? 'إرسال الطلب' : 'دخول'}</button><p id="m" class="msg" role="status"></p></form>
<button class="link" id="sw">${signup ? 'لدي حساب بالفعل' : 'طالب جديد؟ قدّم طلب انضمام'}</button></section>`;
  document.getElementById('sw').onclick = () => viewAuth(signup ? 'login' : 'signup');
  document.getElementById('f').onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target), m = document.getElementById('m');
    say(m, 'جار المعالجة');
    const email = f.get('email').trim(), password = f.get('password');
    const res = signup
      ? await sb.auth.signUp({ email, password, options: { data: { display_name: f.get('name').trim() } } })
      : await sb.auth.signInWithPassword({ email, password });
    if (res.error) return say(m, signup ? 'تعذر إرسال الطلب. تحقق من البيانات أو جرّب بريداً آخر.' : 'البريد أو كلمة المرور غير صحيحة.', true);
    if (!res.data.session) return say(m, 'تحقق من بريدك الإلكتروني لتأكيد الحساب، ثم سجّل الدخول.');
    boot();
  };
}

async function viewPending() {
  reset();
  const [{ data: r }, { data: k }] = await Promise.all([
    sb.from('access_requests').select('status').eq('user_id', me.id).maybeSingle(),
    sb.from('access_keys').select('key,used').eq('user_id', me.id).maybeSingle()
  ]);
  let body;
  if (k && !k.used) {
    body = `<p class="lead">تمت الموافقة على طلبك. هذا مفتاح الدخول الخاص بحسابك، أدخله لتفعيل الحساب.</p>
<div class="keybox" dir="ltr">${esc(k.key)}</div>
<form id="f"><label>مفتاح الدخول<input name="k" required dir="ltr" autocomplete="off"></label>
<button class="btn" type="submit">تفعيل الحساب</button><p id="m" class="msg" role="status"></p></form>`;
  } else if (r && r.status === 'rejected') {
    body = '<p class="lead">لم تتم الموافقة على الطلب. تواصل مع مشرفي المنصة إن كان ذلك بالخطأ.</p>';
  } else {
    body = '<p class="lead">طلبك قيد المراجعة. سيظهر مفتاح الدخول هنا عند الموافقة.</p><button class="btn ghost" id="rf">تحديث الحالة</button>';
  }
  app.innerHTML = `<section class="panel narrow"><h1>حالة الطلب</h1>${body}</section>`;
  const rf = document.getElementById('rf');
  if (rf) rf.onclick = viewPending;
  const f = document.getElementById('f');
  if (f) f.onsubmit = async e => {
    e.preventDefault();
    const m = document.getElementById('m');
    const { data, error } = await sb.rpc('redeem_key', { k: new FormData(f).get('k') });
    if (error || !data) return say(m, 'المفتاح غير صحيح أو مستخدم من قبل.', true);
    boot();
  };
}

async function viewHome() {
  reset();
  app.innerHTML = `<section><h1>مرحباً ${esc(me.display_name)}</h1><p class="lead">تفتح المسابقة عند انتهاء العد التنازلي.</p></section>
<section id="cd"></section>
<section class="panel"><h2>أقسام المنصة</h2><ul class="rows">
<li><div>النقاشات</div><span>قيد الإنشاء</span></li>
<li><div>الفعاليات</div><span>قيد الإنشاء</span></li>
<li><div>المحاضرات والملفات</div><span>قيد الإنشاء</span></li>
<li><div>الإعلانات</div><span>قيد الإنشاء</span></li></ul></section>`;
  const [{ data: t }, { data: s }] = await Promise.all([
    sb.rpc('server_now'),
    sb.from('site_settings').select('value').eq('key', 'competition_opens_at').maybeSingle()
  ]);
  const offset = t ? Date.parse(t) - Date.now() : 0;
  stop = mountCountdown(document.getElementById('cd'), s && s.value ? Date.parse(s.value) : null, offset);
}

async function viewAdmin() {
  reset();
  if (!isStaff(me)) return viewHome();
  const { data: rows } = await sb.from('access_requests')
    .select('id,created_at,profiles(display_name,email)').eq('status', 'pending').order('created_at');
  const list = rows && rows.length
    ? `<ul class="rows">${rows.map(r => `<li><div><strong>${esc(r.profiles && r.profiles.display_name)}</strong><span dir="ltr">${esc(r.profiles && r.profiles.email)}</span></div>
<div class="acts"><button class="btn sm" data-a="approve_request" data-id="${r.id}">قبول</button><button class="btn sm ghost" data-a="reject_request" data-id="${r.id}">رفض</button></div></li>`).join('')}</ul>`
    : '<p class="lead">لا توجد طلبات معلقة.</p>';
  app.innerHTML = `<section class="panel"><h1>طلبات الانضمام</h1>${list}</section>
<section class="panel"><h2>موعد فتح المسابقة</h2><form id="df"><label>التاريخ والوقت<input type="datetime-local" name="d" required></label>
<button class="btn" type="submit">حفظ الموعد</button><p id="m" class="msg" role="status"></p></form></section>`;
  app.querySelectorAll('[data-a]').forEach(b => b.onclick = async () => {
    b.disabled = true;
    await sb.rpc(b.dataset.a, { rid: b.dataset.id });
    viewAdmin();
  });
  document.getElementById('df').onsubmit = async e => {
    e.preventDefault();
    const m = document.getElementById('m');
    const iso = new Date(new FormData(e.target).get('d')).toISOString();
    const { error } = await sb.from('site_settings').upsert({ key: 'competition_opens_at', value: iso });
    say(m, error ? 'تعذر حفظ الموعد.' : 'تم حفظ الموعد.', !!error);
  };
}

boot();
