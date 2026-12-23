let headingObserver: IntersectionObserver | null = null;

function collectLinks(): Map<string, HTMLAnchorElement> {
  const links = document.querySelectorAll<HTMLAnchorElement>("[data-toc] a[href^='#']");
  return new Map([...links].map((link) => [decodeURIComponent(link.hash.slice(1)), link]));
}

function markCurrent(links: Map<string, HTMLAnchorElement>, currentId: string) {
  for (const [id, link] of links) {
    if (id === currentId) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
}

function trackReadingPosition() {
  headingObserver?.disconnect();
  const links = collectLinks();
  if (links.size === 0) return;

  headingObserver = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (isIntersecting) markCurrent(links, target.id);
      }
    },
    { rootMargin: '0px 0px -70% 0px' }
  );
  for (const id of links.keys()) {
    const heading = document.getElementById(id);
    if (heading) headingObserver.observe(heading);
  }
}

trackReadingPosition();
document.addEventListener('astro:page-load', trackReadingPosition);
