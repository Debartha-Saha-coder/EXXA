/**
 * Layout Integrity & Overlap Audit Spec for EXXA.
 *
 * Checks across 5 viewports (360x640, 390x844, 768x1024, 1440x900, 1920x1080) on every route:
 *  (a) Any sibling elements marked [data-no-overlap] do not overlap each other's bounding box.
 *  (b) Text-bearing containers do not clip (scrollWidth <= clientWidth && scrollHeight <= clientHeight).
 *  (c) No horizontal page overflow (document.documentElement.scrollWidth <= window.innerWidth).
 *  (d) The first main content element sits cleanly below any visible top header/nav bar.
 *  (e) Cards sharing the same visual row have equal height (delta <= 2px).
 */

export const AUDIT_VIEWPORTS = [
  { name: 'mobile-sm', width: 360, height: 640 },
  { name: 'mobile-lg', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'desktop-xl', width: 1920, height: 1080 },
] as const;

export const BASE_ROUTES = [
  '/',
  '/desk',
  '/shield',
  '/portfolio',
  '/forecasts',
  '/explain',
  '/about',
  '/orb-lab',
] as const;

export const FULL_ROUTES = [
  '/',
  '/desk',
  '/debate',
  '/evidence',
  '/shield',
  '/shock',
  '/judge',
  '/portfolio',
  '/forecasts',
  '/explain',
  '/dashboard',
  '/about',
  '/sign-in',
  '/sign-up',
  '/forgot-password',
  '/profile',
  '/settings',
  '/orb-lab',
  '/styleguide',
  '/404',
] as const;

export interface LayoutFailure {
  route: string;
  viewport: string;
  rule: 'a-overlap' | 'b-text-clip' | 'c-horizontal-overflow' | 'd-under-topbar' | 'e-row-height-mismatch';
  detail: string;
}

export interface PageAuditOutput {
  failures: Omit<LayoutFailure, 'route' | 'viewport'>[];
}

/**
 * Pure browser-context DOM geometry check. Invoked inside `page.evaluate(...)`.
 */
