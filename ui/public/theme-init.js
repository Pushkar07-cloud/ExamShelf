try {
  if (localStorage.getItem('ymca-pyq-theme') === 'light') {
    document.documentElement.setAttribute('data-theme', 'light');
    var meta = document.getElementById('metaThemeColor');
    if (meta) meta.setAttribute('content', '#ededef');
  }
} catch (e) {}
