// Quick tools: Rotate, Split, Crop, Photo -> PDF. All local.
import {
  pdfjsLib, PDFLib, el, nomeBase, fmtTamanho, interpretarPaginas,
  baixar, bytesDe, carregarPdfLib, carregarPdfjs, miniaturaDePagina, renderPaginaCanvas, canvasBytes,
  seletorArquivos, oficina, campo, selecao, entrada, painelProgresso, painelResultados,
} from './core.js';
import { t } from './i18n.js';
import { montarZip } from './zip.js';

const { PDFDocument, degrees } = PDFLib;
const mm = (v) => v * 72 / 25.4;
function ic(inner) { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`; }
function num(n) { return el('span', { class: 'num', text: n }); }
const selPdfs = (titulo) => seletorArquivos({ titulo: titulo || t('sel.arraste_pdfs'), sub: t('sel.clique_curto') });

// =======================================================================
// Rotate PDF
// =======================================================================
const girar = {
  id: 'girar', grupo: 'Organizar', nome: 'Girar PDF',
  resumo: 'Gira as páginas para a esquerda ou direita (90°, 180°).',
  icone: ic('<path d="M21 12a9 9 0 11-3-6.7"/><path d="M21 4v4h-4"/>'),
  montar() {
    const angulo = selecao([['90', t('gi.dir')], ['270', t('gi.esq')], ['180', t('gi.180')]], '90');
    const paginas = entrada({ placeholder: t('c.todas_ex') });
    const seletor = selPdfs();
    return oficina({
      seletor, opcoes: [campo(t('gi.para'), angulo), campo(t('f.paginas'), paginas, t('f.paginas_vazio'))], rotuloAcao: t('gi.acao'),
      async aoExecutar({ arquivos, prog, res }) {
        const ang = parseInt(angulo.value, 10);
        for (let a = 0; a < arquivos.length; a++) {
          prog.set(a / arquivos.length, `${arquivos[a].name}…`);
          const doc = await carregarPdfLib(await bytesDe(arquivos[a]));
          const idx = interpretarPaginas(paginas.value, doc.getPageCount());
          const pgs = doc.getPages();
          idx.forEach((i) => pgs[i].setRotation(degrees((pgs[i].getRotation().angle + ang) % 360)));
          const nome = `${nomeBase(arquivos[a].name)}_${t('suf.girado')}.pdf`;
          res.sucesso(nome, baixar(await doc.save(), nome));
        }
        prog.set(1, t('proc.concluido'));
      },
    });
  },
};

// =======================================================================
// Split PDF
// =======================================================================
const dividir = {
  id: 'dividir', grupo: 'Organizar', nome: 'Dividir PDF',
  resumo: 'Separa um PDF em vários: uma página por arquivo ou em blocos.',
  icone: ic('<path d="M12 3v18"/><path d="M7 8l-4 4 4 4M17 8l4 4-4 4"/>'),
  montar() {
    const modo = selecao([['cada', t('di.cada')], ['blocos', t('di.blocos')]], 'cada');
    const n = entrada({ type: 'number', value: '2', min: '1', style: 'width:6rem' });
    const campoN = campo(t('di.por_bloco'), n);
    const atualiza = () => { campoN.style.display = modo.value === 'blocos' ? '' : 'none'; };
    modo.addEventListener('change', atualiza); atualiza();
    const seletor = selPdfs();
    return oficina({
      seletor, opcoes: [campo(t('di.como'), modo), campoN], rotuloAcao: t('di.acao'),
      async aoExecutar({ arquivos, prog, res }) {
        const tam = modo.value === 'cada' ? 1 : Math.max(1, parseInt(n.value, 10) || 1);
        for (let a = 0; a < arquivos.length; a++) {
          const f = arquivos[a];
          prog.set(a / arquivos.length, `${f.name}…`);
          const src = await carregarPdfLib(await bytesDe(f));
          const total = src.getPageCount();
          const partes = [];
          for (let inicio = 0; inicio < total; inicio += tam) {
            const fim = Math.min(inicio + tam, total);
            const out = await PDFDocument.create();
            const copias = await out.copyPages(src, Array.from({ length: fim - inicio }, (_, k) => inicio + k));
            copias.forEach((p) => out.addPage(p));
            const sufixo = fim - inicio === 1 ? `${inicio + 1}` : `${inicio + 1}-${fim}`;
            partes.push({ nome: `${nomeBase(f.name)}_${sufixo}.pdf`, dados: await out.save() });
          }
          if (partes.length === 1) { res.sucesso(partes[0].nome, baixar(partes[0].dados, partes[0].nome)); }
          else { const nome = `${nomeBase(f.name)}_${t('suf.dividido')}.zip`; res.sucesso(nome, baixar(montarZip(partes), nome, 'application/zip')); res.info(t('di.gerados', { nome: f.name, n: partes.length })); }
        }
        prog.set(1, t('proc.concluido'));
      },
    });
  },
};

// =======================================================================
// Crop PDF — by margins, with live preview
// =======================================================================
const recortar = {
  id: 'recortar', grupo: 'Editar', nome: 'Recortar PDF',
  resumo: 'Corta as margens das páginas (útil para remover bordas em branco).',
  icone: ic('<path d="M6 2v14a2 2 0 002 2h14"/><path d="M2 6h14a2 2 0 012 2v14"/>'),
  montar() {
    const cont = el('div', { class: 'oficina' });
    const seletor = seletorArquivos({ multiple: false, titulo: t('rc.sel_t'), sub: t('sel.clique_curto') });
    const area = el('div');
    cont.append(el('section', { class: 'cartao' }, [el('h2', {}, [num(1), t('rc.escolha')]), seletor.elemento]), area);
    seletor.aoMudar = (arqs) => { if (arqs.length) abrir(arqs[0]); else area.innerHTML = ''; };

    async function abrir(file) {
      area.innerHTML = '';
      const bytes = await bytesDe(file);
      let doc;
      try { doc = await carregarPdfjs(bytes.slice()).promise; } catch { area.append(el('p', { class: 'vazio', text: t('rc.nao_abriu') })); return; }
      const pg = await doc.getPage(1);
      const vp = pg.getViewport({ scale: 1 });
      const prev = await miniaturaDePagina(pg, 360);
      pg.cleanup();

      const margens = { cima: 0, baixo: 0, esq: 0, dir: 0 };
      const mk = (chave, rotulo) => {
        const i = entrada({ type: 'number', value: '0', min: '0', style: 'width:5.5rem', oninput: () => { margens[chave] = Math.max(0, parseFloat(i.value) || 0); desenhar(); } });
        return campo(t('rc.mm', { lado: rotulo }), i);
      };
      const img = el('img', { src: prev.url, style: { display: 'block', width: '100%' } });
      const caixa = el('div', { class: 'crop-caixa' });
      const visor = el('div', { class: 'crop-visor' }, [img, caixa]);
      const res = painelResultados();
      const btn = el('button', { class: 'btn primario', text: t('rc.acao') });

      function desenhar() {
        const pct = (v, total) => Math.max(0, Math.min(100, v / total * 100));
        const l = mm(margens.esq), r = mm(margens.dir), tp = mm(margens.cima), b = mm(margens.baixo);
        caixa.style.left = pct(l, vp.width) + '%';
        caixa.style.top = pct(tp, vp.height) + '%';
        caixa.style.width = pct(vp.width - l - r, vp.width) + '%';
        caixa.style.height = pct(vp.height - tp - b, vp.height) + '%';
      }
      requestAnimationFrame(desenhar);

      btn.onclick = async () => {
        res.limpar();
        const out = await carregarPdfLib(bytes);
        for (const page of out.getPages()) {
          const { width, height } = page.getSize();
          const l = mm(margens.esq), r = mm(margens.dir), tp = mm(margens.cima), b = mm(margens.baixo);
          const nw = width - l - r, nh = height - tp - b;
          if (nw <= 10 || nh <= 10) { res.erro(t('rc.margem_demais')); return; }
          page.setCropBox(l, b, nw, nh);
        }
        const nome = `${nomeBase(file.name)}_${t('suf.recortado')}.pdf`;
        res.sucesso(nome, baixar(await out.save(), nome));
      };

      area.append(
        el('section', { class: 'cartao' }, [
          el('h2', {}, [num(2), t('rc.ajuste')]),
          el('p', { class: 'dica', text: t('rc.dica') }),
          el('div', { class: 'crop-grade' }, [
            el('div', { class: 'grade' }, [mk('cima', t('rc.cima')), mk('baixo', t('rc.baixo')), mk('esq', t('rc.esq')), mk('dir', t('rc.dir'))]),
            visor,
          ]),
        ]),
        el('section', { class: 'cartao' }, [el('h2', {}, [num(3), t('rc.salvar')]), btn, res.elemento]),
      );
      desenhar();
    }
    return cont;
  },
};

// =======================================================================
// Photo -> PDF (device camera)
// =======================================================================
const fotoPdf = {
  id: 'foto-pdf', grupo: 'Converter', nome: 'Foto → PDF',
  resumo: 'Fotografe documentos com a câmera e gere um PDF (ótimo no celular).',
  icone: ic('<path d="M4 7h3l2-2h6l2 2h3a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V8a1 1 0 011-1z"/><circle cx="12" cy="13" r="3.5"/>'),
  montar() {
    const cont = el('div', { class: 'oficina' });
    const fotos = []; // { url, bytes, w, h }
    let stream = null;

    const video = el('video', { autoplay: true, playsinline: true, muted: true, class: 'cam-video', hidden: true });
    const canvas = el('canvas', { hidden: true });
    const btnAbrir = el('button', { class: 'btn primario', text: t('fp.abrir_cam') });
    const btnCapturar = el('button', { class: 'btn primario', text: t('fp.capturar'), hidden: true });
    const btnParar = el('button', { class: 'btn fantasma', text: t('fp.fechar_cam'), hidden: true });
    const inputArq = el('input', { type: 'file', accept: 'image/*', capture: 'environment', multiple: true, hidden: true, onchange: (e) => { adicionarArquivos(e.target.files); e.target.value = ''; } });
    const btnEscolher = el('button', { class: 'btn fantasma', text: t('fp.escolher'), onclick: () => inputArq.click() });
    const aviso = el('p', { class: 'dica', hidden: true });

    const tiras = el('div', { class: 'foto-tiras' });
    const pag = selecao([['a4', t('fp.a4')], ['ajustar', t('fp.ajustar')]], 'a4');
    const res = painelResultados();
    const btnGerar = el('button', { class: 'btn primario grande', text: t('fp.gerar'), disabled: true });

    async function abrirCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
        if (!cont.isConnected) { pararCamera(); return; } // left while the permission was pending
        video.srcObject = stream; video.hidden = false; btnCapturar.hidden = false; btnParar.hidden = false; btnAbrir.hidden = true; aviso.hidden = true;
      } catch (e) {
        aviso.hidden = false; aviso.textContent = t('fp.sem_cam');
      }
    }
    function pararCamera() {
      if (stream) { stream.getTracks().forEach((tr) => tr.stop()); stream = null; }
      video.hidden = true; btnCapturar.hidden = true; btnParar.hidden = true; btnAbrir.hidden = false;
    }
    async function capturar() {
      if (!video.videoWidth) return;
      canvas.width = video.videoWidth; canvas.height = video.videoHeight;
      canvas.getContext('2d').drawImage(video, 0, 0);
      const bytes = await canvasBytes(canvas, 'image/jpeg', 0.9);
      fotos.push({ url: URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' })), bytes, w: canvas.width, h: canvas.height });
      renderTiras();
    }
    async function adicionarArquivos(fl) {
      for (const f of fl) {
        if (!/^image\//.test(f.type) && !/\.(jpe?g|png|webp|bmp|gif)$/i.test(f.name)) continue;
        const bmp = await createImageBitmap(f);
        canvas.width = bmp.width; canvas.height = bmp.height; canvas.getContext('2d').drawImage(bmp, 0, 0);
        const bytes = await canvasBytes(canvas, 'image/jpeg', 0.9);
        fotos.push({ url: URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' })), bytes, w: bmp.width, h: bmp.height });
      }
      renderTiras();
    }
    function renderTiras() {
      tiras.innerHTML = '';
      fotos.forEach((ft, i) => {
        tiras.appendChild(el('div', { class: 'foto-tira' }, [
          el('img', { src: ft.url, alt: t('fp.foto', { n: i + 1 }) }),
          el('span', { class: 'ft-num', text: i + 1 }),
          el('button', { class: 'ft-x', title: t('fp.remover'), html: '✕', onclick: () => { URL.revokeObjectURL(ft.url); fotos.splice(i, 1); renderTiras(); } }),
        ]));
      });
      btnGerar.disabled = !fotos.length;
      depois.hidden = !fotos.length;
    }

    btnAbrir.onclick = abrirCamera;
    btnCapturar.onclick = capturar;
    btnParar.onclick = pararCamera;
    btnGerar.onclick = async () => {
      btnGerar.disabled = true; res.limpar();
      try {
        const out = await PDFDocument.create();
        for (const ft of fotos) {
          const img = await out.embedJpg(ft.bytes);
          if (pag.value === 'ajustar') { const w = ft.w * 0.75, h = ft.h * 0.75; out.addPage([w, h]).drawImage(img, { x: 0, y: 0, width: w, height: h }); }
          else { const pw = 595.28, ph = 841.89, m = mm(10), cw = pw - 2 * m, ch = ph - 2 * m, s = Math.min(cw / ft.w, ch / ft.h), w = ft.w * s, h = ft.h * s; out.addPage([pw, ph]).drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h }); }
        }
        const nome = t('fp.nome_pdf');
        res.sucesso(nome, baixar(await out.save(), nome));
      } catch (e) { res.erro(e.message || String(e)); }
      btnGerar.disabled = !fotos.length;
    };

    // stop the camera when leaving the tool
    window.addEventListener('sair-da-ferramenta', pararCamera, { once: true });

    const depois = el('section', { class: 'cartao', hidden: true }, [
      el('h2', {}, [num(2), t('of.opcoes')]), el('div', { class: 'grade' }, [campo(t('fp.tam'), pag)]),
      el('div', { class: 'acao' }, [btnGerar, res.elemento]),
    ]);
    cont.append(
      el('section', { class: 'cartao' }, [
        el('h2', {}, [num(1), t('fp.capture')]),
        el('div', { class: 'cam-area' }, [video, el('div', { class: 'cam-botoes' }, [btnAbrir, btnCapturar, btnParar, btnEscolher, inputArq])]),
        aviso, canvas, tiras,
      ]),
      depois,
    );
    return cont;
  },
};

export const ferramentasRapidas = [girar, dividir, recortar, fotoPdf];
