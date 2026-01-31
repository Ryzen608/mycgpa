function addSemesterRow(sem='Semester', sgpa='', credits=''){
  const tbody = document.getElementById('sem-body');
  const tr = document.createElement('tr');
  tr.classList.add('fade-in');
  tr.innerHTML = `
    <td><input class="sem-name" value="${sem}"></td>
    <td><input class="sem-sgpa" type="number" step="0.01" min="0" max="10" value="${sgpa}"></td>
    <td><input class="sem-credits" type="number" step="0.5" min="0" value="${credits}"></td>
    <td><button class="remove">Remove</button></td>
  `;
  tbody.appendChild(tr);
  tr.querySelector('.remove').addEventListener('click', ()=>{
    tr.style.opacity='0'; tr.style.transform='translateX(8px)'; setTimeout(()=>tr.remove(),160);
  });
}

document.getElementById('add-sem').addEventListener('click', ()=>addSemesterRow());

document.getElementById('calc-sem').addEventListener('click', ()=>{
  const rows = Array.from(document.querySelectorAll('#sem-body tr'));
  const mode = document.getElementById('mode').value;
  const entries = rows.map(r=>({
    name: r.querySelector('.sem-name').value,
    sgpa: parseFloat(r.querySelector('.sem-sgpa').value || NaN),
    credits: parseFloat(r.querySelector('.sem-credits').value || NaN)
  }));

  const valid = entries.filter(e=>!isNaN(e.sgpa));
  const out = document.getElementById('sem-result');
  if(valid.length===0){ out.innerHTML='Please add at least one semester with a valid SGPA.'; return }

  if(mode==='simple'){
    const sum = valid.reduce((s,e)=>s+e.sgpa,0);
    const cgpa = sum / valid.length;
    out.innerHTML = `<div class="result-value">Current CGPA: <span>${cgpa.toFixed(2)}</span></div><div class="result-meta">Based on ${valid.length} semester(s) (simple average)</div>`;
  } else {
    // weighted: ignore entries without credits
    const withCredits = valid.filter(e=>!isNaN(e.credits) && e.credits>0);
    if(withCredits.length===0){ out.innerHTML = 'No credit values provided for weighted mode — provide credits or switch to simple average.'; return }
    const totalCredits = withCredits.reduce((s,e)=>s+e.credits,0);
    const totalPoints = withCredits.reduce((s,e)=>s+e.sgpa*e.credits,0);
    const cgpa = totalPoints / totalCredits;
    out.innerHTML = `<div class="result-value">Current CGPA: <span>${cgpa.toFixed(2)}</span></div><div class="result-meta">Weighted by credits (total credits: ${totalCredits})</div>`;
  }
});

// default rows for convenience
addSemesterRow('Sem 1', '9.10', '24');
addSemesterRow('Sem 2', '9.14', '24');
