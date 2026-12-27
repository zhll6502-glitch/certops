import { CERTIFICATIONS, CATEGORIES } from '../data/catalog.generated.js';
import { CONTENT_MANIFEST } from '../data/manifest.generated.js';
import { countByDifficulty } from '../lib/select.js';
import { icon, difficultyFilter, difficultyPill, escapeHtml, spinner } from './ui.js';
import { certIcon } from './brand.js';


/**
 * The bank loads one certification at a time and paginates, so it stays fast
 * whether the bank holds 47 questions or 2,500.
 */
export function renderBank(state, content) {
  const bank = state.bank;
  const cert = CERTIFICATIONS.find(c => c.id === bank.certId);


  const header = `
    <div class="bank-head">
      <div>
        <h1>${cert ? `${certIcon(cert, { size: 24 })} ` : ''}Question Bank</h1>
        <p class="panel-note">Search every scenario, answer, and explanation. Filter by certification, difficulty, and domain.</p>
      </div>
      <div class="bank-cert-select">
        <label for="bank-cert">Certification</label>
        <select id="bank-cert" class="bank-select" data-role="bank-cert" aria-label="Choose a certification">
          ${CATEGORIES.map(category => {
            const inCat = CERTIFICATIONS.filter(c => c.category === category && (CONTENT_MANIFEST[c.id]?.questions.total || 0) > 0);
            if (!inCat.length) return '';
            return `<optgroup label="${escapeHtml(category)}">${inCat.map(c => `
              <option value="${escapeHtml(c.id)}" ${bank.certId === c.id ? 'selected' : ''}>${escapeHtml(c.code)} — ${escapeHtml(c.title)} (${CONTENT_MANIFEST[c.id].questions.total})</option>
            `).join('')}</optgroup>`;
          }).join('')}
        </select>
      </div>
    </div>
  `;


  if (!content) return `<div class="bank-page">${header}${spinner(`Loading ${cert ? cert.code : ''} questions…`)}</div>`;


  const counts = countByDifficulty(content.questions);
  const filterCounts = { ...counts, mixed: content.questions.length };


  let items = content.questions;
  if (bank.difficulty !== 'mixed') items = items.filter(q => q.difficulty === bank.difficulty);
  if (bank.domainId) items = items.filter(q => q.domainId === bank.domainId);
  if (bank.search.trim()) {
    const needle = bank.search.trim().toLowerCase();
    items = items.filter(q =>
      [q.title, q.scenario, q.question, q.explanation, ...(q.options || []).map(option => option.text), ...(q.tags || [])]
        .join(' ').toLowerCase().includes(needle)
    );
  }


  const pages = Math.max(1, Math.ceil(items.length / bank.perPage));
  const page = Math.min(bank.page, pages - 1);
  const slice = items.slice(page * bank.perPage, page * bank.perPage + bank.perPage);


  return `
    <div class="bank-page">
      ${header}


      <div class="bank-filters">
        ${difficultyFilter(bank.difficulty, 'set-bank-difficulty', filterCounts, { includeAdaptive: false })}
        <input class="bank-search" type="search" placeholder="Search scenarios, services, explanations…"
               value="${escapeHtml(bank.search)}" data-role="bank-search" aria-label="Search the question bank">
