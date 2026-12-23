import { bindCopyButtons } from '../lib/copy-button';

const bind = () => bindCopyButtons(document);

bind();
document.addEventListener('astro:page-load', bind);
