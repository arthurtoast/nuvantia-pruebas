/* Demo de reserva Turni para las páginas de ejemplo. No guarda ni envía nada: solo enseña cómo se ve. */
document.querySelectorAll('form.rsv').forEach((f) => {
  const res = f.querySelector('.rsv-res'), ok = f.querySelector('.rsv-ok');
  const val = (n) => { const i = f.querySelector(`[name="${n}"]:checked`); return i ? i.value : ''; };
  const resumen = () => [val('servicio'), val('con') && `con ${val('con')}`, val('dia') && `el ${val('dia')}`, val('hora') && `a las ${val('hora')}`].filter(Boolean).join(' ');
  f.addEventListener('change', () => { res.textContent = resumen() || 'Elige servicio, día y hora'; });
  f.querySelector('.rsv-go').addEventListener('click', () => {
    if (!f.reportValidity()) return;
    ok.querySelector('b').textContent = resumen();
    ok.hidden = false; ok.focus();
  });
});
/* Botones del negocio ficticio (WhatsApp, llamar, mapa): en la página real abren los del negocio. */
document.querySelectorAll('a[data-demo]').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  const n = document.getElementById('demo-nota'); n.hidden = false; n.focus();
}));
