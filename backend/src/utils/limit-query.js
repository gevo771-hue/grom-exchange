/**
 * Wraps a query function so at most `max` of its queries run at the same time.
 *
 * Why (prod 16.12): the admin analytics and funnels reports each send ~25 queries at once. The pool allows 50
 * connections, so all of them start together, and Postgres shares the single vCPU with Node. While they run, the
 * site answers visitors up to ~1 s late. Running the report queries a couple at a time takes about as long in
 * total but leaves the CPU free between them, so visitors' requests are not held up.
 */
export function limitQuery(query, max = 2) {
  let active = 0;
  const waiting = [];

  function next() {
    while (active < max && waiting.length) {
      const job = waiting.shift();
      active++;
      Promise.resolve()
        .then(() => query(job.text, job.params))
        .then(job.resolve, job.reject)
        .finally(() => { active--; next(); });
    }
  }

  function limited(text, params) {
    return new Promise((resolve, reject) => {
      waiting.push({ text, params, resolve, reject });
      next();
    });
  }
  limited.stats = () => ({ active, waiting: waiting.length, max });
  return limited;
}
