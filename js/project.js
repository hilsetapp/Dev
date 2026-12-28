(() => {
  const video = document.getElementById('projectVideo');
  if (video) {
    const play = () => {
      const result = video.play();
      if (result && typeof result.catch === 'function') result.catch(() => {});
    };
    video.addEventListener('canplay', play);
    video.addEventListener('loadeddata', play);
    play();
    const retry = () => play();
    window.addEventListener('pointerdown', retry, { once: true });
    window.addEventListener('keydown', retry, { once: true });
  }

  const gallery = document.getElementById('projectGallery');
  if (!gallery) return;
  const lightbox = document.createElement('div');
  lightbox.className = 'image-lightbox';
  lightbox.hidden = true;
  lightbox.innerHTML = '<button type="button" data-i18n-aria="closeScreenshot" aria-label="Закрыть полноэкранный скриншот">×</button><img alt="">';
  document.body.append(lightbox);
  window.HilsetI18n?.apply(document.documentElement.lang);
  const image = lightbox.querySelector('img');
  let lastTrigger = null;
  const close = () => {
    lightbox.hidden = true;
    image.removeAttribute('src');
    lastTrigger?.focus();
  };
  gallery.addEventListener('click', event => {
    const link = event.target.closest('.project-gallery__item');
    if (!link) return;
    event.preventDefault();
    const source = link.querySelector('img');
    lastTrigger = link;
    image.src = source.src;
    image.alt = source.alt;
    lightbox.hidden = false;
    lightbox.querySelector('button').focus();
    window.HilsetI18n?.init();
  });
  lightbox.addEventListener('click', event => {
    if (event.target === lightbox || event.target.closest('button')) close();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !lightbox.hidden) close();
  });
})();