export function evaluatePageLayoutGeometry(): PageAuditOutput {
  const failures: Omit<LayoutFailure, 'route' | 'viewport'>[] = [];
  const vw = window.innerWidth;

  const isVisible = (el: Element): el is HTMLElement => {
    if (!(el instanceof HTMLElement)) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
      return false;
    }
    if (el.classList.contains('sr-only')) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0.5 && r.height > 0.5;
  };

  const describeEl = (el: Element): string => {
    const tag = el.tagName.toLowerCase();
    const id = el.id ? `#${el.id}` : '';
    const text = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 36);
    return `${tag}${id}${text ? `("${text}")` : ''}`;
  };

  // (c) Document horizontal overflow
  const docOverflow = document.documentElement.scrollWidth - vw;
  if (docOverflow > 1) {
    failures.push({
      rule: 'c-horizontal-overflow',
      detail: `document.scrollWidth (${document.documentElement.scrollWidth}) > innerWidth (${vw}) by ${docOverflow}px`,
    });
  }

  // (d) First content element below fixed/sticky top bar
  const topBars = Array.from(document.querySelectorAll('header, [data-topbar="true"]')).filter(
    (el) => {
      if (!isVisible(el)) return false;
      const rect = el.getBoundingClientRect();
      return rect.top < 120 && rect.height > 20;
    }
  );
  const topBarBottom = topBars.reduce((max, el) => Math.max(max, el.getBoundingClientRect().bottom), 0);
  const mainEl = document.querySelector('main');
  if (mainEl && topBarBottom > 0) {
    // Check the first visible heading or card or paragraph inside main
    const firstContent = Array.from(
      mainEl.querySelectorAll('h1, h2, form, section, [data-first-content]')
    ).find((el) => isVisible(el));
    if (firstContent) {
      const firstRect = firstContent.getBoundingClientRect();
      if (firstRect.top < topBarBottom - 2) {
        failures.push({
          rule: 'd-under-topbar',
          detail: `First content ${describeEl(firstContent)} top=${firstRect.top.toFixed(1)}px < topBarBottom=${topBarBottom.toFixed(1)}px`,
        });
      }
    }
  }

  // (a) [data-no-overlap] elements must not overlap siblings or other [data-no-overlap] items
  const noOverlapEls = Array.from(document.querySelectorAll('[data-no-overlap]')).filter(isVisible);
  for (let i = 0; i < noOverlapEls.length; i++) {
    const a = noOverlapEls[i]!;
    const ra = a.getBoundingClientRect();
    for (let j = i + 1; j < noOverlapEls.length; j++) {
      const b = noOverlapEls[j]!;
      // Skip ancestor/descendant relationships
      if (a.contains(b) || b.contains(a)) continue;
      const rb = b.getBoundingClientRect();
      const overlapX = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
      const overlapY = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
      if (overlapX > 2 && overlapY > 2) {
        failures.push({
          rule: 'a-overlap',
          detail: `${describeEl(a)} overlaps ${describeEl(b)} by ${overlapX.toFixed(1)}x${overlapY.toFixed(1)}px`,
        });
      }
    }
  }

  // Check top-level sections/containers inside main for accidental negative-margin / absolute overlap
  if (mainEl) {
    const sections = Array.from(mainEl.querySelectorAll('section, [data-section]')).filter(isVisible);
    for (let i = 0; i < sections.length; i++) {
      const a = sections[i]!;
      const ra = a.getBoundingClientRect();
      for (let j = i + 1; j < sections.length; j++) {
        const b = sections[j]!;
        if (a.contains(b) || b.contains(a)) continue;
        const rb = b.getBoundingClientRect();
        const ox = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
        const oy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
        if (ox > 2 && oy > 2) {
          failures.push({
            rule: 'a-overlap',
            detail: `Section ${describeEl(a)} overlaps ${describeEl(b)} by ${ox.toFixed(1)}x${oy.toFixed(1)}px`,
          });
        }
      }
    }
  }

  // Also explicitly check direct children inside .exxa-marquee / market strips or flex/grid containers for collisions
  document.querySelectorAll('[data-check-siblings]').forEach((container) => {
    const kids = Array.from(container.children).filter(isVisible);
    for (let i = 0; i < kids.length; i++) {
      const a = kids[i]!;
      const ra = a.getBoundingClientRect();
      for (let j = i + 1; j < kids.length; j++) {
        const b = kids[j]!;
        const rb = b.getBoundingClientRect();
        const ox = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
        const oy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
        if (ox > 2 && oy > 2) {
          failures.push({
            rule: 'a-overlap',
            detail: `Sibling ${describeEl(a)} overlaps ${describeEl(b)} inside ${describeEl(container)}`,
          });
        }
      }
    }
  });

  // (b) Text-bearing containers must not clip scrollWidth > clientWidth or scrollHeight > clientHeight
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const checkedContainers = new Set<HTMLElement>();
  let node: Node | null;
  while ((node = walker.nextNode())) {
    if (!node.textContent || !node.textContent.trim()) continue;
    const parent = node.parentElement;
    if (!parent || checkedContainers.has(parent) || !isVisible(parent)) continue;
    checkedContainers.add(parent);
    const tag = parent.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'OPTION' || tag === 'SCRIPT' || tag === 'STYLE') {
      continue;
    }
    const style = window.getComputedStyle(parent);
    if (style.overflowX === 'auto' || style.overflowX === 'scroll' || style.overflowY === 'auto' || style.overflowY === 'scroll') {
      continue;
    }
    if (parent.closest('.exxa-marquee-track') || parent.closest('[data-marquee]')) {
      continue;
    }
    // Check explicit width or height clip
    const wDiff = parent.scrollWidth - parent.clientWidth;
    const hDiff = parent.scrollHeight - parent.clientHeight;
    const allowsTruncate = parent.dataset.allowTruncate === 'true' && style.textOverflow === 'ellipsis';
    if ((!allowsTruncate && wDiff > 2) || hDiff > 2) {
      failures.push({
        rule: 'b-text-clip',
        detail: `${describeEl(parent)} clips content: scroll=${parent.scrollWidth}x${parent.scrollHeight} vs client=${parent.clientWidth}x${parent.clientHeight}`,
      });
    }
  }

  // (e) Row sibling card height equality
  const rowContainers = Array.from(document.querySelectorAll('[data-card-row], section.grid, .grid'));
  rowContainers.forEach((container) => {
    const cards = Array.from(container.children).filter(
      (el): el is HTMLElement =>
        isVisible(el) &&
        (el.classList.contains('glass') || el.classList.contains('glass-solid') || el.hasAttribute('data-card'))
    );
    if (cards.length < 2) return;
    // Group cards sharing roughly the same top Y (within 4px)
    const rows = new Map<number, HTMLElement[]>();
    cards.forEach((card) => {
      const top = Math.round(card.getBoundingClientRect().top / 6) * 6;
      const group = rows.get(top) ?? [];
      group.push(card);
      rows.set(top, group);
    });
    rows.forEach((rowCards) => {
      if (rowCards.length < 2) return;
      const heights = rowCards.map((c) => c.getBoundingClientRect().height);
      const minH = Math.min(...heights);
      const maxH = Math.max(...heights);
      if (maxH - minH > 2) {
        failures.push({
          rule: 'e-row-height-mismatch',
          detail: `Row cards differ in height (${minH.toFixed(1)}px .. ${maxH.toFixed(1)}px) in ${describeEl(container)}`,
        });
      }
    });
  });

  return { failures };
}
