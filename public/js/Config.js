try {
  const data = JSON.parse($response.body);

  if (Array.isArray(data.filters)) {
    const seen = new Set();

    data.filters = data.filters.filter(item => {
      if (!item || !item.id || seen.has(item.id)) {
        return false;
      }

      seen.add(item.id);
      return true;
    });
  }

  $done({ body: JSON.stringify(data) });
} catch (error) {
  $done({});
}
