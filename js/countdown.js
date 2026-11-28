const GLYPHS = '01{}<>/#$%&*+=?;:';
const WINDOW = 86400;
const PAYLOAD = 'C0DE5A17';
const rnd = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
const p2 = n => String(n).padStart(2, '0');

function note(R, hidden) {
  if (R <= 0) return 'انتهى العد التنازلي. المسابقة مفتوحة الآن.';
  if (hidden) return 'الأرقام مخفية، وتبدأ الرموز بالظهور قبل الموعد بأقل من يوم.';
  if (R > 30) return 'تتحول الرموز إلى أرقام حقيقية كلما اقترب الموعد.';
  return 'اقترب الموعد.';
}

export function mountCountdown(el, targetMs, offset = 0) {
  const draw = () => {
    if (targetMs == null) {
      el.innerHTML = '<div class="term">$ decode --target unlock\npayload 0x--------\n[--------------------] 0%\nt-minus --:--:--</div><p class="term-note">لم يحدد المشرفون موعد المسابقة بعد.</p>';
      return;
    }
    const R = Math.max(0, Math.ceil((targetMs - (Date.now() + offset)) / 1000));
    const hidden = R >= WINDOW;
    const p = hidden ? 0 : 1 - R / WINDOW;
    const n = Math.floor(p * 8);
    let pay = '';
    for (let i = 0; i < 8; i++) pay += hidden ? '-' : i < n ? PAYLOAD[i] : rnd();
    const bars = Math.floor(p * 20);
    const bar = '#'.repeat(bars) + '-'.repeat(20 - bars);
    const real = `${p2(Math.floor(R / 3600))}:${p2(Math.floor((R % 3600) / 60))}:${p2(R % 60)}`;
    const t = hidden ? '--:--:--' : p > 0.97 || R <= 0 ? real : '??:??:??';
    el.innerHTML = `<div class="term">$ decode --target unlock\npayload 0x<b>${pay}</b>\n[<b>${bar}</b>] ${Math.floor(p * 100)}%\nt-minus <span class="big">${t}</span></div><p class="term-note">${note(R, hidden)}</p>`;
  };
  draw();
  const id = setInterval(draw, 100);
  return () => clearInterval(id);
}
