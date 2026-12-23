interface CurrentSectionOptions {
  rootMargin: string;
  current: 'true' | 'location';
  clearOutside?: boolean;
}

export function sectionLinks(selector: string): Map<string, HTMLAnchorElement> {
  const links = [...document.querySelectorAll<HTMLAnchorElement>(selector)];
  return new Map(
    links
      .map((link) => [decodeURIComponent(link.hash.slice(1)), link] as const)
      .filter(([id]) => id !== '' && document.getElementById(id) !== null)
  );
}

export function trackCurrentSection(
  links: Map<string, HTMLAnchorElement>,
  { rootMargin, current, clearOutside = false }: CurrentSectionOptions
): IntersectionObserver | null {
  if (links.size === 0) return null;

  const markCurrent = (currentId: string) => {
    for (const [id, link] of links) {
      if (id === currentId) link.setAttribute('aria-current', current);
      else link.removeAttribute('aria-current');
    }
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (isIntersecting) markCurrent(target.id);
        else if (clearOutside) links.get(target.id)?.removeAttribute('aria-current');
      }
    },
    { rootMargin }
  );
  for (const id of links.keys()) {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  }
  return observer;
}
