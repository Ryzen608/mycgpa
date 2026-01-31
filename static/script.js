function addRow(subject = '', grade = '', credits = '') {
  const tbody = document.getElementById('subjects-body');
  const tr = document.createElement('tr');
  tr.classList.add('fade-in');

  tr.innerHTML = `
    <td><input class="sub-name" placeholder="Subject name" value="${subject}"></td>
    <td>
      <select class="grade">
        <option value="">--</option>
        <option>S</option>
        <option>O</option>
        <option>A</option>
        <option>B</option>
        <option>C</option>
        <option>D</option>
        <option>E</option>
        <option>F</option>
      </select>
    </td>
    <td><input class="credits" type="number" step="0.5" min="0" value="${credits}"></td>
    <td><button class="remove">Remove</button></td>
  `;

  // Insert with a tiny animation
  tbody.appendChild(tr);
  requestAnimationFrame(() => tr.classList.remove('adding'));

  if (grade) {
    tr.querySelector('.grade').value = grade;
  }
  tr.querySelector('.remove').addEventListener('click', () => {
    tr.style.transition = 'opacity .18s ease, transform .18s ease';
    tr.style.opacity = '0';
    tr.style.transform = 'translateX(8px)';
    setTimeout(() => tr.remove(), 180);
  });
}

document.getElementById('add-subject').addEventListener('click', () => addRow());

document.getElementById('calc').addEventListener('click', async () => {
  const rows = Array.from(document.querySelectorAll('#subjects-body tr'));
  const subjects = rows.map(r => ({
    grade: r.querySelector('.grade').value,
    credits: parseFloat(r.querySelector('.credits').value || 0),
    name: r.querySelector('.sub-name').value
  }));

  const result = document.getElementById('result');
  result.innerHTML = 'Calculating...';
  try {
    const resp = await fetch('/api/calculate', {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({subjects})
    });
    const data = await resp.json();
    if (!resp.ok) {
      result.innerHTML = `<div class="error">Error: ${data.error || JSON.stringify(data)}</div>`;
    } else {
      result.innerHTML = `<div class="result-value">CGPA: <span>${data.cgpa}</span></div><div class="result-meta">Total credits: ${data.total_credits}</div>`;
    }
  } catch (err) {
    result.innerHTML = `<div class="error">Network or server error: ${err.message}</div>`;
  }
});

// Upload handling
const uploadForm = document.getElementById('upload-form');
uploadForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const fileInput = document.getElementById('file');
  if (!fileInput.files.length) return alert('Select a PDF file first');
  const fd = new FormData();
  fd.append('file', fileInput.files[0]);

  const area = document.getElementById('parsed-area');
  area.innerHTML = '<div class="muted">Parsing PDF — please wait...</div>';

  try {
    const res = await fetch('/api/upload', {method: 'POST', body: fd});
    const data = await res.json();
    area.innerHTML = '';
    if (!res.ok) {
      area.innerHTML = `<div class="error">Upload error: ${data.error || JSON.stringify(data)}</div>`;
      return;
    }
    if (data.parsed && data.parsed.length) {
      const table = document.createElement('table');
      table.className = 'smooth-table';
      table.innerHTML = '<thead><tr><th>Grade</th><th>Credits</th><th>Line</th><th></th></tr></thead>';
      const tb = document.createElement('tbody');
      data.parsed.forEach(p => {
        const tr = document.createElement('tr');
        tr.classList.add('fade-in');
        tr.innerHTML = `
          <td>${p.grade}</td>
          <td>${p.credits}</td>
          <td><small>${p.line}</small></td>
          <td><button class="use btn">Use</button></td>
        `;
        tr.querySelector('.use').addEventListener('click', () => {
          addRow('', p.grade, p.credits);
          area.innerHTML = '<div class="muted">Added parsed entry to manual list. You can add more or calculate.</div>';
        });
        tb.appendChild(tr);
      });
      table.appendChild(tb);
      area.appendChild(table);
      // show raw preview collapsed
      if (data.raw_text_preview) {
        const pre = document.createElement('pre');
        pre.textContent = data.raw_text_preview.slice(0, 1500);
        area.appendChild(pre);
      }
    } else {
      area.innerHTML = '<div class="muted">No parsed entries.</div>' + (data.raw_text_preview ? `<pre>${data.raw_text_preview.slice(0,1500)}</pre>` : '');
    }
  } catch (err) {
    area.innerHTML = `<div class="error">Upload failed: ${err.message}</div>`;
  }
});

// Add a few default rows on load
// Add a couple of friendly default rows
addRow('Mathematics', 'S', 3);
addRow('Physics', 'A', 3);
