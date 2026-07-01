/**
 * script.js - SPK Dashboard App dengan Fitur CRUD & State Management (Local Storage)
 */

// --- 1. DEFAULT DATA (Sesuai dengan Laporan PDF) ---
const DEFAULT_ALTERNATIF = [];

const DEFAULT_KRITERIA = [];

const DEFAULT_MATRIKS = {};

// --- 2. STATE MANAGEMENT ---
let state = {
    alternatif: [],
    kriteria: [],
    matriks: {}
};

// Menggunakan key baru agar me-reset data lama yang tidak sesuai PDF
const STORAGE_KEY = 'spk_data_v3'; 

function loadState() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
        state = JSON.parse(saved);
    } else {
        // Reset to default
        state = {
            alternatif: JSON.parse(JSON.stringify(DEFAULT_ALTERNATIF)),
            kriteria: JSON.parse(JSON.stringify(DEFAULT_KRITERIA)),
            matriks: JSON.parse(JSON.stringify(DEFAULT_MATRIKS))
        };
        saveState();
    }
}

function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function resetData() {
    if(confirm("Apakah Anda yakin ingin menghapus semua data Anda dan mereset ke data bawaan sistem?")) {
        localStorage.removeItem(STORAGE_KEY);
        location.reload();
    }
}

// --- 3. INIT & NAVIGATION ---
document.addEventListener('DOMContentLoaded', () => {
    loadState();
    setupNavigation();
    renderAll();
    
    const btnReset = document.getElementById('btnResetData');
    if(btnReset) btnReset.addEventListener('click', resetData);

    const btnJalankan = document.getElementById('btnJalankanSAW');
    if(btnJalankan) btnJalankan.addEventListener('click', runSAWAlgorithm);
});

function setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const sections = document.querySelectorAll('.page-section');
    const pageTitle = document.getElementById('pageTitle');
    const pageSubtitle = document.getElementById('pageSubtitle');

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            // Update active state di menu
            navItems.forEach(n => n.classList.remove('active'));
            item.classList.add('active');

            // Update topbar teks
            pageTitle.textContent = item.getAttribute('data-title');
            pageSubtitle.textContent = item.getAttribute('data-subtitle');

            // Sembunyikan semua section, tampilkan yang dituju
            const targetId = item.getAttribute('data-target');
            sections.forEach(sec => sec.classList.add('hidden'));
            document.getElementById(targetId).classList.remove('hidden');
        });
    });
}

function renderAll() {
    renderDashboardStats();
    renderTableKriteria();
    renderTableAlternatif();
    renderTableMatriks();
}

function renderDashboardStats() {
    document.getElementById('statAlternatif').textContent = state.alternatif.length;
    document.getElementById('statKriteria').textContent = state.kriteria.length;
    let totalBobot = state.kriteria.reduce((sum, k) => sum + parseFloat(k.bobot), 0);
    document.getElementById('statBobot').textContent = totalBobot.toFixed(2);
}

