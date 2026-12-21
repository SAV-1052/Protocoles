/* Protocoles terrain CTA — export Word (.docx) du protocole affiché, sans librairie externe (licence MIT).
   Convertit le protocole (HTML .doc) en document Word : titres, paragraphes, tableaux, images (photos, signatures, schéma).
   Fonctionne hors ligne : le fichier .docx (zip) est construit dans le navigateur. */
window.DOCX = (() => {
  const enc = new TextEncoder();
  const X = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const EMU = 9525; // 1 px CSS = 9525 EMU

  /* ---------- Zip (sans compression) ---------- */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(files) {
    const parts = [], cd = []; let off = 0;
    for (const f of files) {
      const nm = enc.encode(f.name), d = typeof f.data === 'string' ? enc.encode(f.data) : f.data, c = crc(d);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(12, 0x21, true);
      h.setUint32(14, c, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, nm.length, true);
      parts.push(new Uint8Array(h.buffer), nm, d);
      const e = new DataView(new ArrayBuffer(46));
      e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true); e.setUint16(6, 20, true); e.setUint16(8, 0x0800, true); e.setUint16(14, 0x21, true);
      e.setUint32(16, c, true); e.setUint32(20, d.length, true); e.setUint32(24, d.length, true); e.setUint16(28, nm.length, true); e.setUint32(42, off, true);
      cd.push(new Uint8Array(e.buffer), nm);
      off += 30 + nm.length + d.length;
    }
    const size = cd.reduce((n, a) => n + a.length, 0), end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, off, true);
    return new Blob([...parts, ...cd, new Uint8Array(end.buffer)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  /* ---------- Images : octets + dimensions ---------- */
  const b64 = s => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
  const fromDataUrl = u => { const m = /^data:image\/(png|jpe?g);base64,(.*)$/.exec(u); return m ? { ext: m[1] === 'png' ? 'png' : 'jpeg', data: b64(m[2]) } : null; };
  const loadImg = src => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
  const canvasPng = (img, w, h, k = 2) => { const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); return fromDataUrl(c.toDataURL('image/png')); };
  async function imgData(el) {
    if (el.tagName.toLowerCase() === 'svg') {
      const r = el.getBoundingClientRect(), vb = el.viewBox?.baseVal;
      const w = vb?.width || r.width || 600, h = vb?.height || r.height || 300;
      const c = el.cloneNode(true); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', w); c.setAttribute('height', h);
      const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(c)], { type: 'image/svg+xml' }));
      try { const i = await loadImg(url); return { ...canvasPng(i, w, h), w, h }; } finally { URL.revokeObjectURL(url); }
    }
    const w = el.naturalWidth, h = el.naturalHeight; if (!w || !h) return null;
    let d = fromDataUrl(el.src);
    if (!d) {
      try { const b = new Uint8Array(await (await fetch(el.src)).arrayBuffer()); d = { ext: /\.png($|\?)/i.test(el.src) ? 'png' : 'jpeg', data: b }; }
      catch (e) { try { d = canvasPng(el, w, h, 1); } catch (e2) { return null; } }
    }
    return d ? { ...d, w, h } : null;
  }

  /* ---------- Conversion HTML → WordprocessingML ---------- */
  return async function (root) {
    const media = [], imgs = new Map();
    for (const el of root.querySelectorAll('img, svg')) { if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue; try { const d = await imgData(el); if (d) imgs.set(el, d); } catch (e) {} }

    const run = (t, f) => {
      if (!t) return '';
      const pr = (f.b ? '<w:b/>' : '') + (f.i ? '<w:i/>' : '') + (f.color ? `<w:color w:val="${f.color}"/>` : '') + (f.sz ? `<w:sz w:val="${f.sz}"/><w:szCs w:val="${f.sz}"/>` : '');
      return `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ''}<w:t xml:space="preserve">${X(t)}</w:t></w:r>`;
    };
    const image = (el, maxPx) => {
      const d = imgs.get(el); if (!d) return '';
      const n = media.length + 1, name = `image${n}.${d.ext === 'png' ? 'png' : 'jpeg'}`;
      media.push({ name, data: d.data, ext: d.ext });
      let w = d.w, h = d.h;
      if (el.classList?.contains('logo')) { h = 46; w = d.w * 46 / d.h; }
      if (w > maxPx) { h = h * maxPx / w; w = maxPx; }
      const cx = Math.round(w * EMU), cy = Math.round(h * EMU);
      return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Image ${n}"/>`
        + `<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">`
        + `<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${n}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr>`
        + `<pic:blipFill><a:blip r:embed="rImg${n}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>`
        + `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
    };
    const BLOCK = new Set(['DIV', 'P', 'H1', 'H2', 'H3', 'TABLE', 'UL', 'OL', 'LI', 'FIGURE', 'FIGCAPTION', 'SECTION']);
    const isBlock = n => n.nodeType === 1 && (BLOCK.has(n.tagName) || n.tagName.toLowerCase() === 'svg');
    const hidden = n => n.nodeType === 1 && (n.hidden || getComputedStyle(n).display === 'none');

    // Contenu en ligne → runs
    function inline(n, f, ctx) {
      if (n.nodeType === 3) return run(n.textContent.replace(/\s+/g, ' '), f);
      if (n.nodeType !== 1 || hidden(n)) return '';
      const t = n.tagName;
      if (t === 'BR') return '<w:r><w:br/></w:r>';
      if (t === 'IMG') return image(n, ctx.maxImg);
      const g = { ...f };
      if (t === 'B' || t === 'STRONG' || t === 'TH') g.b = true;
      if (t === 'I' || t === 'EM') g.i = true;
      if (n.classList.contains('small')) g.sz = 16;
      return [...n.childNodes].map(c => inline(c, g, ctx)).join('');
    }
    const para = (runs, ppr = '') => `<w:p>${ppr ? `<w:pPr>${ppr}</w:pPr>` : ''}${runs}</w:p>`;

    // Blocs → paragraphes / tableaux
    function blocks(el, f, ctx) {
      let out = '', buf = '';
      const flush = () => { if (buf.replace(/<[^>]+>/g, '').trim() || buf.includes('<w:drawing') || buf.includes('<w:br/>')) out += para(buf, ctx.ppr || ''); buf = ''; };
      for (const n of el.childNodes) {
        if (!isBlock(n)) { buf += inline(n, f, ctx); continue; }
        flush();
        if (hidden(n)) continue;
        out += block(n, f, ctx);
      }
      flush();
      return out;
    }
    function block(n, f, ctx) {
      const t = n.tagName, cl = n.classList;
      if (t.toLowerCase() === 'svg') return para(image(n, 620), '<w:jc w:val="center"/>');
      if (cl.contains('pb')) return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
      if (cl.contains('titreDoc')) {
        const fill = cl.contains('ENT') ? '1F3A5F' : 'E20040';
        return para(run(n.textContent.trim(), { b: true, sz: 30, color: 'FFFFFF' }), `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/><w:spacing w:after="80"/>`);
      }
      if (cl.contains('vd')) return blocks(n, { ...f, b: true, sz: 24 }, { ...ctx, ppr: '<w:pBdr><w:top w:val="single" w:sz="8" w:space="4" w:color="111111"/><w:left w:val="single" w:sz="8" w:space="4" w:color="111111"/><w:bottom w:val="single" w:sz="8" w:space="4" w:color="111111"/><w:right w:val="single" w:sz="8" w:space="4" w:color="111111"/></w:pBdr><w:spacing w:before="160" w:after="160"/>' });
      if (t === 'H1') return blocks(n, { ...f, b: true, sz: 32 }, { ...ctx, ppr: '<w:spacing w:before="120" w:after="120"/>' });
      if (t === 'H2') return blocks(n, { ...f, b: true, sz: 24 }, { ...ctx, ppr: '<w:keepNext/><w:pBdr><w:bottom w:val="single" w:sz="12" w:space="1" w:color="111111"/></w:pBdr><w:spacing w:before="280" w:after="100"/>' });
      if (t === 'H3') return blocks(n, { ...f, b: true, sz: 21 }, { ...ctx, ppr: '<w:keepNext/><w:spacing w:before="200" w:after="80"/>' });
      if (t === 'UL' || t === 'OL') return [...n.children].map(li => para(run('•  ', f) + [...li.childNodes].map(c => inline(c, f, ctx)).join(''), '<w:ind w:left="284" w:hanging="284"/>')).join('');
      if (t === 'TABLE') return table(n, f, ctx);
      if (cl.contains('hd')) return blocks(n, f, { ...ctx, ppr: '<w:spacing w:after="60"/>' }) + para('', '<w:pBdr><w:bottom w:val="single" w:sz="18" w:space="1" w:color="E20040"/></w:pBdr><w:spacing w:after="240"/>');
      if (cl.contains('phgrid')) return [...n.querySelectorAll('figure')].map(fg => { const im = fg.querySelector('img'); return para(im ? image(im, 300) : '', '<w:keepNext/><w:spacing w:before="160"/>') + para(run(fg.querySelector('figcaption')?.textContent || '', { i: true, sz: 16 })); }).join('');
      if (t === 'FIGCAPTION') return blocks(n, { ...f, i: true, sz: 16 }, ctx);
      return blocks(n, f, ctx);
    }
    function table(tb, f, ctx) {
      const rows = [...tb.rows]; if (!rows.length) return '';
      const nCol = Math.max(...rows.map(r => [...r.cells].reduce((a, c) => a + (c.colSpan || 1), 0)));
      const W = 10200, cw = Math.floor(W / nCol), bd = v => `<w:${v} w:val="single" w:sz="4" w:space="0" w:color="9A9A9A"/>`;
      let x = `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(bd).join('')}</w:tblBorders><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr>`;
      x += `<w:tblGrid>${`<w:gridCol w:w="${cw}"/>`.repeat(nCol)}</w:tblGrid>`;
      for (const r of rows) {
        x += '<w:tr><w:trPr><w:cantSplit/></w:trPr>';
        for (const c of r.cells) {
          const th = c.tagName === 'TH', span = c.colSpan || 1;
          let body = blocks(c, th ? { ...f, b: true } : f, { ...ctx, maxImg: 220, ppr: '<w:spacing w:after="0"/>' });
          if (!body.includes('<w:p>') && !body.includes('<w:p ')) body += '<w:p/>';
          x += `<w:tc><w:tcPr><w:tcW w:w="${cw * span}" w:type="dxa"/>${span > 1 ? `<w:gridSpan w:val="${span}"/>` : ''}${th ? '<w:shd w:val="clear" w:color="auto" w:fill="F1F1F1"/>' : ''}</w:tcPr>${body}</w:tc>`;
        }
        x += '</w:tr>';
      }
      return x + '</w:tbl>' + para('', '<w:spacing w:after="60"/>');
    }

    const body = blocks(root, { sz: 19 }, { maxImg: 620 });
    const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="680" w:right="567" w:bottom="680" w:left="567" w:header="340" w:footer="340" w:gutter="0"/></w:sectPr></w:body></w:document>`;
    const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/><w:sz w:val="19"/><w:szCs w:val="19"/><w:lang w:val="fr-CH"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="252" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`;
    const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>${media.map((m, k) => `<Relationship Id="rImg${k + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${m.name}"/>`).join('')}</Relationships>`;
    const types = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`;
    const root_rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rDoc" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
    return zip([
      { name: '[Content_Types].xml', data: types },
      { name: '_rels/.rels', data: root_rels },
      { name: 'word/document.xml', data: doc },
      { name: 'word/styles.xml', data: styles },
      { name: 'word/_rels/document.xml.rels', data: rels },
      ...media.map(m => ({ name: 'word/media/' + m.name, data: m.data }))
    ]);
  };
})();
