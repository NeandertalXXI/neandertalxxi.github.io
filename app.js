'use strict';
const projects = [...document.querySelectorAll('.project')];
const buttons = [...document.querySelectorAll('.filter')];
const input = document.querySelector('#buscar');
let category = 'todos';
const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function filterProjects() {
  const q = normalize(input.value.trim());
  let count = 0;
  for (const project of projects) {
    const matchesCategory = category === 'todos' || project.dataset.category.split(' ').includes(category);
    const matchesText = normalize(project.dataset.name + ' ' + project.textContent).includes(q);
    project.hidden = !(matchesCategory && matchesText);
    if (!project.hidden) count++;
  }
  document.querySelector('#sin-resultados').hidden = count !== 0;
  document.querySelector('#resultados').textContent = count + (count === 1 ? ' aplicación encontrada' : ' aplicaciones encontradas');
}
for (const button of buttons) button.addEventListener('click', () => {
  category = button.dataset.filter;
  for (const b of buttons) {
    b.classList.toggle('active', b === button);
    b.setAttribute('aria-pressed', String(b === button));
  }
  filterProjects();
});
input.addEventListener('input', filterProjects);
