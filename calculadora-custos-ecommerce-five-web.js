// WIDGET (IFRAME-ISOLATED) - Calculadora eCommerce
// Versão segura para ser embutida em sites que usam React ou outros frameworks.
// Em vez de manipular diretamente o DOM do host (o que causa conflito com React),
// este widget cria um <iframe> isolado e injeta toda a UI/JS/CSS dentro do iframe.
// Copie este arquivo como widget-calculadora.js e hospede em seu CDN. Em seguida,
// adicione no site: <div id="calculadora-ecommerce"></div>
// <script src="https://SEU-LINK/widget-calculadora.js"></script>

(function () {
  const CONTAINER_ID = 'calculadora-ecommerce';
  const root = document.getElementById(CONTAINER_ID);
  if (!root) {
    console.warn('Calculadora: elemento com id "' + CONTAINER_ID + '" não encontrado.');
    return;
  }

  // Remove conteúdo anterior (se houver) e cria o iframe
  root.innerHTML = '';
  const iframe = document.createElement('iframe');
  iframe.setAttribute('title', 'Calculadora de Custos eCommerce');
  iframe.style.width = '100%';
  iframe.style.minHeight = '520px';
  iframe.style.border = '0';
  iframe.style.borderRadius = '12px';
  iframe.style.boxShadow = '0 6px 28px rgba(0,0,0,0.08)';
  iframe.loading = 'lazy';
  // sandbox could be tightened depending on needs. Keep allow-same-origin so scripts run and Puppeteer (if any) can access.
  // If you want stronger isolation, remove 'allow-same-origin' and use postMessage for communication.
  iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin');

  // HTML to inject inside the iframe (style + UI + behavior)
  const src = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Calculadora</title>
<style>
  :root{font-family:Inter, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial;}
  body{margin:0;padding:18px;background:#f6f8fb;color:#0b1220}
  .calc-wrap{max-width:900px;margin:0 auto;background:#fff;padding:20px;border-radius:14px;box-shadow:0 6px 24px rgba(12,18,31,0.06)}
  .tabs{display:flex;gap:10px;margin-bottom:18px}
  .tab{padding:8px 14px;border-radius:10px;background:#f3f6fb;cursor:pointer;font-weight:600}
  .tab.active{background:#0b6ef6;color:#fff}
  h3{margin:6px 0 8px;font-size:16px}
  .input{width:100%;padding:10px;border-radius:8px;border:1px solid #e6edf6;background:#fff}
  .row{display:flex;gap:10px;align-items:center}
  .col{flex:1}
  .btn{background:#0b6ef6;color:#fff;border:none;padding:10px 14px;border-radius:10px;cursor:pointer}
  table{width:100%;border-collapse:collapse;margin-top:12px}
  table td{padding:8px;border-bottom:1px solid #f0f4fa}
  .result{margin-top:16px;padding:14px;border-radius:10px;background:#f7fafc;font-weight:700}
  .small{font-size:13px;color:#55606a}
</style>
</head>
<body>
<div class="calc-wrap">
  <div class="tabs">
    <div class="tab active" data-tab="fixos">Custos Fixos</div>
    <div class="tab" data-tab="variaveis">Custos Variáveis</div>
    <div class="tab" data-tab="config">Configurações</div>
    <div class="tab" data-tab="regime">Regime Tributário</div>
  </div>

  <div id="section-fixos" class="section">
    <h3>Adicionar custo fixo</h3>
    <div class="row">
      <input id="fixo-nome" class="input col" placeholder="Nome do custo" />
      <input id="fixo-valor" class="input" placeholder="Valor mensal (R$)" type="number" />
      <button id="add-fixo" class="btn">Adicionar</button>
    </div>
    <table id="fixos-list" aria-live="polite"></table>
  </div>

  <div id="section-variaveis" class="section" style="display:none">
    <h3>Adicionar custo variável</h3>
    <div class="row">
      <input id="var-nome" class="input col" placeholder="Nome do custo" />
      <input id="var-valor" class="input" placeholder="% (ex: 12) ou R$ por pedido (ex: 2.5)" type="text" />
      <select id="var-tipo" class="input" style="max-width:150px">
        <option value="percent">Percentual (%)</option>
        <option value="fixed">Valor por pedido (R$)</option>
      </select>
      <button id="add-var" class="btn">Adicionar</button>
    </div>
    <table id="variaveis-list" aria-live="polite"></table>
  </div>

  <div id="section-config" class="section" style="display:none">
    <h3>Configurações</h3>
    <label class="small">Pedidos mensais estimados</label>
    <input id="pedidos" class="input" placeholder="Ex: 150" type="number" />

    <label class="small" style="margin-top:8px;display:block">Ticket médio (R$)</label>
    <input id="ticket" class="input" placeholder="Ex: 150.00" type="number" />

    <label class="small" style="margin-top:8px;display:block">Custo produto médio (R$)</label>
    <input id="custo-produto" class="input" placeholder="Ex: 45.00" type="number" />

    <label class="small" style="margin-top:8px;display:block">Margem desejada (%)</label>
    <input id="margem" class="input" placeholder="Ex: 30" type="number" />
  </div>

  <div id="section-regime" class="section" style="display:none">
    <h3>Regime Tributário</h3>
    <select id="tributos" class="input">
      <option value="0.06">Simples Nacional — 6%</option>
      <option value="0.12">Simples Nacional — 12%</option>
      <option value="0.18">Presumido — 18%</option>
    </select>
    <p class="small">As alíquotas são estimativas — consulte seu contador para valores oficiais.</p>
  </div>

  <div style="margin-top:12px;display:flex;gap:10px;align-items:center">
    <button id="calcular" class="btn">Calcular</button>
    <button id="export-json" class="btn" style="background:#10b981">Exportar JSON</button>
    <div style="flex:1;text-align:right" class="small">Widget isolado — sem interferir no seu site</div>
  </div>

  <div id="resultado" class="result">Preencha os dados e clique em Calcular.</div>
</div>

<script>
(function () {
  // State
  const state = { fixos: [], variaveis: [] };

  // Helpers DOM
  const qs = (s) => document.querySelector(s);
  function renderList() {
    const fixosTable = qs('#fixos-list');
    fixosTable.innerHTML = '';
    state.fixos.forEach((f, idx) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${escapeHtml(f.nome)}</td><td>R$ ${Number(f.valor).toFixed(2)}</td><td><button data-idx='${idx}' class='remove-fixo small'>Remover</button></td>`;
      fixosTable.appendChild(tr);
    });

    const varsTable = qs('#variaveis-list');
    varsTable.innerHTML = '';
    state.variaveis.forEach((v, idx) => {
      const label = v.tipo === 'percent' ? v.valor + '%' : 'R$ ' + Number(v.valor).toFixed(2);
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${escapeHtml(v.nome)}</td><td>${label}</td><td><button data-idx='${idx}' class='remove-var small'>Remover</button></td>`;
      varsTable.appendChild(tr);
    });

    // attach remove handlers
    document.querySelectorAll('.remove-fixo').forEach(btn => btn.onclick = (e) => { const i = Number(e.target.dataset.idx); state.fixos.splice(i,1); renderList(); });
    document.querySelectorAll('.remove-var').forEach(btn => btn.onclick = (e) => { const i = Number(e.target.dataset.idx); state.variaveis.splice(i,1); renderList(); });
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>"']/g, function (m) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"}[m]; });
  }

  // Event bindings
  qs('#add-fixo').onclick = function () {
    const nome = qs('#fixo-nome').value.trim();
    const valor = Number(qs('#fixo-valor').value);
    if (!nome || Number.isNaN(valor)) return alert('Preencha nome e valor válido para o custo fixo.');
    state.fixos.push({ nome, valor });
    qs('#fixo-nome').value = '';
    qs('#fixo-valor').value = '';
    renderList();
  };

  qs('#add-var').onclick = function () {
    const nome = qs('#var-nome').value.trim();
    const raw = qs('#var-valor').value.trim();
    const tipo = qs('#var-tipo').value;
    if (!nome || !raw) return alert('Preencha nome e valor para o custo variável.');
    const valor = Number(raw.replace(',', '.'));
    if (Number.isNaN(valor)) return alert('Valor inválido. Use números.');
    state.variaveis.push({ nome, valor, tipo });
    qs('#var-nome').value = '';
    qs('#var-valor').value = '';
    renderList();
  };

  qs('.tabs').addEventListener('click', function (e) {
    const tab = e.target.closest('.tab');
    if (!tab) return;
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    document.querySelectorAll('.section').forEach(s => s.style.display = 'none');
    const id = 'section-' + tab.dataset.tab;
    const el = document.getElementById(id);
    if (el) el.style.display = '';
  });

  qs('#calcular').onclick = function () {
    const pedidos = Number(qs('#pedidos').value) || 1;
    const ticket = Number(qs('#ticket').value) || 0;
    const custoProduto = Number(qs('#custo-produto').value) || 0;
    const margem = (Number(qs('#margem').value) || 0) / 100;
    const trib = Number(qs('#tributos').value) || 0;

    let totalFixos = state.fixos.reduce((s,i)=>s+Number(i.valor||0),0);
    const fixoPorPedido = totalFixos / (pedidos||1);

    // Variáveis: percentuais aplicados sobre ticket, fixos aplicados por pedido
    let variaveisPorPedido = 0;
    state.variaveis.forEach(v => {
      if (v.tipo === 'percent') variaveisPorPedido += (v.valor/100) * ticket;
      else variaveisPorPedido += Number(v.valor||0);
    });

    const custoTotalPorPedido = custoProduto + fixoPorPedido + variaveisPorPedido;
    const precoSugerido = (1 - margem) > 0 ? custoTotalPorPedido / (1 - margem) : NaN;
    const impostoPorPedido = trib * (ticket || precoSugerido);
    const precoFinal = (ticket>0?ticket:precoSugerido) * (1 + trib);

    const lucroPorPedido = (ticket>0?ticket:precoSugerido) - custoTotalPorPedido - impostoPorPedido;
    const lucroMensal = lucroPorPedido * (pedidos||0);

    qs('#resultado').innerHTML = `Custo total por pedido (c/ impostos estimados): <strong>R$ ${precoFinal.toFixed(2)}</strong><br>
      Custo operacional estimado por pedido: <strong>R$ ${custoTotalPorPedido.toFixed(2)}</strong><br>
      Preço sugerido para margem ${ (margem*100).toFixed(0) }%: <strong>${ isFinite(precoSugerido) ? 'R$ ' + precoSugerido.toFixed(2) : '—' }</strong><br>
      Lucro por pedido (estimado): <strong>R$ ${lucroPorPedido.toFixed(2)}</strong><br>
      Lucro mensal estimado: <strong>R$ ${lucroMensal.toFixed(2)}</strong>`;

    // request parent to resize iframe height if present
    try {
      const height = document.body.scrollHeight + 20;
      parent.postMessage({ type: 'resize', height: height }, '*');
    } catch (e) { /* ignore */ }
  };

  qs('#export-json').onclick = function () {
    const payload = { fixos: state.fixos, variaveis: state.variaveis, config: {
      pedidos: qs('#pedidos').value, ticket: qs('#ticket').value, custoProduto: qs('#custo-produto').value, margem: qs('#margem').value
    }};
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'calculadora-ecom.json'; a.click(); URL.revokeObjectURL(url);
  };

  // Accessibility: keyboard for tabs
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      // optional: collapse or other behavior
    }
  });

  // initial render
  renderList();
})();
</script>
</body>
</html>