// Scroll reveal for every .reveal element rendered by the section scripts.
const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('in')), { threshold: .12 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));
