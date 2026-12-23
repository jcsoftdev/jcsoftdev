import { sectionLinks, trackCurrentSection } from '../lib/current-section';

let sectionObserver: IntersectionObserver | null = null;

function startSiteNav() {
  sectionObserver?.disconnect();
  sectionObserver = trackCurrentSection(sectionLinks('#site-nav a'), {
    rootMargin: '-45% 0px -55% 0px',
    current: 'location',
    clearOutside: true,
  });

  const menu = document.getElementById('site-nav');
  menu?.addEventListener('click', ({ target }) => {
    if (target instanceof Element && target.closest('a')) menu.hidePopover();
  });
}

document.addEventListener('astro:page-load', startSiteNav);