// --- 4. CRUD KRITERIA ---
function renderTableKriteria() {
    const tbody = document.querySelector('#tableKriteria tbody');
    tbody.innerHTML = '';
    let totalBobot = 0;

    state.kriteria.forEach(k => {
        totalBobot += parseFloat(k.bobot);
        const tr = document.createElement('tr');
        const badgeClass = k.jenis === 'Benefit' ? 'badge-benefit' : 'badge-cost';
        
        tr.innerHTML = `
            <td><span class="badge-kode">${k.id}</span></td>
            <td><strong>${k.nama}</strong></td>
            <td><span class="badge ${badgeClass}">${k.jenis}</span></td>
            <td>${parseFloat(k.bobot).toFixed(2)}</td>
            <td class="text-center">
                <button class="btn-icon edit" onclick="editKriteria('${k.id}')" title="Edit"><i class="fa-solid fa-pen"></i></button>
                <button class="btn-icon delete" onclick="deleteKriteria('${k.id}')" title="Hapus"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });
    
    const displayBobot = document.getElementById('totalBobotDisplay');
    displayBobot.textContent = totalBobot.toFixed(2);
    displayBobot.style.color = Math.abs(totalBobot - 1) < 0.01 ? 'var(--success)' : 'var(--danger)';
}

function openModalKriteria() {
    document.getElementById('modalKriteriaTitle').textContent = 'Tambah Kriteria Baru';
    document.getElementById('formKritId').value = '';
    
    // Auto Generate Code C(N)
    const nextNum = state.kriteria.length > 0 ? 
        Math.max(...state.kriteria.map(k => parseInt(k.id.replace('C','')))) + 1 : 1;
    
    document.getElementById('formKritKode').value = 'C' + nextNum;
    document.getElementById('formKritNama').value = '';
    document.getElementById('formKritJenis').value = 'Benefit';
    document.getElementById('formKritBobot').value = '';
    
    document.getElementById('modalKriteria').classList.remove('hidden');
}

function editKriteria(id) {
    const k = state.kriteria.find(x => x.id === id);
    if(!k) return;
    
    document.getElementById('modalKriteriaTitle').textContent = 'Edit Kriteria';
    document.getElementById('formKritId').value = k.id;
    document.getElementById('formKritKode').value = k.id;
    document.getElementById('formKritNama').value = k.nama;
    document.getElementById('formKritJenis').value = k.jenis;
    document.getElementById('formKritBobot').value = k.bobot;
    
    document.getElementById('modalKriteria').classList.remove('hidden');
}

function simpanKriteria() {
    const id = document.getElementById('formKritId').value;
    const kode = document.getElementById('formKritKode').value;
    const nama = document.getElementById('formKritNama').value;
    const jenis = document.getElementById('formKritJenis').value;
    const bobot = parseFloat(document.getElementById('formKritBobot').value);

    if(!nama || isNaN(bobot)) {
        alert("Nama dan Bobot harus diisi dengan benar!");
        return;
    }

    if(id) {
        // Update
        const idx = state.kriteria.findIndex(x => x.id === id);
        state.kriteria[idx] = { id, nama, jenis, bobot };
    } else {
        // Add
        state.kriteria.push({ id: kode, nama, jenis, bobot });
        // Tambahkan atribut 0 untuk kriteria baru di semua matriks alternatif
        state.alternatif.forEach(alt => {
            if(!state.matriks[alt.id]) state.matriks[alt.id] = {};
            state.matriks[alt.id][kode] = 0;
        });
    }

    saveState();
    renderAll();
    closeModal('modalKriteria');
}

function deleteKriteria(id) {
    if(confirm(`Yakin ingin menghapus kriteria ${id}? Data pada matriks juga akan terhapus.`)) {
        state.kriteria = state.kriteria.filter(k => k.id !== id);
        // Hapus dari matriks
        Object.keys(state.matriks).forEach(altId => {
            delete state.matriks[altId][id];
        });
        saveState();
        renderAll();
    }
}

// --- 5. CRUD ALTERNATIF ---
function renderTableAlternatif() {
    const tbody = document.querySelector('#tableAlternatif tbody');
    tbody.innerHTML = '';

    state.alternatif.forEach(alt => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><span class="badge-kode">${alt.id}</span></td>
            <td><strong>${alt.nama}</strong></td>
            <td class="text-center">
                <button class="btn-icon edit" onclick="editAlternatif('${alt.id}')" title="Edit"><i class="fa-solid fa-pen"></i></button>
                <button class="btn-icon delete" onclick="deleteAlternatif('${alt.id}')" title="Hapus"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function openModalAlternatif() {
    document.getElementById('modalAlternatifTitle').textContent = 'Tambah Kandidat / Alternatif';
    document.getElementById('formAltId').value = '';
    
    // Auto Generate Code A(N)
    const nextNum = state.alternatif.length > 0 ? 
        Math.max(...state.alternatif.map(a => parseInt(a.id.replace('A','')))) + 1 : 1;
    
    document.getElementById('formAltKode').value = 'A' + nextNum;
    document.getElementById('formAltNama').value = '';
    
    document.getElementById('modalAlternatif').classList.remove('hidden');
}

function editAlternatif(id) {
    const alt = state.alternatif.find(x => x.id === id);
    if(!alt) return;
    
    document.getElementById('modalAlternatifTitle').textContent = 'Edit Alternatif';
    document.getElementById('formAltId').value = alt.id;
    document.getElementById('formAltKode').value = alt.id;
    document.getElementById('formAltNama').value = alt.nama;
    
    document.getElementById('modalAlternatif').classList.remove('hidden');
}

function simpanAlternatif() {
    const id = document.getElementById('formAltId').value;
    const kode = document.getElementById('formAltKode').value;
    const nama = document.getElementById('formAltNama').value;

    if(!nama) {
        alert("Nama Alternatif harus diisi!");
        return;
    }

    if(id) {
        // Update
        const idx = state.alternatif.findIndex(x => x.id === id);
        state.alternatif[idx].nama = nama;
    } else {
        // Add
        state.alternatif.push({ id: kode, nama });
        // Inisialisasi matriks 0 untuk semua kriteria
        state.matriks[kode] = {};
        state.kriteria.forEach(k => {
            state.matriks[kode][k.id] = 0;
        });
    }

    saveState();
    renderAll();
    closeModal('modalAlternatif');
}

function deleteAlternatif(id) {
    if(confirm(`Yakin ingin menghapus alternatif ${id}? Semua nilai pada matriks juga akan hilang.`)) {
        state.alternatif = state.alternatif.filter(a => a.id !== id);
        delete state.matriks[id];
        saveState();
        renderAll();
    }
}

// --- Modals Utils ---
function closeModal(modalId) {
    document.getElementById(modalId).classList.add('hidden');
}

// --- 6. RENDER INPUT MATRIKS ---
function renderTableMatriks() {
    const thead = document.querySelector('#tableMatriks thead');
    const tbody = document.querySelector('#tableMatriks tbody');
    
    // Render Header
    let trHead = '<tr><th width="80">Alt</th>';
    state.kriteria.forEach(k => {
        trHead += `<th class="text-center" title="${k.nama}">${k.id} <br><small style="font-size:10px; opacity:0.7">${k.jenis}</small></th>`;
    });
    trHead += '</tr>';
    thead.innerHTML = trHead;

    // Render Body
    tbody.innerHTML = '';
    state.alternatif.forEach(alt => {
        const tr = document.createElement('tr');
        let tdHTML = `<td><span class="badge-kode" title="${alt.nama}">${alt.id}</span></td>`;
        
        state.kriteria.forEach(k => {
            // Pastikan data matriks terdefinisi
            if(!state.matriks[alt.id]) state.matriks[alt.id] = {};
            const val = state.matriks[alt.id][k.id] || 0;
            
            tdHTML += `
                <td class="text-center">
                    <input type="number" value="${val}" step="0.01" 
                           onchange="updateMatriksValue('${alt.id}', '${k.id}', this.value)">
                </td>
            `;
        });
        
        tr.innerHTML = tdHTML;
        tbody.appendChild(tr);
    });
}

function updateMatriksValue(altId, kritId, val) {
    state.matriks[altId][kritId] = parseFloat(val) || 0;
    saveState();
}


// --- 7. ALGORITMA SAW (MESIN PERHITUNGAN DINAMIS) ---
function runSAWAlgorithm() {
    // Validasi Dasar
    if(state.alternatif.length === 0 || state.kriteria.length === 0) {
        alert("Harap tambahkan minimal 1 Alternatif dan 1 Kriteria!");
        return;
    }
    
    const totalBobot = state.kriteria.reduce((sum, k) => sum + parseFloat(k.bobot), 0);
    if(Math.abs(totalBobot - 1) > 0.01) {
        alert("Peringatan: Total Bobot kriteria saat ini tidak sama dengan 1.00 (" + totalBobot.toFixed(2) + "). Harap perbaiki di menu Kriteria.");
        return;
    }

    // Mulai Kalkulasi
    // 1. Cari Min dan Max per Kriteria
    const minVals = {};
    const maxVals = {};
    
    state.kriteria.forEach(k => {
        minVals[k.id] = Infinity;
        maxVals[k.id] = -Infinity;
    });

    state.alternatif.forEach(alt => {
        state.kriteria.forEach(k => {
            const val = state.matriks[alt.id][k.id];
            if(val < minVals[k.id]) minVals[k.id] = val;
            if(val > maxVals[k.id]) maxVals[k.id] = val;
        });
    });

    // 2. Hitung Normalisasi (R)
    const matriksR = {};
    state.alternatif.forEach(alt => {
        matriksR[alt.id] = {};
        state.kriteria.forEach(k => {
            const val = state.matriks[alt.id][k.id];
            let n = 0;
            // Hindari bagi nol
            if(k.jenis === 'Benefit') {
                n = maxVals[k.id] === 0 ? 0 : (val / maxVals[k.id]);
            } else {
                n = val === 0 ? 0 : (minVals[k.id] / val);
            }
            matriksR[alt.id][k.id] = n;
        });
    });

    // Render Tabel R
    renderNormalisasi(matriksR);

    // 3. Hitung Preferensi Akhir (V)
    const hasilV = [];
    state.alternatif.forEach(alt => {
        let v = 0;
        state.kriteria.forEach(k => {
            v += matriksR[alt.id][k.id] * parseFloat(k.bobot);
        });
        hasilV.push({ id: alt.id, nama: alt.nama, nilai: v });
    });

    renderPreferensi(hasilV);

    // 4. Perangkingan
    const ranking = [...hasilV].sort((a, b) => b.nilai - a.nilai);
    renderRanking(ranking);

    // 5. Tampilkan Pemenang
    document.getElementById('winnerName').textContent = ranking[0].nama;
    document.getElementById('winnerScore').textContent = ranking[0].nilai.toFixed(5);

    // Tampilkan Container Hasil
    document.getElementById('hasilContainer').classList.remove('hidden');
    
    // Auto scroll
    setTimeout(() => {
        document.getElementById('hasilContainer').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
}

// Render Results Helpers
function renderNormalisasi(matriksR) {
    const thead = document.querySelector('#tableHasilNormalisasi thead');
    const tbody = document.querySelector('#tableHasilNormalisasi tbody');
    
    let trHead = '<tr><th>Alt</th>';
    state.kriteria.forEach(k => trHead += `<th>${k.id}</th>`);
    trHead += '</tr>';
    thead.innerHTML = trHead;

    tbody.innerHTML = '';
    state.alternatif.forEach(alt => {
        const tr = document.createElement('tr');
        let tdHTML = `<td><span class="badge-kode">${alt.id}</span></td>`;
        state.kriteria.forEach(k => {
            tdHTML += `<td>${matriksR[alt.id][k.id].toFixed(3)}</td>`;
        });
        tr.innerHTML = tdHTML;
        tbody.appendChild(tr);
    });
}

function renderPreferensi(hasilV) {
    const tbody = document.querySelector('#tableHasilPreferensi tbody');
    tbody.innerHTML = '';
    hasilV.forEach(item => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><span class="badge-kode">${item.id}</span></td>
            <td><strong>${item.nama}</strong></td>
            <td class="text-center text-primary fw-700">${item.nilai.toFixed(5)}</td>
        `;
        tbody.appendChild(tr);
    });
}

function renderRanking(ranking) {
    const tbody = document.querySelector('#tableHasilRanking tbody');
    tbody.innerHTML = '';
    ranking.forEach((item, index) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${index + 1}</strong></td>
            <td><strong>${item.nama}</strong></td>
            <td class="text-center fw-800">${item.nilai.toFixed(5)}</td>
        `;
        tbody.appendChild(tr);
    });
}
