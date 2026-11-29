(() => {
  if (location.origin !== 'https://visualizing-my-number.visualizing.jp') return;
  const measurementId = 'G-9HTGX19L31';
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag('js', new Date());
  gtag('config', measurementId, { page_location: location.origin + location.pathname });

  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
  document.head.appendChild(tag);
})();
