{
  const cfg = window.ARACY || {};
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  /* ---------- Origem: quem chega por anúncio leva isso escrito na mensagem do WhatsApp ----------
     Assim a loja conta os pedidos de cada canal na própria conversa, com ou sem cookies. */
  const busca = new URLSearchParams(location.search), fonte = (busca.get('utm_source') || '').toLowerCase();
  let canal = ['gclid', 'gbraid', 'wbraid'].some(k => busca.has(k)) || fonte === 'google' ? 'Google' : /^(meta|facebook|instagram|fb|ig)$/.test(fonte) ? 'Instagram ou no Facebook' : '';
  try { if (canal) sessionStorage.setItem('aracy-canal', canal); else canal = sessionStorage.getItem('aracy-canal') || ''; } catch {}
  const comCanal = t => canal ? t.replace('Vim pelo site', 'Vi o anúncio no ' + canal) : t;
  const link = t => 'https://wa.me/' + cfg.whatsapp + '?text=' + encodeURIComponent(comCanal(t));
  if (canal) $$('a[href*="wa.me/"]').forEach(a => { a.href = a.href.replace('Vim%20pelo%20site', encodeURIComponent('Vi o anúncio no ' + canal)); });

  /* ---------- Medição: só carrega com código configurado e aceite do visitante ---------- */
  const ids = [cfg.googleAds, cfg.analytics].filter(Boolean);
  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  window.gtag = gtag;
  let ativo = false;
  function ligarMedicao() {
    if (ativo || !ids.length) return;
    ativo = true;
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ids[0];
    document.head.append(s);
    gtag('js', new Date());
    ids.forEach(id => gtag('config', id));
  }
  const ler = () => { try { return localStorage.getItem('aracy-cookies'); } catch { return null; } };
  const gravar = v => { try { localStorage.setItem('aracy-cookies', v); } catch {} };
  const aviso = $('#cookies');
  if (ids.length && aviso) {
    const escolha = ler();
    if (escolha === 'sim') ligarMedicao();
    else if (!escolha) aviso.hidden = false;
    $$('button', aviso).forEach(b => b.addEventListener('click', () => {
      gravar(b.value);
      aviso.hidden = true;
      if (b.value === 'sim') ligarMedicao();
    }));
  }
  /* Conversão: clique que abre o WhatsApp. Nenhum dado digitado vai para o Google. */
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href*="wa.me/"]');
    if (!a || e.defaultPrevented || !ativo) return;
    gtag('event', 'whatsapp_clique', { origem: a.dataset.origem || 'link' });
    if (cfg.conversaoWhatsApp) gtag('event', 'conversion', { send_to: cfg.conversaoWhatsApp });
  });

  /* ---------- Menu no celular ---------- */
  const menu = $('#menu'), botao = $('#abrir-menu');
  if (botao) {
    const abrir = v => { menu.classList.toggle('aberto', v); botao.setAttribute('aria-expanded', v); };
    botao.addEventListener('click', () => abrir(!menu.classList.contains('aberto')));
    menu.addEventListener('click', e => { if (e.target.closest('a')) abrir(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape') abrir(false); });
  }

  /* ---------- Tipo de carroceria a partir do que a pessoa digita ---------- */
  const limpo = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const MODELOS = {
    caminhonete: 'hilux|s-?10|ranger|toro|strada|saveiro|montana|amarok|frontier|l200|triton|dakota|rampage|oroch|courier|hoggar|silverado|f-?250|f-?1000|d-?20|c10|maverick|titano|poer|caminhonete|picape|pickup',
    suv: 'compass|renegade|commander|tracker|creta|hr-?v|wr-?v|cr-?v|zr-?v|kicks|t-?cross|nivus|taos|tiguan|duster|captur|ecosport|tucson|santa ?fe|ix35|sportage|sorento|rav-?4|sw4|pajero|outlander|asx|blazer|trailblazer|captiva|equinox|pulse|fastback|tiggo|territory|bronco|corolla cross|x1|x3|x5|q3|q5|gla|glc|glb|spin|doblo|idea|freemont|journey|discovery|evoque|song|haval|suv|jipe',
    seda: 'civic|corolla|city|cruze|cobalt|prisma|onix plus|hb20s|virtus|voyage|jetta|passat|santana|cronos|siena|linea|versa|sentra|logan|fluence|focus sedan|fusion|ka sedan|ka\\+|cerato|elantra|azera|c180|c200|c250|320i?|323i?|325i?|328i?|330i?|a3 sedan|a4|vectra|omega|monza|astra sedan|corsa sedan|classic|408|c4 lounge|yaris sedan|seda|sedan',
    hatch: 'gol|onix|hb20|polo|fox|up|ka|fiesta|focus|palio|uno|mobi|argo|punto|bravo|stilo|sandero|clio|kwid|march|etios|yaris|fit|celta|corsa|agile|sonic|astra|golf|208|207|206|307|308|c3|c4|ds3|picanto|soul|i30|tiida|fusca|chevette|kadett|118i?|120i?|a1|a3|dolphin|hatch'
  };
  function tipoDe(txt) {
    const t = ' ' + limpo(txt) + ' '; let melhor = null, tam = 0;
    for (const k in MODELOS) for (const m of MODELOS[k].split('|')) { const r = t.match(new RegExp('[^a-z0-9](' + m + ')(?=[^a-z0-9])')); if (r && r[1].length > tam) { tam = r[1].length; melhor = k; } }
    return melhor;
  }
  const avisa = (nome, detail) => document.dispatchEvent(new CustomEvent(nome, { detail }));

  /* ---------- Pedido: as peças vêm do carro 3D, o modelo vem do campo ---------- */
  const form = $('#pedido');
  if (form) {
    const enviar = $('#enviar'), erro = $('#erro'), carro = $('#veiculo'), outra = $('#outra'), lista = $('#lista');
    const caixas = $$('input[name=peca]'), unica = !lista;
    const marcadas = () => caixas.filter(i => i.checked);
    window.AracyPecas = () => marcadas().map(i => i.dataset.p).filter(Boolean);
    let avisou = false;
    const lembrar = v => { try { sessionStorage.setItem('aracy-carro', v); } catch {} };

    function atualizar() {
      const m = marcadas(), nomes = m.map(i => i.value === 'Outra peça' ? ((outra && outra.value.trim()) || '') : i.value).filter(Boolean);
      if (outra) $('#campo-outra').hidden = !$('#peca-outra').checked;
      if (lista) {
        lista.replaceChildren(...m.map(i => {
          const li = document.createElement('li'), b = document.createElement('button');
          b.type = 'button'; b.textContent = i.value; b.setAttribute('aria-label', 'Tirar ' + i.value + ' do pedido');
          b.addEventListener('click', () => { i.checked = false; i.dispatchEvent(new Event('change', { bubbles: true })); });
          li.append(b); return li;
        }));
        $('#lista-vazia').hidden = m.length > 0;
      }
      $('span', enviar).textContent = !m.length ? 'Pedir orçamento no WhatsApp' : m.length > 1 ? 'Pedir ' + m.length + ' peças no WhatsApp' : m[0].value === 'Outra peça' ? 'Pedir peça no WhatsApp' : 'Pedir ' + m[0].value.toLowerCase() + ' no WhatsApp';
      enviar.href = link(['Olá! Vim pelo site e quero um orçamento.', (nomes.length > 1 ? 'Peças: ' : 'Peça: ') + nomes.join(', '), 'Veículo: ' + carro.value.trim(), 'Vocês têm disponível? Qual o valor com frete?'].join('\n'));
      const fixo = $('.barra a'); if (fixo) { fixo.href = enviar.href; $('span', fixo).textContent = $('span', enviar).textContent; }
    }
    function ficha(i) {
      if (!$('#escolhida') || !i.dataset.p) return;
      $('#escolhida').textContent = i.value; $('#resumo').textContent = i.dataset.resumo; $('#detalhe').href = i.dataset.pagina;
    }
    caixas.forEach(i => i.addEventListener('change', () => {
      erro.textContent = ''; if (i.checked) ficha(i);
      atualizar(); avisa('aracy:pecas', { lista: window.AracyPecas(), ultima: i.dataset.p, ligou: i.checked });
      if (i.id === 'peca-outra' && i.checked) outra.focus({ preventScroll: true });
    }));
    /* carroceria: escolhida no botão ou reconhecida pelo modelo digitado */
    const tipos = $$('input[name=tipo]');
    const trocar = t => { const r = $('#tipo-' + t); if (r) r.checked = true; avisa('aracy:tipo', { tipo: t }); };
    tipos.forEach(r => r.addEventListener('change', () => trocar(r.value)));
    let espera;
    carro.addEventListener('input', () => { erro.textContent = ''; lembrar(carro.value); clearTimeout(espera); espera = setTimeout(() => { const t = tipoDe(carro.value); if (t) trocar(t); }, 450); });
    form.addEventListener('input', atualizar);
    form.addEventListener('submit', e => { e.preventDefault(); carro.blur(); });
    /* pede o carro uma vez; se a pessoa insistir, deixa seguir para o WhatsApp */
    enviar.addEventListener('click', e => {
      if (carro.value.trim() || avisou) return;
      e.preventDefault(); avisou = true;
      erro.textContent = 'Escreva o modelo e o ano para a equipe conferir se a peça serve. Prefere falar direto? Toque de novo.';
      carro.focus();
    });
    try { const c = sessionStorage.getItem('aracy-carro'); if (c) { carro.value = c; const t = tipoDe(c); if (t) { const r = $('#tipo-' + t); if (r) r.checked = true; const s = $('#cena'); if (s) s.dataset.tipo = t; } } } catch {}
    atualizar();
    /* a barra fixa do celular some enquanto o botão do pedido está na tela */
    const barra = $('.barra');
    if (barra && 'IntersectionObserver' in window) new IntersectionObserver(l => barra.classList.toggle('some', l[0].isIntersecting), { rootMargin: '0px 0px -10px' }).observe(form);
  }

  /* ---------- Carro 3D: carrega depois da página; sem 3D, fica a imagem ---------- */
  const cena = $('#cena');
  if (cena) {
    const reserva = () => { const p = $('#poster'), s = cena.closest('.abertura'); s.classList.add('sem3d'); p.src = cena.dataset.reserva; if (cena.dataset.modo === 'peca') { p.removeAttribute('style'); p.classList.add('peca'); } };
    const pode = () => { if (navigator.connection && navigator.connection.saveData) return false; try { const t = document.createElement('canvas'); return !!t.getContext('webgl2'); } catch { return false; } };
    if (!pode()) reserva();
    else {
      const base = new URL('.', document.currentScript.src).href;
      const vai = () => import(base + 'carro3d.js?v=' + cena.dataset.v).catch(reserva);
      const agenda = () => 'requestIdleCallback' in window ? requestIdleCallback(vai, { timeout: 1200 }) : setTimeout(vai, 200);
      document.readyState === 'complete' ? agenda() : addEventListener('load', agenda);
    }
  }

  /* ---------- Vitrine do pátio: busca e navegação ---------- */
  const palco = $('#palco');
  if (palco) {
    const itens = $$('.carro-item', palco), minis = $$('#minis button'), busca = $('#busca'), nada = $('#nada');
    const ir = el => palco.scrollTo({ left: el.offsetLeft - palco.offsetLeft - parseFloat(getComputedStyle(palco).scrollPaddingLeft || 0), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
    const visiveis = () => itens.filter(i => !i.hidden);
    const atual = () => visiveis().reduce((m, i) => Math.abs(i.getBoundingClientRect().left - palco.getBoundingClientRect().left) < Math.abs(m.getBoundingClientRect().left - palco.getBoundingClientRect().left) ? i : m, visiveis()[0]);
    const marcar = () => { const a = visiveis().length ? atual() : null; minis.forEach((b, n) => b.setAttribute('aria-current', itens[n] === a)); };
    minis.forEach((b, n) => b.addEventListener('click', () => ir(itens[n])));
    const passo = d => { const v = visiveis(), n = v.indexOf(atual()) + d; if (v[n]) ir(v[n]); };
    $('#antes').addEventListener('click', () => passo(-1));
    $('#depois').addEventListener('click', () => passo(1));
    palco.addEventListener('keydown', e => { if (e.target !== palco) return; if (e.key === 'ArrowRight') { e.preventDefault(); passo(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); passo(-1); } });
    let t; palco.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(marcar, 80); });
    if (busca) busca.addEventListener('input', () => {
      const q = limpo(busca.value).split(/\s+/).filter(Boolean);
      itens.forEach((i, n) => { i.hidden = !q.every(p => limpo(i.dataset.busca).includes(p)); minis[n].hidden = i.hidden; });
      const vazio = !visiveis().length;
      nada.hidden = !vazio;
      palco.hidden = vazio;
      if (vazio) $('a', nada).href = link('Olá! Vim pelo site. Vocês têm peças para ' + busca.value.trim() + '?\nPeça que procuro: ');
      else { palco.scrollTo({ left: 0 }); marcar(); }
    });
    marcar();
  }
}
