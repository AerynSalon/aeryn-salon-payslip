// AerynSalon Payslip - Offline v2 (no external API)
const el = (id) => document.getElementById(id);
const bindEls = () => ({
  empName: document.querySelectorAll('[data-bind="empName"]'),
  empRole: document.querySelectorAll('[data-bind="empRole"]'),
  empId: document.querySelectorAll('[data-bind="empId"]'),
  periodText: document.querySelectorAll('[data-bind="periodText"]'),
  printDate: document.querySelectorAll('[data-bind="printDate"]'),
  incomeTotal: document.querySelectorAll('[data-bind="incomeTotal"]'),
  deductionTotal: document.querySelectorAll('[data-bind="deductionTotal"]'),
  netPay: document.querySelectorAll('[data-bind="netPay"]'),
  notes: document.querySelectorAll('[data-bind="notes"]'),
});
const rupiah = (v) => (isNaN(v)?0:v).toLocaleString('id-ID');

function monthIdToText(monthId){
  if(!monthId) return '—';
  const [y, m] = monthId.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  const intl = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' });
  return intl.format(d);
}

function collectForm(){
  return {
    empName: el('empName').value.trim(),
    empRole: el('empRole').value.trim(),
    empId: el('empId').value.trim(),
    period: el('period').value,
    base: Number(el('base').value || 0),
    allowance: Number(el('allowance').value || 0),
    overtime: Number(el('overtime').value || 0),
    bonus: Number(el('bonus').value || 0),
    deduction: Number(el('deduction').value || 0),
    notes: el('notes').value.trim(),
  };
}

function renderSlip(data){
  const binds = bindEls();
  const tbody = document.getElementById('tbodyComponents');
  tbody.innerHTML = '';

  const rows = [
    ['Gaji Pokok', data.base],
    ['Tunjangan', data.allowance],
    ['Lembur', data.overtime],
    ['Bonus', data.bonus],
    ['Potongan (-)', -Math.abs(data.deduction)]
  ];

  let incomeTotal = data.base + data.allowance + data.overtime + data.bonus;
  let deductionTotal = Math.abs(data.deduction);
  let net = incomeTotal - deductionTotal;

  rows.forEach(([label, amount]) => {
    if(amount === 0) return;
    const tr = document.createElement('tr');
    const td1 = document.createElement('td');
    const td2 = document.createElement('td');
    td2.className = 'align-right';
    td1.textContent = label;
    td2.textContent = rupiah(amount);
    tr.appendChild(td1); tr.appendChild(td2);
    tbody.appendChild(tr);
  });

  const assign = (nodes, text) => nodes.forEach(n => n.textContent = text);

  assign(binds.empName, data.empName || '—');
  assign(binds.empRole, data.empRole || '—');
  assign(binds.empId, data.empId || '—');
  assign(binds.periodText, monthIdToText(data.period));
  assign(binds.printDate, new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium', timeStyle: 'short'
  }).format(new Date()));
  assign(binds.incomeTotal, rupiah(incomeTotal));
  assign(binds.deductionTotal, rupiah(deductionTotal));
  assign(binds.netPay, rupiah(net));
  assign(binds.notes, data.notes ? `Catatan: ${data.notes}` : 'Catatan: —');

  localStorage.setItem('aeryn_payslip_last', JSON.stringify(data));
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('year').textContent = String(new Date().getFullYear());

  const last = localStorage.getItem('aeryn_payslip_last');
  if(last){
    try{
      const data = JSON.parse(last);
      ['empName','empRole','empId','period','base','allowance','overtime','bonus','deduction','notes'].forEach(k=>{
        if(el(k) && data[k] !== undefined) el(k).value = data[k];
      });
      renderSlip(collectForm());
    }catch(e){}
  }

  el('btnCalculate').addEventListener('click', () => renderSlip(collectForm()));
  el('btnPrint').addEventListener('click', () => window.print());
  el('btnReset').addEventListener('click', () => {
    document.querySelectorAll('input').forEach(i => {
      if(i.type === 'number') i.value = 0;
      else i.value = '';
    });
    localStorage.removeItem('aeryn_payslip_last');
    document.getElementById('tbodyComponents').innerHTML = '';
    renderSlip(collectForm());
  });

  el('btnExportJSON').addEventListener('click', () => {
    const data = collectForm();
    const blob = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `payslip-${(data.empName||'karyawan').replace(/\s+/g,'_')}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  document.querySelector('.file-label').addEventListener('click', () => el('fileImport').click());
  el('fileImport').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if(!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try{
        const data = JSON.parse(reader.result);
        ['empName','empRole','empId','period','base','allowance','overtime','bonus','deduction','notes'].forEach(k=>{
          if(el(k) && data[k] !== undefined) el(k).value = data[k];
        });
        renderSlip(collectForm());
      }catch(err){ alert('File JSON tidak valid.'); }
    };
    reader.readAsText(file);
  });
});
