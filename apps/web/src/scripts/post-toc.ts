import { sectionLinks, trackCurrentSection } from '../lib/current-section';

let headingObserver: IntersectionObserver | null = null;

function trackReadingPosition() {
  headingObserver?.disconnect();
  headingObserver = trackCurrentSection(sectionLinks("[data-toc] a[href^='#']"), {
    rootMargin: '0px 0px -70% 0px',
    current: 'true',
  });
}

trackReadingPosition();
document.addEventListener('astro:page-load', trackReadingPosition);
