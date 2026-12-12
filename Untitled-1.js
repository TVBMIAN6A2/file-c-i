// ==UserScript==
// @name         OLM Ultimate Solver v7.7 (Fix Type-Mix Span Splitting & Shadow Scoping)
// @namespace    http://tampermonkey.net/
// @version      7.7
// @description  Giải mã & tự động làm mọi dạng bài OLM (Trắc nghiệm đơn/mix, Sửa lỗi sai trắc nghiệm & nhập liệu, Điền từ, Sắp xếp câu, Phân loại cột)
// @match        *://*.olm.vn/*
// @all-frames   true
// @run-at       document-start
// @grant        unsafeWindow
// ==/UserScript==

(function () {
    'use strict';

    const targetWin = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;

    // 1. Ép mở khóa toàn bộ Closed Shadow DOM
    const origAttachShadow = targetWin.Element.prototype.attachShadow;
    targetWin.Element.prototype.attachShadow = function (init) {
        const shadow = origAttachShadow.call(this, { ...init, mode: 'open' });
        this._forcedShadow = shadow;
        return shadow;
    };

    const capturedBlocks = new Map();
    const rawLexicalHistory = [];
    const unknownNodeTypes = new Set();
    let autoMode = false;

    const KNOWN_NODE_TYPES = new Set([
        'root', 'paragraph', 'heading', 'text', 'extended-text', 'linebreak',
        'olm-list', 'olm-list-item', 'olm-listitem', 'olm-special-parent', 'olm-special-child',
        'custom-horizontalrule', 'fillme-input', 'findwrong', 'olm-input-text',
        'group-title', 'position-column', 'olm-advance',
        'table', 'tablerow', 'tablecell', 'quote', 'code', 'link', 'image', 'math', 'katex'
    ]);

    function queryAllDeep(root = document.body) {
        const results = [];
        if (!root) return results;
        const stack = [root];
        while (stack.length > 0) {
            const node = stack.pop();
            if (!node || node.id === 'olm-ans-panel') continue;
            if (node.nodeType === 1) {
                results.push(node);
                const shadow = node.shadowRoot || node._forcedShadow;
                if (shadow) stack.push(shadow);
            }
            const children = node.children || node.childNodes;
            if (children) {
                for (let i = children.length - 1; i >= 0; i--) {
                    if (children[i].nodeType === 1) stack.push(children[i]);
                }
            }
        }
        return results;
    }

    function extractNodeText(node) {
        if (!node) return '';
        if (typeof node === 'string') return node;
        if (node.type === 'fillme-input') return ' [___] ';
        if (node.type === 'findwrong' && Array.isArray(node.children)) {
            return extractNodeText(node.children[0]);
        }
        if (node.text !== undefined) return String(node.text);
        if (Array.isArray(node.children)) {
            const sep = (node.type === 'paragraph' || node.type === 'heading' || node.type === 'tablecell') ? ' ' : '';
            return node.children.map(extractNodeText).join(sep);
        }
        return '';
    }

 function normalizeText(str) {
 return String(str || '')
 .replace(/^[A-D][\.\)\:]\s*/i, '')
 .replace(/[\u2018\u2019\u201A\u201B`]/g, "'")
 .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
 .replace(/\u00A0/g, ' ')
 .replace(/\s+/g, ' ')
 .trim()
 .toLowerCase();
 }
 function cleanForMatch(str) {
 return normalizeText(str).replace(/[^a-z0-9\u00C0-\u1EF9]/gi, '');
 }

    async function copyToClipboard(text, btnElement, defaultLabel) {
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(text);
            } else {
                const ta = document.createElement('textarea');
                ta.value = text;
                ta.style.cssText = 'position:fixed;left:-9999px;top:0;';
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                document.body.removeChild(ta);
            }
            if (btnElement) {
                btnElement.textContent = '✔ Đã Copy!';
                btnElement.classList.add('olm-copied');
                setTimeout(() => {
                    btnElement.textContent = defaultLabel;
                    btnElement.classList.remove('olm-copied');
                }, 1300);
            }
        } catch (err) {
            alert('Lỗi copy: ' + err);
        }
    }
    // 2. Phân tích cây Lexical
    function parseOlmLexicalTree(rootNode) {
        const items = [];
        if (!rootNode || !Array.isArray(rootNode.children)) return items;
        let promptBuffer = [];
         let dragSlotCounter = 0;

        function walk(nodes) {
            for (const node of nodes) {
                if (!node || typeof node !== 'object') continue;
                if (node.type && !KNOWN_NODE_TYPES.has(node.type)) {
                    unknownNodeTypes.add(node.type);
                }
                if (node.type === 'olm-special-parent' && node.name === 'exp') continue;

                if (node.type === 'custom-horizontalrule') {
                    promptBuffer = [];
                    continue;
                }

                // Ô điền từ nằm trong bảng (table)
                if (node.type === 'table' && Array.isArray(node.children)) {
                    node.children.forEach(row => {
                        if (!Array.isArray(row.children)) return;
                        const cellTexts = row.children.map(c => extractNodeText(c).trim());
                        row.children.forEach((cell, cIdx) => {
                            const serialized = JSON.stringify(cell);
                            if (serialized.includes('"fillme-input"')) {
                                const anchor = cellTexts.find((t, i) => i !== cIdx && t.length > 2) || '';
                                const matches = [...serialized.matchAll(/"type":"fillme-input"[^}]*?"content":"([^"]+)"/g)];
                                matches.forEach(m => {
                                    const ans = m[1].split('||')[0].trim();
                                    items.push({
                                        type: 'fill',
                                        prompt: cellTexts.join(' | '),
                                        anchorText: anchor,
                                        options: [],
                                        correctTexts: [ans],
                                        correctDisplay: ans
                                    });
                                });
                            }
                        });
                    });
                    continue;
                }

                if (node.type === 'paragraph' || node.type === 'heading') {
                    const children = Array.isArray(node.children) ? node.children : [];

                    // Dạng 3: Tìm và sửa lỗi sai (findwrong)
                    const findWrongNodes = children.filter(c => c && c.type === 'findwrong');
                    if (findWrongNodes.length > 0) {
                        const fullSentence = extractNodeText(node).replace(/\s+/g, ' ').trim();
                        findWrongNodes.forEach(fw => {
                            const wrongWord = extractNodeText(fw.children?.[0]).trim();
                            const inputNode = fw.children?.find(x => x && (x.type === 'olm-input-text' || x.content));
                            const rawContent = inputNode?.content || extractNodeText(inputNode) || '';
                            const fixWord = rawContent.split('||')[0].trim();
                            items.push({
                                type: 'findwrong',
                                prompt: fullSentence,
                                anchorText: wrongWord,
                                wrongWord,
                                fixWord,
                                options: [],
                                correctTexts: [wrongWord, fixWord],
                                correctDisplay: `${wrongWord} ➔ ${fixWord}`
                            });
                        });
                        promptBuffer = [];
                        continue;
                    }

// Dạng 2 & Dạng 6: Điền từ (fillme-input) & Kéo thả câu vào đoạn văn (olm-input-text / dragtext)
                 const fillIndices = [];
                 children.forEach((c, idx) => {
                     if (c && ((c.type === 'fillme-input' && c.content !== undefined) || (c.type === 'olm-input-text' && c.name === 'dragtext' && c.content !== undefined))) {
                         fillIndices.push(idx);
                     }
                 });

                 if (fillIndices.length > 0) {
                     const fullSentence = extractNodeText(node).replace(/\s+/g, ' ').trim();
                     fillIndices.forEach((fIdx, slotOrder) => {
                         const fn = children[fIdx];
                         const isDragText = fn.type === 'olm-input-text' && fn.name === 'dragtext';
                         const primaryAns = String(fn.content).split('||')[0].trim();
                         let localAnchor = '';
                         for (let k = fIdx - 1; k >= 0; k--) {
                             const prevTxt = extractNodeText(children[k]).trim();
                             if (prevTxt.length > 2) {
                                 localAnchor = prevTxt;
                                 break;
                             }
                         }
                         if (!localAnchor) {
                             for (let k = fIdx + 1; k < children.length; k++) {
                                 const nextTxt = extractNodeText(children[k]).trim();
                                 if (nextTxt.length > 2) {
                                     localAnchor = nextTxt;
                                     break;
                                 }
                             }
                         }

                         items.push({
                             type: isDragText ? 'dragtext' : 'fill',
                             prompt: fullSentence,
                             anchorText: localAnchor,
                             slotOrder: isDragText ? dragSlotCounter++ : slotOrder,
                             options: [],
                             correctTexts: [primaryAns],
                             correctDisplay: primaryAns
                         });
                     });
                     promptBuffer = [];
                     continue;
                 }

                 const txt = extractNodeText(node).trim();
                 if (txt && !txt.startsWith('Hướng dẫn giải') && txt !== '\u200B') {
                     promptBuffer.push(txt);
                 }
                 continue;
             }

             // Dạng 5: Phân loại từ vào cột (olm-list với name === "group-list")
             if (node.type === 'olm-list' && node.name === 'group-list' && Array.isArray(node.children)) {
                 const currentPrompt = promptBuffer.join(' ') || 'Put the words into the correct columns';
                 promptBuffer = [];

                 const colTitles = [];
                 const wordsByPairId = new Map();

                 node.children.forEach((item, idx) => {
                     if (!Array.isArray(item.children)) return;
                     const titleNode = item.children.find(c => c.type === 'group-title');
                     const colItems = item.children.filter(c => c.type === 'position-column');
                     if (titleNode) {
                         colTitles.push({ idx, title: extractNodeText(titleNode).trim() });
                     }
                     colItems.forEach(c => {
                         const pid = c.pairID || `col_${idx}`;
                         const w = extractNodeText(c).trim();
                         if (!wordsByPairId.has(pid)) wordsByPairId.set(pid, []);
                         if (w && !wordsByPairId.get(pid).includes(w)) {
                             wordsByPairId.get(pid).push(w);
                         }
                     });
                 });

                 const pairLists = Array.from(wordsByPairId.values());
                 const groups = colTitles.map((ct, i) => ({
                     groupTitle: ct.title,
                     words: pairLists[i] || []
                 })).filter(g => g.words.length > 0);

                 if (groups.length > 0) {
                     const displayLines = groups.map(g => `[${g.groupTitle}]: ${g.words.join(', ')}`).join(' | ');
                     items.push({
                         type: 'grouplist',
                         prompt: currentPrompt,
                         groups,
                         options: groups.flatMap(g => g.words),
                         correctTexts: groups.flatMap(g => g.words),
                         correctDisplay: displayLines
                     });
                 }
                 continue;
             }

             // Dạng 7: Sắp xếp danh sách / hội thoại dọc (olm-list với name === "sort-list")
             if (node.type === 'olm-list' && node.name === 'sort-list' && Array.isArray(node.children)) {
                 const currentPrompt = promptBuffer.join(' ') || 'Sắp xếp thứ tự';
                 promptBuffer = [];
                 const lines = node.children.map(li => extractNodeText(li).trim()).filter(Boolean);
                 if (lines.length > 0) {
                     items.push({
                         type: 'sortlist',
                         prompt: currentPrompt,
                         lines,
                         options: lines,
                         correctTexts: lines,
                         correctDisplay: lines.map((l, idx) => `${idx + 1}. ${l}`).join(' | ')
                     });
                 }
                 continue;
             }

             // Dạng 1 (Trắc nghiệm) & Dạng 4 (Sắp xếp câu)
             if (node.type === 'olm-list' && Array.isArray(node.children)) {
                 const currentPrompt = promptBuffer.join(' ') || '';
                 promptBuffer = [];

                 if (node.children.length === 1) {
                     const rawOrderText = extractNodeText(node.children[0]).trim();
                     if (rawOrderText.includes('||')) {
                         const tokens = rawOrderText.split('||').map(t => t.trim()).filter(Boolean);
                         items.push({
                             type: 'order',
                             prompt: currentPrompt || 'Sắp xếp câu',
                             anchorText: tokens[0] || '',
                             tokens,
                             options: tokens,
                             correctTexts: tokens,
                             correctDisplay: tokens.join(' ')
                         });
                         continue;
                     }
                 }

                 const options = [];
                 const correctTexts = [];
                 const correctIndices = [];
                 node.children.forEach((opt, idx) => {
                     const label = String.fromCharCode(65 + idx);
                     const optText = extractNodeText(opt).trim();
                     options.push(`${label}. ${optText}`);
                     if (opt.correct === true || opt.correct == 1) {
                         correctTexts.push(optText);
                         correctIndices.push(idx);
                     }
                 });

                 if (correctTexts.length > 0) {
                     items.push({
                         type: 'choice',
                         prompt: currentPrompt || `Câu trắc nghiệm (${options.map(o => o.replace(/^[A-D]\.\s*/, '')).join(' / ')})`,
                         hasExplicitPrompt: currentPrompt.length >= 6,
                         anchorText: currentPrompt,
                         options,
                         correctTexts,
                         correctIndices,
                         correctDisplay: correctTexts.join(' | ')
                     });
                 }
                 continue;
             }
                if (Array.isArray(node.children)) walk(node.children);
            }
        }

        walk(rootNode.children);
        return items;
    }

    function smartClick(el) {
        if (!el) return;
        el.style.outline = '2px solid #f38ba8';
        el.style.outlineOffset = '2px';

        const rect = el.getBoundingClientRect();
        const clientX = rect.left + (rect.width || 10) / 2;
        const clientY = rect.top + (rect.height || 10) / 2;

        const opts = {
            bubbles: true,
            cancelable: true,
            composed: true,
            view: targetWin,
            clientX,
            clientY,
            button: 0,
            buttons: 1
        };

        try {
            el.dispatchEvent(new PointerEvent('pointerdown', opts));
            el.dispatchEvent(new MouseEvent('mousedown', opts));
            el.dispatchEvent(new PointerEvent('pointerup', opts));
            el.dispatchEvent(new MouseEvent('mouseup', opts));
            el.dispatchEvent(new MouseEvent('click', opts));
            if (typeof el.click === 'function') el.click();
        } catch (e) {}
    }

    function setInputValue(input, value) {
        if (!input) return;
        input.style.outline = '2px solid #a6e3a1';
        input.focus();
        const proto = input.tagName === 'TEXTAREA' ? targetWin.HTMLTextAreaElement.prototype : targetWin.HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        if (setter) {
            setter.call(input, value);
        } else {
            input.value = value;
        }
        input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
        input.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
        input.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, composed: true, key: 'Enter', keyCode: 13 }));
        input.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, composed: true, key: 'Enter', keyCode: 13 }));
        input.blur();
    }

// Chuẩn hóa không phân biệt khoảng trắng quanh thẻ <u>/<span>
    function compactNorm(str) {
        return normalizeText(str).replace(/\s+/g, '');
    }

    function collectCombinedScreenCorpus(deepNodes) {
        const corpus = [];
        if (document.body?.innerText) {
            corpus.push(compactNorm(document.body.innerText));
        }
        deepNodes.forEach(el => {
            const sh = el.shadowRoot || el._forcedShadow;
            if (sh) {
                const combined = compactNorm(sh.textContent || '');
                if (combined) corpus.push(combined);
            }
            if (el.classList?.contains('question-content') || el.classList?.contains('qselect') || el.tagName === 'P') {
                const t = compactNorm(el.innerText || el.textContent);
                if (t) corpus.push(t);
            }
        });
        return corpus;
    }

    function getActiveScreenQuestions() {
        const deepNodes = queryAllDeep(document.body);

        deepNodes.forEach(el => {
            if (el.json_question_init) {
                try {
                    const raw = typeof el.json_question_init === 'string'
                        ? origParse(el.json_question_init)
                        : el.json_question_init;
                    registerLexicalPayload(raw);
                } catch (e) {}
            }
        });

        const screenCorpus = collectCombinedScreenCorpus(deepNodes);
        const leafTexts = new Set(
            deepNodes
                .map(el => normalizeText(el.innerText || el.textContent))
                .filter(t => t.length > 0 && t.length < 300)
        );

        const matchedQuestions = [];
        const seenKeys = new Set();

        capturedBlocks.forEach(items => {
            items.forEach(q => {
                const uniqueKey = `${q.type}|${q.prompt}|${q.slotOrder || 0}|${q.correctDisplay}`;
                if (seenKeys.has(uniqueKey)) return;

                let isVisible = false;
                if (q.type === 'choice') {
                    const optMatches = q.options.filter(opt => {
                        const cleanOpt = normalizeText(opt);
                        return cleanOpt && (leafTexts.has(cleanOpt) || screenCorpus.some(sc => sc.includes(compactNorm(cleanOpt))));
                    }).length;
                    const promptSample = q.hasExplicitPrompt ? compactNorm(q.prompt).slice(0, 20) : '';
                    isVisible = optMatches >= 2 && (!promptSample || screenCorpus.some(sc => sc.includes(promptSample)));
                } else if (q.type === 'fill' && q.anchorText) {
                    const cleanAnchor = compactNorm(q.anchorText);
                    isVisible = cleanAnchor.length >= 2 && screenCorpus.some(sc => sc.includes(cleanAnchor));
                } else if (q.type === 'findwrong') {
                    const sentenceSample = compactNorm(q.prompt).slice(0, 18);
                    isVisible = sentenceSample.length >= 6 && screenCorpus.some(sc => sc.includes(sentenceSample));
                } else if (q.type === 'order') {
                    const matchedTokens = q.tokens.filter(tk => leafTexts.has(normalizeText(tk))).length;
                    isVisible = matchedTokens >= Math.min(3, q.tokens.length);
} else if (q.type === 'grouplist') {
                 const matchedTitles = q.groups.filter(g => leafTexts.has(normalizeText(g.groupTitle))).length;
                 isVisible = matchedTitles >= 2;
             } else if (q.type === 'dragtext') {
                 const ansNorm = compactNorm(q.correctTexts[0]);
                 isVisible = ansNorm.length >= 3 && screenCorpus.some(sc => sc.includes(ansNorm));
             } else if (q.type === 'sortlist') {
                 const matchedLines = q.lines.filter(l => leafTexts.has(normalizeText(l))).length;
                 isVisible = matchedLines >= Math.min(3, q.lines.length);
             }

             if (isVisible) {
                 seenKeys.add(uniqueKey);
                 matchedQuestions.push(q);
             }
         });
     });

     return matchedQuestions;
 }

 function findChoiceTarget(deepNodes, ansText, q, usedSet) {
     const targetNorm = normalizeText(ansText);
     const promptSample = q.hasExplicitPrompt ? compactNorm(q.prompt).slice(0, 20) : '';

     const qselects = deepNodes.filter(el => !usedSet.has(el) && el.classList?.contains('qselect'));
     for (const box of qselects) {
         const signEl = box.querySelector('.qsign') || box;
         const boxText = normalizeText(signEl.innerText || signEl.textContent);
         if (boxText === targetNorm) {
             if (promptSample.length >= 6) {
                 const rootNode = box.getRootNode();
                 const scopeText = compactNorm((rootNode?.textContent || '') + (rootNode?.host?.parentElement?.innerText || ''));
                 if (scopeText && !scopeText.includes(promptSample)) continue;
             }
             usedSet.add(box);
             return box.querySelector('.qiradio') || box;
         }
     }

     const containers = deepNodes.filter(el => {
         if (usedSet.has(el)) return false;
         return el.matches?.('label, li, [role="radio"], [role="option"], .choice-item, .answer-item') ||
                el.querySelector?.('.qiradio, input[type="radio"], input[type="checkbox"]');
     });

     for (const box of containers) {
         const boxText = normalizeText(box.innerText || box.textContent);
         if (boxText === targetNorm || (boxText.endsWith(targetNorm) && boxText.length <= targetNorm.length + 4)) {
             usedSet.add(box);
             return box.querySelector('.qiradio, input[type="radio"], input[type="checkbox"]') || box;
         }
     }

     return null;
 }

 async function solveGroupList(q, deepNodes) {
     for (const grp of q.groups) {
         const titleNorm = normalizeText(grp.groupTitle);

         for (const word of grp.words) {
             const wordNorm = normalizeText(word);
             const latestNodes = queryAllDeep(document.body);

             const dropUl = latestNodes.find(el =>
                 el.tagName === 'UL' &&
                 (el.classList?.contains('item-in') || el.classList?.contains('selectpoint')) &&
                 normalizeText(el.getAttribute('data-group') || '') === titleNorm
             );

             const dragItem = latestNodes.find(el =>
                 el.classList?.contains('drag-item') &&
                 !el.closest('ul.item-in') &&
                 normalizeText(el.innerText || el.textContent) === wordNorm
             );

             if (dropUl && dragItem) {
                 smartClick(dropUl);
                 await new Promise(r => setTimeout(r, 120));
                 smartClick(dragItem);
                 await new Promise(r => setTimeout(r, 150));
             }
         }
     }
 }

async function solveDragText(q, usedInputs) {
 const latestNodes = queryAllDeep(document.body);
 const targetClean = cleanForMatch(q.correctTexts[0]);

 // 1. Tìm tất cả các ô trống dropZones và sắp xếp theo vị trí từ trên xuống dưới
 const dropZones = latestNodes.filter(el => {
 if (el.closest('#olm-ans-panel')) return false;
 const isDrag = el.classList?.contains('dragtext') || el.getAttribute?.('name') === 'dragtext' || el.classList?.contains('dropzone') || el.classList?.contains('blank');
 return isDrag && (el.tagName === 'SPAN' || el.tagName === 'DIV');
 }).sort((a, b) => {
 const rA = a.getBoundingClientRect();
 const rB = b.getBoundingClientRect();
 return (Math.abs(rA.top - rB.top) > 6) ? (rA.top - rB.top) : (rA.left - rB.left);
 });

 // Chọn đúng ô trống theo số thứ tự của câu hỏi
 let targetZone = dropZones[q.slotOrder];
 if (!targetZone || usedInputs.has(targetZone)) {
 targetZone = dropZones.find(z => !usedInputs.has(z)) || dropZones[0];
 }
 if (!targetZone) return;

 // 2. Tìm thẻ chip chứa từ/câu cần kéo (ở khay bên dưới)
 const candidates = latestNodes.filter(el => {
 if (el.closest('#olm-ans-panel')) return false;
 if (dropZones.includes(el) || el.closest('.dragtext')) return false;
 const t = el.innerText || el.textContent || '';
 return cleanForMatch(t) === targetClean;
 });

 const dragItem = candidates.sort((a, b) => (a.innerText || '').length - (b.innerText || '').length)[0];
 if (!dragItem) return;

 usedInputs.add(targetZone);

 // Thao tác 1: Click ô trống trước -> Click từ tương ứng
 smartClick(targetZone);
 await new Promise(r => setTimeout(r, 130));
 smartClick(dragItem);
 await new Promise(r => setTimeout(r, 150));

 // Thao tác 2 (dự phòng): Click từ trước -> Click ô trống
 const zoneText = cleanForMatch(targetZone.innerText || targetZone.textContent || '');
 if (!zoneText.includes(targetClean.slice(0, 8))) {
 smartClick(dragItem);
 await new Promise(r => setTimeout(r, 130));
 smartClick(targetZone);
 await new Promise(r => setTimeout(r, 150));
 }

 // Thao tác 3 (dự phòng): Bắn Drag & Drop native HTML5
 try {
 const dt = new DataTransfer();
 dragItem.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, composed: true, dataTransfer: dt }));
 targetZone.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, composed: true, dataTransfer: dt }));
 targetZone.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, composed: true, dataTransfer: dt }));
 targetZone.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, composed: true, dataTransfer: dt }));
 dragItem.dispatchEvent(new DragEvent('dragend', { bubbles: true, cancelable: true, composed: true, dataTransfer: dt }));
 } catch (e) {}
 await new Promise(r => setTimeout(r, 100));
}
 async function solveSortList(q) {
     const latestNodes = queryAllDeep(document.body);
     const sortContainer = latestNodes.find(el => el.id === 'sort-list') || document.body;
     const listScope = queryAllDeep(sortContainer);

     const ulEl = listScope.find(el => el.tagName === 'UL' && el.querySelectorAll('li').length >= q.lines.length);
     if (!ulEl) return;

     for (let targetIdx = 0; targetIdx < q.lines.length; targetIdx++) {
         const expectedNorm = normalizeText(q.lines[targetIdx]);
         const currentLis = Array.from(ulEl.children).filter(el => el.tagName === 'LI');
         const currentIdx = currentLis.findIndex(li => normalizeText(li.innerText || li.textContent) === expectedNorm);

         if (currentIdx === -1 || currentIdx === targetIdx) continue;

         const movingLi = currentLis[currentIdx];
         const targetLi = currentLis[targetIdx];

         movingLi.scrollIntoView({ block: 'nearest' });
         await new Promise(r => setTimeout(r, 60));

         const startRect = movingLi.getBoundingClientRect();
         const endRect = targetLi.getBoundingClientRect();
         const startX = startRect.left + startRect.width / 2;
         const startY = startRect.top + startRect.height / 2;
         const endX = endRect.left + endRect.width / 2;
         const endY = endRect.top + 4;

         const baseOpts = { bubbles: true, cancelable: true, composed: true, view: targetWin, button: 0, buttons: 1 };

         // Giả lập kéo thả chuột + Pointer + Touch + HTML5 DragEvent từng bước (để jQuery UI Sortable & Lit đều nhận)
         movingLi.dispatchEvent(new PointerEvent('pointerdown', { ...baseOpts, clientX: startX, clientY: startY, pointerId: 1, pointerType: 'mouse' }));
         movingLi.dispatchEvent(new MouseEvent('mousedown', { ...baseOpts, clientX: startX, clientY: startY }));
         await new Promise(r => setTimeout(r, 60));

         // Di chuyển từng nấc nhỏ để kích hoạt ngưỡng distance của Sortable
         const steps = 6;
         for (let s = 1; s <= steps; s++) {
             const curX = startX + ((endX - startX) * s) / steps;
             const curY = startY + ((endY - startY) * s) / steps;
             document.dispatchEvent(new PointerEvent('pointermove', { ...baseOpts, clientX: curX, clientY: curY, pointerId: 1, pointerType: 'mouse' }));
             document.dispatchEvent(new MouseEvent('mousemove', { ...baseOpts, clientX: curX, clientY: curY }));
             await new Promise(r => setTimeout(r, 35));
         }

         document.dispatchEvent(new PointerEvent('pointerup', { ...baseOpts, buttons: 0, clientX: endX, clientY: endY, pointerId: 1, pointerType: 'mouse' }));
         document.dispatchEvent(new MouseEvent('mouseup', { ...baseOpts, buttons: 0, clientX: endX, clientY: endY }));
         movingLi.dispatchEvent(new MouseEvent('mouseup', { ...baseOpts, buttons: 0, clientX: endX, clientY: endY }));

         // Fallback thêm HTML5 Drag & Drop nếu danh sách dùng native draggable="true"
         try {
             const dt = new DataTransfer();
             dt.setData('text/plain', String(currentIdx));
             movingLi.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, composed: true, dataTransfer: dt }));
             targetLi.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, composed: true, dataTransfer: dt }));
             targetLi.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, composed: true, dataTransfer: dt }));
             targetLi.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, composed: true, dataTransfer: dt }));
             movingLi.dispatchEvent(new DragEvent('dragend', { bubbles: true, cancelable: true, composed: true, dataTransfer: dt }));
         } catch (e) {}

         await new Promise(r => setTimeout(r, 150));
     }
 }

 async function solveSingleQuestion(q, deepNodes = null, usedChoiceNodes = new Set(), usedInputs = new Set()) {
     if (!deepNodes) deepNodes = queryAllDeep(document.body);

     if (q.type === 'choice') {
         for (const ansText of q.correctTexts) {
             const target = findChoiceTarget(deepNodes, ansText, q, usedChoiceNodes);
             if (target) {
                 smartClick(target);
                 const row = target.closest?.('.qselect');
                 if (row && row !== target) smartClick(row);
                 await new Promise(r => setTimeout(r, 80));
             }
         }
     } else if (q.type === 'fill') {
         const visibleInputs = deepNodes.filter(el =>
             (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') &&
             !['radio', 'checkbox', 'hidden', 'button', 'submit'].includes((el.type || '').toLowerCase()) &&
             !el.closest('#report-error-modal, #modal-download-word')
         );
         const ans = q.correctTexts[0];
         let targetInput = null;
         if (q.anchorText) {
             const cleanAnchor = normalizeText(q.anchorText);
             targetInput = visibleInputs.find(inp => {
                 if (usedInputs.has(inp)) return false;
                 const rowText = normalizeText(inp.parentElement?.parentElement?.innerText || inp.parentElement?.innerText || '');
                 return rowText.includes(cleanAnchor);
             });
         }
         if (!targetInput) {
             targetInput = visibleInputs.find(inp => !usedInputs.has(inp)) || visibleInputs[q.slotOrder || 0];
         }
         if (targetInput) {
             usedInputs.add(targetInput);
             setInputValue(targetInput, ans);
         }
     } else if (q.type === 'findwrong') {
         const wrongNorm = normalizeText(q.wrongWord);
         const sentencePrefix = normalizeText(q.prompt).slice(0, 18);

         const wrongEl = deepNodes.find(el => {
             if (el.children.length > 2) return false;
             const txt = normalizeText(el.innerText || el.textContent);
             if (txt !== wrongNorm) return false;
             const parentTxt = normalizeText(el.parentElement?.innerText || '');
             return parentTxt.includes(sentencePrefix);
         });

         if (wrongEl) {
             smartClick(wrongEl);
             await new Promise(r => setTimeout(r, 250));

             const currentDeep = queryAllDeep(document.body);
             const activeInput = currentDeep.find(el =>
                 (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') &&
                 !['radio', 'checkbox', 'hidden'].includes((el.type || '').toLowerCase()) &&
                 !el.closest('#report-error-modal, #modal-download-word')
             );

             const cleanFix = q.fixWord === '∅' ? '' : q.fixWord;
             if (activeInput) {
                 setInputValue(activeInput, cleanFix);
             } else {
                 const fixOption = currentDeep.find(el => {
                     if (el.children.length > 2) return false;
                     const t = (el.innerText || el.textContent || '').trim();
                     return t === q.fixWord || (q.fixWord === '∅' && (t === '∅' || t.toLowerCase().includes('bỏ')));
                 });
                 if (fixOption) smartClick(fixOption);
             }
         }
     } else if (q.type === 'order') {
         const clickedChips = new Set();
         for (const token of q.tokens) {
             const targetNorm = normalizeText(token);
             const currentNodes = queryAllDeep(document.body).filter(el =>
                 el.classList?.contains('btn5') || el.children.length <= 2
             );

             const chip = currentNodes.find(el => {
                 if (clickedChips.has(el)) return false;
                 const val = el.getAttribute?.('data-value') || el.innerText || el.textContent;
                 return normalizeText(val) === targetNorm;
             });

             if (chip) {
                 clickedChips.add(chip);
                 smartClick(chip.querySelector('button') || chip);
                 await new Promise(r => setTimeout(r, 120));
             }
         }
     } else if (q.type === 'grouplist') {
         await solveGroupList(q, deepNodes);
     } else if (q.type === 'dragtext') {
         await solveDragText(q, usedInputs);
     } else if (q.type === 'sortlist') {
         await solveSortList(q);
     }
 }
    async function runAutoStep(advanceNext = true) {
        const deepNodes = queryAllDeep(document.body);

        const startBtn = deepNodes.find(el => el.matches?.('button.btn-start-exam') && el.offsetParent !== null);
        if (startBtn) {
            smartClick(startBtn);
            return;
        }

        const activeQuestions = getActiveScreenQuestions();
        renderPanel(activeQuestions);
        if (activeQuestions.length === 0) return;

        const usedChoiceNodes = new Set();
        const usedInputs = new Set();

        for (const q of activeQuestions) {
            await solveSingleQuestion(q, deepNodes, usedChoiceNodes, usedInputs);
        }

        if (advanceNext) {
            await new Promise(r => setTimeout(r, 500));
            const latestNodes = queryAllDeep(document.body);
            const nextBtn = latestNodes.find(el =>
                el.matches?.('button.btn-next-question, .btn-next-question') ||
                (el.tagName === 'BUTTON' && (el.innerText || '').trim().includes('Câu tiếp'))
            );

            if (nextBtn && !nextBtn.disabled) {
                smartClick(nextBtn);
            }
        }
    }

    function dumpCurrentUnknownFormat(btnEl) {
        const deepNodes = queryAllDeep(document.body);
        const litComponents = [];

        deepNodes.forEach(el => {
            const tag = el.tagName?.toLowerCase() || '';
            if (tag.includes('-')) {
                const sh = el.shadowRoot || el._forcedShadow;
                litComponents.push({
                    tag,
                    id: el.id || undefined,
                    json_question_init: el.json_question_init || undefined,
                    childOrders: el.childOrders || undefined,
                    shadowHTMLPreview: sh ? sh.innerHTML.replace(/\s+/g, ' ').slice(0, 1500) : 'NO_SHADOW'
                });
            }
        });

        const payload = {
            url: location.href,
            unknownNodeTypesDetected: Array.from(unknownNodeTypes),
            litComponentsOnScreen: litComponents,
            recentLexicalTrees: rawLexicalHistory.slice(-4)
        };

        copyToClipboard(JSON.stringify(payload, null, 2), btnEl, '📋 Copy Mã Dạng Mới');
    }

    function createUI() {
        if (!document.body || document.getElementById('olm-ans-panel')) return;
        if (window.self === window.top && document.querySelector('iframe[src*="olm.vn"]')) return;

        const panel = document.createElement('div');
        panel.id = 'olm-ans-panel';

        panel.innerHTML = `
            <style>
                #olm-ans-panel {
                    position: fixed; bottom: 16px; right: 16px; width: 440px; max-width: calc(100vw - 16px);
                    max-height: 76vh; display: flex; flex-direction: column; overflow: hidden; box-sizing: border-box;
                    background: #ffffff; color: #1e3a8a; border: 1px solid #dbeafe; border-radius: 18px;
                    box-shadow: 0 18px 45px rgba(30, 64, 175, 0.20), 0 3px 10px rgba(30, 64, 175, 0.08);
                    font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; font-size: 13px;
                    text-align: left; z-index: 999999;
                }
                #olm-ans-panel * { box-sizing: border-box; }
                #olm-ans-panel .olm-head {
                    padding: 11px 14px; background: linear-gradient(135deg, #3b82f6, #60a5fa); color: #ffffff;
                    display: flex; justify-content: space-between; align-items: center; gap: 8px;
                    cursor: grab; user-select: none; touch-action: none; flex-shrink: 0;
                }
                #olm-ans-panel.olm-dragging .olm-head { cursor: grabbing; }
                #olm-ans-panel .olm-title { font-weight: 700; font-size: 14px; }
                #olm-ans-panel .olm-count {
                    display: inline-block; margin-left: 6px; padding: 1px 9px; border-radius: 999px;
                    background: rgba(255, 255, 255, 0.25); font-size: 11px;
                }
                #olm-ans-panel .olm-actions {
                    display: grid; grid-template-columns: 1fr 1fr; gap: 6px; padding: 10px 12px;
                    background: #f5f9ff; border-bottom: 1px solid #e0edff; flex-shrink: 0;
                }
                #olm-ans-panel button {
                    margin: 0; background: #ffffff; color: #2563eb; border: 1px solid #cfe0fd; border-radius: 9px;
                    padding: 6px 10px; cursor: pointer; font: 600 11.5px/1.4 system-ui, sans-serif;
                    transition: background 0.15s, transform 0.1s, box-shadow 0.15s;
                }
                #olm-ans-panel button:hover { background: #e8f1ff; box-shadow: 0 2px 8px rgba(37, 99, 235, 0.15); }
                #olm-ans-panel button:active { transform: scale(0.97); }
                #olm-ans-panel button.olm-primary,
                #olm-ans-panel button.olm-on { background: #2563eb; color: #ffffff; border-color: #2563eb; }
                #olm-ans-panel #olm-toggle-btn {
                    background: rgba(255, 255, 255, 0.2); color: #ffffff; border-color: rgba(255, 255, 255, 0.4);
                }
                #olm-ans-body { padding: 10px 12px; overflow-y: auto; line-height: 1.5; min-height: 0; }
                #olm-ans-panel { transition: width 0.35s cubic-bezier(0.4, 0, 0.2, 1), border-radius 0.35s; }
                #olm-ans-panel .olm-actions {
                    max-height: 130px; overflow: hidden;
                    transition: max-height 0.3s ease, padding 0.3s ease, opacity 0.2s ease, transform 0.3s ease, visibility 0.3s;
                }
                #olm-ans-body {
                    max-height: 76vh;
                    transition: max-height 0.35s cubic-bezier(0.4, 0, 0.2, 1), padding 0.35s ease, opacity 0.2s ease, transform 0.35s ease, visibility 0.35s;
                }
                #olm-ans-panel.olm-collapsed { width: 250px; border-radius: 26px; }
                #olm-ans-panel.olm-collapsed .olm-actions,
                #olm-ans-panel.olm-collapsed #olm-ans-body {
                    max-height: 0; padding-top: 0; padding-bottom: 0; border-width: 0;
                    opacity: 0; transform: translateY(-8px); visibility: hidden;
                }
                @media (prefers-reduced-motion: reduce) { #olm-ans-panel, #olm-ans-panel * { transition: none !important; } }
                #olm-ans-panel .olm-card {
                    margin-bottom: 9px; padding: 10px 12px; background: #ffffff;
                    border: 1px solid #e0edff; border-radius: 12px; box-shadow: 0 2px 6px rgba(30, 64, 175, 0.06);
                }
                #olm-ans-panel .olm-card:hover { border-color: #93c5fd; }
                #olm-ans-panel button.olm-copied { background: #dcfce7; color: #166534; border-color: #86efac; }
            </style>
            <div class="olm-head" title="Giữ và kéo để di chuyển, nhấp đúp để về góc">
                <span class="olm-title">⠿ OLM<span class="olm-count"><span id="olm-q-count">0</span> ý</span></span>
                <button id="olm-toggle-btn">Thu gọn</button>
            </div>
            <div class="olm-actions">
                <button id="olm-solve-once-btn" class="olm-primary">Giải & Tiếp</button>
                <button id="olm-solve-here-btn" title="Điền trang hiện tại nhưng không bấm chuyển câu">Điền trang này</button>
                <button id="olm-auto-loop-btn">Auto: TẮT</button>
                <button id="olm-dump-new-btn" title="Copy cấu trúc JSON & DOM nếu câu này không giải được">📋 Copy Mã Dạng Mới</button>
            </div>
            <div id="olm-ans-body">
                <div style="color: #64748b; font-style: italic;">Đang nhận diện dạng bài trên màn hình...</div>
            </div>
        `;

        document.body.appendChild(panel);

        const body = document.getElementById('olm-ans-body');
        const head = panel.querySelector('.olm-head');
        const POS_KEY = 'olm-panel-pos';
        const toggleBtn = document.getElementById('olm-toggle-btn');
        const solveHereBtn = document.getElementById('olm-solve-here-btn');
        const solveOnceBtn = document.getElementById('olm-solve-once-btn');
        const autoLoopBtn = document.getElementById('olm-auto-loop-btn');
        const dumpNewBtn = document.getElementById('olm-dump-new-btn');
        let collapsed = false;

        toggleBtn.onclick = () => {
            collapsed = !collapsed;
            panel.classList.toggle('olm-collapsed', collapsed);
            toggleBtn.textContent = collapsed ? 'Mở rộng' : 'Thu gọn';
        };
        // Mở rộng xong thì kéo khung về lại trong màn hình
        panel.addEventListener('transitionend', (e) => {
            if (e.propertyName === 'max-height' || e.propertyName === 'width') keepInView();
        });

        makeDraggable();

        solveHereBtn.onclick = () => runAutoStep(false);
        solveOnceBtn.onclick = () => runAutoStep(true);
        dumpNewBtn.onclick = () => dumpCurrentUnknownFormat(dumpNewBtn);

        autoLoopBtn.onclick = () => {
            autoMode = !autoMode;
            autoLoopBtn.textContent = autoMode ? 'Auto: BẬT' : 'Auto: TẮT';
            autoLoopBtn.classList.toggle('olm-on', autoMode);
            if (autoMode) runAutoStep(true);
        };

        // Đặt khung tại (x, y) nhưng không cho vượt ra ngoài màn hình
        function moveTo(x, y) {
            const maxX = Math.max(0, window.innerWidth - panel.offsetWidth);
            const maxY = Math.max(0, window.innerHeight - panel.offsetHeight);
            panel.style.left = Math.min(Math.max(0, x), maxX) + 'px';
            panel.style.top = Math.min(Math.max(0, y), maxY) + 'px';
            panel.style.right = 'auto';
            panel.style.bottom = 'auto';
        }

        function keepInView() {
            if (!panel.style.left) return;
            moveTo(parseFloat(panel.style.left), parseFloat(panel.style.top));
        }

        function makeDraggable() {
            let offset = null;
            try {
                const saved = JSON.parse(localStorage.getItem(POS_KEY));
                if (saved) moveTo(saved.x, saved.y);
            } catch (e) {}

            head.addEventListener('pointerdown', (e) => {
                if (e.button !== 0 || e.target.closest('button')) return;
                const rect = panel.getBoundingClientRect();
                offset = { x: e.clientX - rect.left, y: e.clientY - rect.top };
                head.setPointerCapture(e.pointerId);
                panel.classList.add('olm-dragging');
                e.preventDefault();
            });
            head.addEventListener('pointermove', (e) => {
                if (offset) moveTo(e.clientX - offset.x, e.clientY - offset.y);
            });
            const stop = () => {
                if (!offset) return;
                offset = null;
                panel.classList.remove('olm-dragging');
                try {
                    const rect = panel.getBoundingClientRect();
                    localStorage.setItem(POS_KEY, JSON.stringify({ x: rect.left, y: rect.top }));
                } catch (e) {}
            };
            head.addEventListener('pointerup', stop);
            head.addEventListener('pointercancel', stop);
            head.addEventListener('dblclick', (e) => {
                if (e.target.closest('button')) return;
                panel.style.left = panel.style.top = panel.style.right = panel.style.bottom = '';
                try { localStorage.removeItem(POS_KEY); } catch (err) {}
            });
            window.addEventListener('resize', keepInView);
        }
    }

    const TYPE_BADGES = {
        choice: 'Trắc nghiệm',
        fill: 'Điền từ',
        findwrong: 'Sửa lỗi sai',
        order: 'Sắp xếp câu',
        grouplist: 'Phân loại cột',
        dragtext: 'Kéo thả đoạn văn',
        sortlist: 'Sắp xếp hội thoại'
    };

    function renderPanel(questionsToShow = null) {
        createUI();
        const body = document.getElementById('olm-ans-body');
        const countEl = document.getElementById('olm-q-count');
        if (!body || !countEl) return;

        const list = questionsToShow || getActiveScreenQuestions();
        countEl.textContent = list.length;

        if (list.length === 0) {
            const unknownNote = unknownNodeTypes.size > 0
                ? `<div style="color: #b45309; margin-top: 6px; font-size: 12px;">⚠ Node chưa hỗ trợ: <b>${Array.from(unknownNodeTypes).join(', ')}</b>.</div>`
                : '';
            body.innerHTML = `
                <div class="olm-card">
                    <div>Không khớp được đáp án tự động cho câu trên màn hình.</div>
                    ${unknownNote}
                    <button id="olm-inline-dump-btn" style="margin-top: 8px;">📋 Copy Mã JSON & DOM Câu Này</button>
                </div>
            `;
            const inlineDump = document.getElementById('olm-inline-dump-btn');
            if (inlineDump) inlineDump.onclick = () => dumpCurrentUnknownFormat(inlineDump);
            return;
        }

        const scrollPos = body.scrollTop;
        body.innerHTML = '';
        list.forEach((item, i) => {
            const label = TYPE_BADGES[item.type] || item.type;
            const card = document.createElement('div');
            card.className = 'olm-card';

            card.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; gap: 6px;">
                    <span style="font-weight: 700; color: #1d4ed8;">Ý ${i + 1} [${label}]</span>
                    <div style="display: flex; gap: 4px;">
                        <button class="olm-card-fill-btn">Điền ý này</button>
                        <button class="olm-card-copy-btn">Copy</button>
                    </div>
                </div>
                <div style="color: #475569; font-size: 12px; margin-bottom: 4px;">${item.prompt}</div>
                <div style="color: #1d4ed8; font-weight: 700;">✔ Đáp án: ${item.correctDisplay}</div>
            `;

            card.querySelector('.olm-card-fill-btn').onclick = () => solveSingleQuestion(item);
            card.querySelector('.olm-card-copy-btn').onclick = (e) => {
                copyToClipboard(item.correctDisplay, e.currentTarget, 'Copy');
            };

            body.appendChild(card);
        });
        body.scrollTop = scrollPos;
        // Khung cao thêm thì vẫn phải nằm trong màn hình
        const box = document.getElementById('olm-ans-panel');
        if (box.style.top) {
            box.style.top = Math.max(0, Math.min(parseFloat(box.style.top), window.innerHeight - box.offsetHeight)) + 'px';
        }
    }
    function registerLexicalPayload(result) {
        const roots = [];
        if (Array.isArray(result)) {
            result.forEach(item => {
                if (item?.root?.children) roots.push(item.root);
                else if (item?.children) roots.push(item);
            });
        } else if (result?.root?.children) {
            roots.push(result.root);
        }

        let added = false;
        roots.forEach(rootNode => {
            rawLexicalHistory.push(rootNode);
            if (rawLexicalHistory.length > 10) rawLexicalHistory.shift();

            const parsedItems = parseOlmLexicalTree(rootNode);
            if (parsedItems.length > 0) {
                const sig = JSON.stringify(parsedItems.map(x => `${x.type}:${x.correctDisplay}:${x.prompt.slice(0, 20)}`));
                if (!capturedBlocks.has(sig)) {
                    capturedBlocks.set(sig, parsedItems);
                    added = true;
                }
            }
        });
        return added;
    }

    const origParse = targetWin.JSON.parse;
    targetWin.JSON.parse = function (text, reviver) {
        const result = origParse.apply(this, arguments);
        try {
            if (registerLexicalPayload(result)) {
                setTimeout(() => renderPanel(), 300);
            }
        } catch (e) {}
        return result;
    };

    const observer = new MutationObserver(() => {
        clearTimeout(targetWin.__olmSyncTimer);
        targetWin.__olmSyncTimer = setTimeout(() => {
            renderPanel();
            if (autoMode) runAutoStep(true);
        }, 650);
    });

    function initObserver() {
        if (!document.body) return;
        createUI();
        observer.observe(document.body, { childList: true, subtree: true });
    }

if (document.readyState === 'loading') {
     window.addEventListener('DOMContentLoaded', initObserver);
 } else {
     initObserver();
 }
})();