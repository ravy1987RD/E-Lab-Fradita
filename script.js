// PENTING: GANTI DENGAN URL API ANDA YANG TELAH DI-DEPLOY!
const API_URL = 'https://script.google.com/macros/s/AKfycbwwZBdeHdGg17WBmCU595zJp2Tjbf5hju63Vt8r4kUOuRrFcmENOGjc6BPVPK-N14f4/exec';

// -- DEKLARASI ELEMEN DOM --
const loginWrapper = document.getElementById('login-wrapper');
const appWrapper = document.getElementById('app-wrapper');
const formLogin = document.getElementById('form-login');
const loginError = document.getElementById('login-error');
const userDisplayName = document.getElementById('user-display-name');
const logoutButton = document.getElementById('logout-button');

// -- EVENT LISTENERS UTAMA --
document.addEventListener('DOMContentLoaded', checkLoginStatus);
if (formLogin) { formLogin.addEventListener('submit', handleLoginAttempt); }
if (logoutButton) { logoutButton.addEventListener('click', handleLogout); }

// -- FUNGSI AUTENTIKASI & TAMPILAN DASAR --
function checkLoginStatus() { const user = sessionStorage.getItem('loggedInUser'); if (user) showMainApp(JSON.parse(user)); else showLoginPage(); }
async function handleLoginAttempt(e) { e.preventDefault(); loginError.textContent = ''; const credentials = { username: formLogin.username.value, password: formLogin.password.value }; const result = await postData('login', credentials); if (result?.status === 'sukses') { sessionStorage.setItem('loggedInUser', JSON.stringify(result.user)); showMainApp(result.user); } else { loginError.textContent = result?.message || 'Terjadi kesalahan koneksi.'; } }
function handleLogout() { sessionStorage.removeItem('loggedInUser'); location.reload(); }
function showLoginPage() { loginWrapper.style.display = 'flex'; appWrapper.style.display = 'none'; }
function showMainApp(user) {
    loginWrapper.style.display = 'none';
    appWrapper.style.display = 'block';
    userDisplayName.textContent = user.NamaLengkap;
    
    document.querySelectorAll('.nav-link').forEach(link => {
        const isAdminOnly = link.classList.contains('admin-only');
        const isUserOnly = link.classList.contains('user-only');
        link.classList.remove('visible'); 
        if (isAdminOnly && user.Role === 'Admin') link.classList.add('visible');
        else if (isUserOnly && user.Role !== 'Admin') link.classList.add('visible');
        else if (!isAdminOnly && !isUserOnly) link.classList.add('visible');
    });
    
    document.querySelectorAll('.admin-only').forEach(el => el.style.display = user.Role === 'Admin' ? '' : 'none');
    document.querySelectorAll('.user-only').forEach(el => el.style.display = user.Role !== 'Admin' ? '' : 'none');


    initializeAppLogic(user);
}

// -- LOGIKA UTAMA APLIKASI --
function initializeAppLogic(loggedInUser) {
    const navLinks = document.querySelectorAll('.nav-link');
    const pages = document.querySelectorAll('.page');
    const formTambahAlat = document.getElementById('form-tambah-alat');
    const selectAlatPinjam = document.getElementById('select-alat-pinjam');
    const btnAddToCart = document.getElementById('btn-add-to-cart');
    const cartTableBody = document.querySelector('#tabel-keranjang-pinjam tbody');
    const btnSubmitPeminjaman = document.getElementById('btn-submit-peminjaman');
    let peminjamanCart = [];
    const formTambahUser = document.getElementById('form-tambah-user');
    const tabelUsersBody = document.querySelector('#tabel-users tbody');
    const limitUserSelect = document.getElementById('limit-user');
    const activityFeedContainer = document.getElementById('activity-feed');
    const tabelPeminjamanUserBody = document.querySelector('#tabel-peminjaman-user tbody');
    const inputNamaPeminjam = document.getElementById('peminjam-nama');
    const downloadTemplateBtn = document.getElementById('download-template-button');
    const uploadExcelBtn = document.getElementById('upload-excel-button');
    const uploadExcelInput = document.getElementById('upload-excel-input');
    const downloadUserTemplateBtn = document.getElementById('download-user-template-button');
    const uploadUserExcelBtn = document.getElementById('upload-user-excel-button');
    const uploadUserExcelInput = document.getElementById('upload-user-excel-input');
    const tabelStokAlatBody = document.querySelector('#tabel-stok-alat tbody');
    const limitAlatSelect = document.getElementById('limit-alat');
    const searchAlatInput = document.getElementById('search-alat-input');
    const tabelPeminjamanAdminBody = document.querySelector('#tabel-peminjaman-admin tbody');
    const limitPeminjamanSelect = document.getElementById('limit-peminjaman');
    const searchPeminjamanInput = document.getElementById('search-peminjaman-input');
    const filterAlat = document.getElementById('filter-alat');
    const filterStatus = document.getElementById('filter-status');
    const filterUser = document.getElementById('filter-user');
    const filterBulan = document.getElementById('filter-bulan');
    const resetFilterBtn = document.getElementById('reset-filter-btn');
    const selectAllCheckbox = document.getElementById('select-all-checkbox');
    const printSelectedBtn = document.getElementById('print-selected-btn');
    const printTableBtn = document.getElementById('print-table-btn');
    const peminjamanPaginationInfo = document.getElementById('peminjaman-pagination-info');
    const prevPageBtn = document.getElementById('prev-page-btn');
    const nextPageBtn = document.getElementById('next-page-btn');
    const limitRiwayatUserSelect = document.getElementById('limit-riwayat-user');
    const printRiwayatUserBtn = document.getElementById('print-riwayat-user-btn');

    let dataAlatGlobal = [];
    let dataUsersGlobal = [];
    let dataPeminjamanGlobal = [];
    let alatChartInstance = null;
    let currentPagePeminjaman = 1;

    if (inputNamaPeminjam) inputNamaPeminjam.value = loggedInUser.NamaLengkap;

    navLinks.forEach(link => { link.addEventListener('click', (e) => { e.preventDefault(); const pageId = link.dataset.page; if (!pageId) return; pages.forEach(p => p.classList.remove('active')); document.getElementById(pageId).classList.add('active'); navLinks.forEach(n => n.classList.remove('active')); link.classList.add('active'); if(pageId === 'peminjaman') { peminjamanCart = []; renderCart(); } }); });

    async function initializeData() { try { showLoading(true); await Promise.all([loadDataAlat(), loadDataUsers(), loadDataPeminjaman()]); renderDashboard(); renderActivityFeed(); populateFilters(); } catch (error) { alert('Gagal memuat data awal: ' + error); } finally { showLoading(false); } }
    async function loadDataAlat() { const data = await fetchData('getAlat'); if (data) { dataAlatGlobal = data.reverse(); renderTabelAlat(); renderSelectAlat(); } }
    async function loadDataUsers() { const data = await fetchData('getUsers'); if (data) { dataUsersGlobal = data.reverse(); renderTabelUsers(); } }
    async function loadDataPeminjaman() { const url = `?op=getPeminjaman&role=${loggedInUser.Role}&name=${encodeURIComponent(loggedInUser.NamaLengkap)}`; const data = await fetchData(url, true); if (data) { dataPeminjamanGlobal = data.reverse(); if(loggedInUser.Role === 'Admin') applyAndRenderFilters(); else renderTabelPeminjamanUser(); } }

    function renderTabelAlat() {
        const searchTerm = searchAlatInput.value.toLowerCase();
        let filteredData = dataAlatGlobal.filter(item =>
            (item.NamaAlat || '').toLowerCase().includes(searchTerm) ||
            (item.KodeAlat || '').toLowerCase().includes(searchTerm)
        );
        tabelStokAlatBody.innerHTML = '';
        const limit = parseInt(limitAlatSelect.value);
        const dataToRender = limit === -1 ? filteredData : filteredData.slice(0, limit);
        if (dataToRender.length === 0) { tabelStokAlatBody.innerHTML = `<tr><td colspan="5" style="text-align:center;">Tidak ada data alat.</td></tr>`; return; }
        dataToRender.forEach(item => {
            const tr = document.createElement('tr');
            let actionButtons = `<button class="btn-detail" data-id="${item.KodeAlat}" title="Detail"><svg viewBox="0 0 24 24"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><circle cx="12" cy="12" r="2" /><path d="M22 12c-2.667 4.667 -6 7 -10 7s-7.333 -2.333 -10 -7c2.667 -4.667 6 -7 10 -7s7.333 2.333 10 7" /></svg></button>`;
            if (loggedInUser.Role === 'Admin') { actionButtons += `<button class="btn-edit" data-type="alat" data-id="${item.KodeAlat}" title="Edit"><svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg></button><button class="btn-delete" data-type="alat" data-id="${item.KodeAlat}" title="Hapus"><svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg></button>`; }
            tr.innerHTML = `<td>${item.KodeAlat}</td><td>${item.NamaAlat}</td><td>${item.JumlahStok || 0} ${item.SatuanAlat || ''}</td><td>${item.StokTersedia || 0} ${item.SatuanAlat || ''}</td><td><div class="action-buttons">${actionButtons}</div></td>`;
            tabelStokAlatBody.appendChild(tr);
        });
    }
    function renderTabelUsers() {
        tabelUsersBody.innerHTML = '';
        const limit = parseInt(limitUserSelect.value);
        const dataToRender = limit === -1 ? dataUsersGlobal : dataUsersGlobal.slice(0, limit);
        if (dataToRender.length === 0) { tabelUsersBody.innerHTML = `<tr><td colspan="5" style="text-align:center;">Tidak ada data user.</td></tr>`; return; }
        dataToRender.forEach(item => { const tr = document.createElement('tr'); tr.innerHTML = `<td>${item.NamaLengkap}</td><td>${item.Jabatan}</td><td>${item.Username}</td><td>${item.Role}</td><td><div class="action-buttons"><button class="btn-edit" data-type="user" data-id="${item.UserID}" title="Edit"><svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg></button><button class="btn-delete" data-type="user" data-id="${item.UserID}" title="Hapus"><svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg></button></div></td>`; tabelUsersBody.appendChild(tr); });
    }
    function renderTabelPeminjamanUser() {
        tabelPeminjamanUserBody.innerHTML = '';
        const limit = limitRiwayatUserSelect ? parseInt(limitRiwayatUserSelect.value) : -1;
        const dataToRender = limit === -1 ? dataPeminjamanGlobal : dataPeminjamanGlobal.slice(0, limit);

        if (dataToRender.length === 0) { 
            tabelPeminjamanUserBody.innerHTML = `<tr><td colspan="6" style="text-align:center;">Tidak ada riwayat peminjaman.</td></tr>`; 
            return; 
        }
        dataToRender.forEach(item => { 
            const tr = document.createElement('tr');
            let printButton = '';
            if (item.Status === 'Dipinjam' || item.Status === 'Dikembalikan') {
                printButton = `<button class="btn-print" data-id="${item.PeminjamanID}" title="Cetak Bukti"><svg viewBox="0 0 24 24"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg><span>Cetak</span></button>`;
            }
            const tglKembali = (item.TanggalKembali && item.TanggalKembali !== "") ? new Date(item.TanggalKembali).toLocaleDateString('id-ID') : '-';
            tr.innerHTML = `<td>${item.NamaAlat}</td><td>${item.JumlahPinjam}</td><td>${new Date(item.TanggalPinjam).toLocaleDateString('id-ID')}</td><td>${tglKembali}</td><td><span class="status ${item.Status.toLowerCase()}">${item.Status}</span></td><td><div class="user-actions">${printButton}</div></td>`; 
            tabelPeminjamanUserBody.appendChild(tr); 
        });
    }
    function renderTabelPeminjamanAdmin(dataToRender) {
        tabelPeminjamanAdminBody.innerHTML = '';
        if (dataToRender.length === 0) { tabelPeminjamanAdminBody.innerHTML = `<tr><td colspan="8" style="text-align:center;">Tidak ada transaksi yang cocok.</td></tr>`; return; }
        dataToRender.forEach(item => {
            const tr = document.createElement('tr');
            let actionButtons = '';
            const peminjamanId = item.PeminjamanID;
            if (item.Status === 'Pending') {
                actionButtons = `<button class="btn-approve" data-id="${peminjamanId}"><svg viewBox="0 0 24 24"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M5 12l5 5l10 -10" /></svg><span>Setujui</span></button><button class="btn-reject" data-id="${peminjamanId}"><svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg><span>Tolak</span></button>`;
            } else if (item.Status === 'Dipinjam') {
                actionButtons = `<button class="btn-kembalikan" data-id="${peminjamanId}"><svg viewBox="0 0 24 24"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M9 14l-4 -4l4 -4" /><path d="M5 10h11a4 4 0 1 1 0 8h-1" /></svg><span>Kembalikan</span></button><button class="btn-print" data-id="${peminjamanId}" title="Cetak Bukti"><svg viewBox="0 0 24 24"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg></button>`;
            } else if (item.Status === 'Dikembalikan') {
                actionButtons = `<button class="btn-print" data-id="${peminjamanId}" title="Cetak Bukti"><svg viewBox="0 0 24 24"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg></button><button class="btn-delete" data-type="peminjaman" data-id="${peminjamanId}" title="Hapus Riwayat"><svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg></button>`;
            }
            tr.innerHTML = `<td><input type="checkbox" class="row-checkbox" data-id="${peminjamanId}"></td><td>${item.TransaksiID}</td><td>${item.NamaPeminjam}</td><td>${item.NamaAlat}</td><td>${item.JumlahPinjam}</td><td>${new Date(item.TanggalPinjam).toLocaleDateString('id-ID')}</td><td><span class="status ${item.Status.toLowerCase()}">${item.Status}</span></td><td><div class="admin-actions">${actionButtons}</div></td>`;
            tabelPeminjamanAdminBody.appendChild(tr);
        });
        selectAllCheckbox.checked = false;
    }
    
    function renderSelectAlat() { selectAlatPinjam.innerHTML = '<option value="" disabled selected>Pilih alat...</option>'; dataAlatGlobal.filter(a => parseInt(a.StokTersedia) > 0).forEach(alat => { const option = document.createElement('option'); option.value = alat.KodeAlat; option.textContent = `${alat.NamaAlat} (Tersedia: ${alat.StokTersedia} ${alat.SatuanAlat || ''})`; option.dataset.namaAlat = alat.NamaAlat; option.dataset.stok = alat.StokTersedia; selectAlatPinjam.appendChild(option); }); }
    function renderDashboard() { const stokTersedia = dataAlatGlobal.reduce((s, a) => s + (parseInt(a.StokTersedia) || 0), 0); const totalStok = dataAlatGlobal.reduce((s, a) => s + (parseInt(a.JumlahStok) || 0), 0); document.getElementById('summary-stok-tersedia').textContent = stokTersedia; document.getElementById('summary-alat-dipinjam').textContent = totalStok - stokTersedia; document.getElementById('summary-jumlah-alat').textContent = dataAlatGlobal.length; document.getElementById('summary-total-user').textContent = dataUsersGlobal.length; renderAlatChart(); }
    function renderActivityFeed() { activityFeedContainer.innerHTML = ''; const recentPeminjaman = dataPeminjamanGlobal.slice(0, 5); if(recentPeminjaman.length === 0) { activityFeedContainer.innerHTML = '<li>Tidak ada aktivitas terbaru.</li>'; return; } recentPeminjaman.forEach(item => { const li = document.createElement('li'); li.innerHTML = `<div class="activity-icon" style="background-color: var(--blue);"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/></svg></div><div class="activity-text"><p>${item.NamaPeminjam} mengajukan peminjaman <strong>${item.NamaAlat}</strong></p><small>${new Date(item.TanggalPinjam).toLocaleString('id-ID')}</small></div>`; activityFeedContainer.appendChild(li); }); }
    function renderAlatChart() {
        if (alatChartInstance) { alatChartInstance.destroy(); }
        const ctx = document.getElementById('alatChart').getContext('2d');
        const sortedAlat = [...dataAlatGlobal].sort((a, b) => (parseInt(b.JumlahStok) || 0) - (parseInt(a.JumlahStok) || 0)).slice(0, 7);
        const labels = sortedAlat.map(a => a.NamaAlat);
        const dataTotal = sortedAlat.map(a => parseInt(a.JumlahStok) || 0);
        const dataTersedia = sortedAlat.map(a => parseInt(a.StokTersedia) || 0);
        alatChartInstance = new Chart(ctx, {
            type: 'bar',
            data: { labels: labels, datasets: [ { label: 'Total Stok', data: dataTotal, backgroundColor: 'rgba(59, 130, 246, 0.7)', borderColor: 'rgba(59, 130, 246, 1)', borderWidth: 1 }, { label: 'Stok Tersedia', data: dataTersedia, backgroundColor: 'rgba(16, 185, 129, 0.7)', borderColor: 'rgba(16, 185, 129, 1)', borderWidth: 1 } ] },
            options: { scales: { y: { beginAtZero: true } }, responsive: true, maintainAspectRatio: false }
        });
    }

    function renderCart() {
        cartTableBody.innerHTML = '';
        if (peminjamanCart.length === 0) { cartTableBody.innerHTML = `<tr><td colspan="3" style="text-align: center;">Daftar masih kosong.</td></tr>`; btnSubmitPeminjaman.disabled = true; return; }
        peminjamanCart.forEach((item, index) => { const tr = document.createElement('tr'); tr.innerHTML = `<td>${item.namaAlat}</td><td>${item.jumlahPinjam}</td><td><button class="btn-delete-cart" data-index="${index}" title="Hapus"><svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg></button></td>`; cartTableBody.appendChild(tr); });
        btnSubmitPeminjaman.disabled = false;
    }
    btnAddToCart.addEventListener('click', () => {
        const selectedOption = selectAlatPinjam.options[selectAlatPinjam.selectedIndex];
        if (!selectedOption.value) { alert("Pilih alat terlebih dahulu."); return; }
        const jumlahPinjam = parseInt(document.getElementById('jumlahPinjam').value);
        const stokTersedia = parseInt(selectedOption.dataset.stok);
        if (jumlahPinjam <= 0 || !jumlahPinjam) { alert("Jumlah pinjam tidak valid."); return; }
        if (jumlahPinjam > stokTersedia) { alert(`Stok tidak mencukupi. Stok tersedia hanya ${stokTersedia}.`); return; }
        const item = { kodeAlat: selectedOption.value, namaAlat: selectedOption.dataset.namaAlat, jumlahPinjam: jumlahPinjam };
        const existingItemIndex = peminjamanCart.findIndex(cartItem => cartItem.kodeAlat === item.kodeAlat);
        if (existingItemIndex > -1) { peminjamanCart[existingItemIndex].jumlahPinjam += item.jumlahPinjam; } else { peminjamanCart.push(item); }
        renderCart(); document.getElementById('jumlahPinjam').value = 1; selectAlatPinjam.selectedIndex = 0;
    });
    cartTableBody.addEventListener('click', e => { if (e.target.closest('.btn-delete-cart')) { const index = e.target.closest('.btn-delete-cart').dataset.index; peminjamanCart.splice(index, 1); renderCart(); } });
    btnSubmitPeminjaman.addEventListener('click', async () => {
        if (peminjamanCart.length === 0) { alert("Daftar peminjaman kosong."); return; }
        const data = { namaPeminjam: inputNamaPeminjam.value, items: peminjamanCart };
        const result = await postData('pinjamAlat', data, 'Pengajuan peminjaman untuk semua alat berhasil dikirim!');
        if (result.status === 'sukses') { peminjamanCart = []; renderCart(); await loadDataAlat(); await loadDataPeminjaman(); }
    });

    function showEditModal(type, item) {
        const modal = document.getElementById('modal-edit'); if (!modal) return; let content = '';
        if (type === 'alat') {
            content = `<header><strong>Edit Alat: ${item.NamaAlat}</strong><button class="close" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg></button></header><div class="modal-body"><form id="form-edit"><label>Kode Alat (Tidak bisa diubah)</label><input type="text" name="KodeAlat" value="${item.KodeAlat}" readonly><div class="form-grid"><div><label>Nama Alat</label><input type="text" name="NamaAlat" value="${item.NamaAlat || ''}" required></div><div><label>Satuan Alat</label><input type="text" name="SatuanAlat" value="${item.SatuanAlat || ''}" required></div></div><input type="hidden" name="StokTersedia" value="${item.StokTersedia}"><label>Jumlah Stok</label><input type="number" name="JumlahStok" value="${item.JumlahStok || ''}" required><label>Foto URL</label><input type="url" name="FotoAlat" value="${item.FotoAlat || ''}"><label>Spesifikasi</label><textarea name="Spesifikasi">${item.Spesifikasi || ''}</textarea><label>Link Dokumen SOP</label><input type="url" name="SOPAlat" value="${item.SOPAlat || ''}"><label>Link Metode Sterilisasi</label><input type="url" name="MetodeSterilisasi" value="${item.MetodeSterilisasi || ''}"><label>Link YouTube</label><input type="url" name="LinkYouTube" value="${item.LinkYouTube || ''}"><div class="form-grid"><div><label>Lokasi Alat</label><input type="text" name="LokasiAlat" value="${item.LokasiAlat || ''}"></div><div><label>Letak Alat (Spesifik)</label><input type="text" name="LetakAlat" value="${item.LetakAlat || ''}"></div></div><label>Kondisi</label><input type="text" name="Kondisi" value="${item.Kondisi || ''}" required></form></div><footer><button type="submit" form="form-edit" class="btn-save-modal">Simpan Perubahan</button></footer>`;
        } else if (type === 'user') {
            content = `<header><strong>Edit User: ${item.NamaLengkap}</strong><button class="close" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg></button></header><div class="modal-body"><form id="form-edit-user"><input type="hidden" name="UserID" value="${item.UserID}"><label>Nama Lengkap</label><input type="text" name="NamaLengkap" value="${item.NamaLengkap}" required><label>Jabatan</label><input type="text" name="Jabatan" value="${item.Jabatan}" required><div class="form-grid"><div><label>Username</label><input type="text" name="Username" value="${item.Username}" required></div><div><label>Role</label><select name="Role" required><option value="Admin" ${item.Role === 'Admin' ? 'selected' : ''}>Admin</option><option value="User" ${item.Role === 'User' ? 'selected' : ''}>User</option></select></div></div><button type="button" class="btn-change-password">Perbarui Password</button><div class="password-section"><label>Password Baru</label><input type="password" id="editPasswordNew" name="password" autocomplete="new-password"><label>Konfirmasi Password Baru</label><input type="password" id="editPasswordConfirm" autocomplete="new-password"></div></form></div><footer><button type="submit" form="form-edit-user" class="btn-save-modal">Simpan Perubahan</button></footer>`;
        }
        modal.innerHTML = `<article>${content}</article>`; modal.showModal();
        if (type === 'user') {
            const form = modal.querySelector('#form-edit-user'); const passSection = modal.querySelector('.password-section');
            modal.querySelector('.btn-change-password').addEventListener('click', () => { passSection.style.display = passSection.style.display === 'block' ? 'none' : 'block'; });
            form.addEventListener('submit', async (e) => { e.preventDefault(); const formData = new FormData(e.target); const data = Object.fromEntries(formData.entries()); if (passSection.style.display === 'block') { const newPass = document.getElementById('editPasswordNew').value; const confirmPass = document.getElementById('editPasswordConfirm').value; if (newPass !== confirmPass) { alert('Password baru tidak cocok!'); return; } if (!newPass) { alert('Password baru tidak boleh kosong!'); return; } data.Password = newPass; } else { delete data.Password; } await postData('updateUser', data, 'Data user berhasil diperbarui.'); modal.close(); await loadDataUsers(); renderDashboard(); });
        } else if (type === 'alat') {
            modal.querySelector('#form-edit').addEventListener('submit', async (e) => { e.preventDefault(); const data = Object.fromEntries(new FormData(e.target).entries()); await postData('updateAlat', data, `Data alat berhasil diperbarui.`); modal.close(); await loadDataAlat(); renderDashboard(); });
        }
        modal.querySelector('.close').addEventListener('click', (e) => { e.preventDefault(); modal.close(); });
    }
    function showDetailModal(alat) {
        const modal = document.getElementById('modal-detail-alat'); if (!modal) return;
        const createDocLink = (url, text, icon) => (url && url.startsWith('http')) ? `<dd><a href="${url}" target="_blank" rel="noopener noreferrer" class="btn-sop">${icon} ${text}</a></dd>` : `<dd>Tidak ada dokumen.</dd>`;
        const youtubeIcon = `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M21.582,6.186c-0.23-0.86-0.908-1.538-1.768-1.768C18.25,4,12,4,12,4S5.75,4,4.186,4.418 c-0.86,0.23-1.538,0.908-1.768,1.768C2,7.75,2,12,2,12s0,4.25,0.418,5.814c0.23,0.86,0.908,1.538,1.768,1.768 C5.75,20,12,20,12,20s6.25,0,7.814-0.418c0.861-0.23,1.538-0.908,1.768-1.768C22,16.25,22,12,22,12S22,7.75,21.582,6.186z M10,15.464V8.536L16,12L10,15.464z"></path></svg>`;
        const docIcon = `<svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" fill="none"><path d="M14 3v4a1 1 0 0 0 1 1h4"/><path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2z"/></svg>`;
        modal.innerHTML = `<article><header><strong>Detail Alat</strong><button class="close" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg></button></header><div class="modal-body"><img src="${alat.FotoAlat || 'https://via.placeholder.com/600x300?text=Tidak+Ada+Gambar'}" alt="Foto ${alat.NamaAlat}" style="width:100%; height: auto; object-fit: cover; border-radius: 8px; margin-bottom: 1.5rem;"><h3 style="margin-top:1.5rem;">${alat.NamaAlat}</h3><dl class="detail-list"><dt>Kode Alat</dt><dd>${alat.KodeAlat}</dd><dt>Satuan</dt><dd>${alat.SatuanAlat || '-'}</dd><dt>Lokasi Alat</dt><dd>${alat.LokasiAlat || '-'}</dd><dt>Letak Spesifik</dt><dd>${alat.LetakAlat || '-'}</dd><dt>Kondisi</dt><dd>${alat.Kondisi || '-'}</dd><dt>Spesifikasi</dt><dd>${alat.Spesifikasi || 'Tidak ada spesifikasi.'}</dd><dt>SOP Alat</dt>${createDocLink(alat.SOPAlat, 'Lihat Dokumen SOP', docIcon)}<dt>Metode Sterilisasi</dt>${createDocLink(alat.MetodeSterilisasi, 'Lihat Metode', docIcon)}<dt>Tutorial Video</dt>${createDocLink(alat.LinkYouTube, 'Tonton di YouTube', youtubeIcon)}</dl><button class="btn-ai" data-nama-alat="${alat.NamaAlat}" data-spesifikasi="${alat.Spesifikasi || 'standar'}"><svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27a6.5 6.5 0 0 0 1.48-5.34c-.47-2.78-2.79-5-5.59-5.34a6.505 6.505 0 0 0-7.27 7.27c.34 2.8 2.56 5.12 5.34 5.59a6.5 6.5 0 0 0 5.34-1.48l.27.28v.79l4.25 4.25a1 1 0 0 0 1.42 0a1 1 0 0 0 0-1.42L15.5 14zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5S14 7.01 14 9.5S11.99 14 9.5 14z"></path></svg>Tanya ChatGPT</button></div></article>`;
        modal.querySelector('.close').addEventListener('click', (e) => { e.preventDefault(); modal.close(); });
        modal.addEventListener('click', (event) => { if (event.target === modal) { modal.close(); } });
        modal.showModal();
    }
    
    function downloadExcelTemplate() { const headers = ["KodeAlat", "NamaAlat", "SatuanAlat", "FotoAlat", "Spesifikasi", "LokasiAlat", "LetakAlat", "Kondisi", "JumlahStok", "SOPAlat", "MetodeSterilisasi", "LinkYouTube"]; const worksheet = XLSX.utils.json_to_sheet([{}], { header: headers }); const workbook = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(workbook, worksheet, "Template Tambah Alat"); XLSX.writeFile(workbook, "Template_Tambah_Alat.xlsx"); }
    function handleExcelUpload(event) { const file = event.target.files[0]; if (!file) return; const reader = new FileReader(); reader.onload = async (e) => { try { const data = new Uint8Array(e.target.result); const workbook = XLSX.read(data, { type: 'array' }); const firstSheetName = workbook.SheetNames[0]; const worksheet = workbook.Sheets[firstSheetName]; const json = XLSX.utils.sheet_to_json(worksheet); if (json.length === 0) { alert("File Excel kosong."); return; } const requiredHeaders = ["KodeAlat", "NamaAlat", "JumlahStok"]; const fileHeaders = Object.keys(json[0]); const missingHeaders = requiredHeaders.filter(h => !fileHeaders.includes(h)); if (missingHeaders.length > 0) { alert(`Header yang hilang: ${missingHeaders.join(", ")}`); return; } showLoading(true); const result = await postData('addAlatFromExcel', json, `${json.length} alat berhasil ditambahkan.`); if (result.status === 'sukses') { await loadDataAlat(); renderDashboard(); } } catch (error) { alert("Gagal memproses file Excel.\nError: " + error.message); } finally { showLoading(false); event.target.value = ''; } }; reader.readAsArrayBuffer(file); }
    function downloadUserTemplate() { const headers = ["namaLengkap", "jabatan", "username", "password", "role"]; const worksheet = XLSX.utils.json_to_sheet([{"role": "User"}], { header: headers }); const workbook = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(workbook, worksheet, "Template Tambah User"); XLSX.writeFile(workbook, "Template_Tambah_User.xlsx"); }
    function handleUserExcelUpload(event) { const file = event.target.files[0]; if (!file) return; const reader = new FileReader(); reader.onload = async (e) => { try { const data = new Uint8Array(e.target.result); const workbook = XLSX.read(data, { type: 'array' }); const firstSheetName = workbook.SheetNames[0]; const worksheet = workbook.Sheets[firstSheetName]; const json = XLSX.utils.sheet_to_json(worksheet); if (json.length === 0) { alert("File Excel kosong."); return; } const requiredHeaders = ["namaLengkap", "username", "password", "role"]; const fileHeaders = Object.keys(json[0]); const missingHeaders = requiredHeaders.filter(h => !fileHeaders.includes(h)); if (missingHeaders.length > 0) { alert(`Header yang hilang: ${missingHeaders.join(", ")}`); return; } showLoading(true); const result = await postData('addUsersFromExcel', json, `${json.length} user berhasil ditambahkan.`); if (result.status === 'sukses') { await loadDataUsers(); renderDashboard(); } } catch (error) { alert("Gagal memproses file Excel.\nError: " + error.message); } finally { showLoading(false); event.target.value = ''; } }; reader.readAsArrayBuffer(file); }
    function exportToPdf(title, headers, data) { const { jsPDF } = window.jspdf; const doc = new jsPDF(); doc.text(title, 14, 15); doc.autoTable({ head: [headers], body: data, startY: 20, }); doc.save(`${title.replace(/ /g, '_')}.pdf`); }
    function exportToExcel(filename, data) { const worksheet = XLSX.utils.json_to_sheet(data); const workbook = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(workbook, worksheet, "Data"); XLSX.writeFile(workbook, `${filename}.xlsx`); }

    function populateFilters() {
        const uniqueAlat = [...new Set(dataPeminjamanGlobal.map(item => item.NamaAlat))];
        filterAlat.innerHTML = '<option value="">Semua Alat</option>'; uniqueAlat.forEach(nama => filterAlat.innerHTML += `<option value="${nama}">${nama}</option>`);
        const uniqueUsers = [...new Set(dataPeminjamanGlobal.map(item => item.NamaPeminjam))];
        filterUser.innerHTML = '<option value="">Semua User</option>'; uniqueUsers.forEach(nama => filterUser.innerHTML += `<option value="${nama}">${nama}</option>`);
    }
    function applyAndRenderFilters() {
        const searchTerm = searchPeminjamanInput.value.toLowerCase();
        let filteredData = dataPeminjamanGlobal.filter(item => {
            const searchMatch = (item.NamaAlat || '').toLowerCase().includes(searchTerm) || (item.NamaPeminjam || '').toLowerCase().includes(searchTerm) || (item.TransaksiID || '').toLowerCase().includes(searchTerm);
            const tglPinjam = new Date(item.TanggalPinjam); const tglKembali = item.TanggalKembali ? new Date(item.TanggalKembali) : null;
            const bulanPinjam = `${tglPinjam.getFullYear()}-${(tglPinjam.getMonth() + 1).toString().padStart(2, '0')}`; const bulanKembali = tglKembali ? `${tglKembali.getFullYear()}-${(tglKembali.getMonth() + 1).toString().padStart(2, '0')}` : '';
            const filterMatch = (filterAlat.value === "" || item.NamaAlat === filterAlat.value) && (filterStatus.value === "" || item.Status === filterStatus.value) && (filterUser.value === "" || item.NamaPeminjam === filterUser.value) && (filterBulan.value === "" || bulanPinjam === filterBulan.value || bulanKembali === filterBulan.value);
            return searchMatch && filterMatch;
        });
        const limit = parseInt(limitPeminjamanSelect.value);
        const totalItems = filteredData.length;
        const totalPages = limit === -1 ? 1 : Math.ceil(totalItems / limit);
        currentPagePeminjaman = Math.min(currentPagePeminjaman, totalPages) || 1;
        const startIndex = (currentPagePeminjaman - 1) * limit; const endIndex = startIndex + limit;
        const dataToRender = limit === -1 ? filteredData : filteredData.slice(startIndex, endIndex);
        renderTabelPeminjamanAdmin(dataToRender);
        renderPaginationControls(totalPages, totalItems, limit);
    }
    function renderPaginationControls(totalPages, totalItems, limit) {
        if (limit === -1 || totalItems === 0) {
            peminjamanPaginationInfo.textContent = `Menampilkan ${totalItems} dari ${totalItems} data`;
            prevPageBtn.disabled = true; nextPageBtn.disabled = true; return;
        }
        const startItem = (currentPagePeminjaman - 1) * limit + 1; const endItem = Math.min(startItem + limit - 1, totalItems);
        peminjamanPaginationInfo.textContent = `Menampilkan ${startItem}-${endItem} dari ${totalItems} data`;
        prevPageBtn.disabled = currentPagePeminjaman === 1; nextPageBtn.disabled = currentPagePeminjaman === totalPages;
    }
    function handlePrintSelected() { const selectedIds = Array.from(document.querySelectorAll('.row-checkbox:checked')).map(cb => cb.dataset.id); if (selectedIds.length === 0) { alert("Pilih minimal satu transaksi untuk dicetak."); return; } const itemsToPrint = dataPeminjamanGlobal.filter(item => selectedIds.includes(item.PeminjamanID)); generateMultiPrintView(itemsToPrint); }
    function handlePrintTable() { const selectedIds = Array.from(document.querySelectorAll('.row-checkbox:checked')).map(cb => cb.dataset.id); if (selectedIds.length === 0) { alert("Pilih minimal satu transaksi untuk dicetak."); return; } const itemsToPrint = dataPeminjamanGlobal.filter(item => selectedIds.includes(item.PeminjamanID)); generatePrintableTable(itemsToPrint); }

    limitAlatSelect.addEventListener('input', renderTabelAlat);
    searchAlatInput.addEventListener('input', renderTabelAlat);
    limitUserSelect.addEventListener('change', renderTabelUsers);
    if (limitRiwayatUserSelect) {
        limitRiwayatUserSelect.addEventListener('change', renderTabelPeminjamanUser);
    }
    if (printRiwayatUserBtn) {
        printRiwayatUserBtn.addEventListener('click', () => {
            if (dataPeminjamanGlobal.length > 0) {
                generatePrintableTable(dataPeminjamanGlobal);
            } else {
                alert("Tidak ada data riwayat untuk dicetak.");
            }
        });
    }
    [limitPeminjamanSelect, searchPeminjamanInput, filterAlat, filterStatus, filterUser, filterBulan].forEach(el => el.addEventListener('input', () => { currentPagePeminjaman = 1; applyAndRenderFilters(); }));
    resetFilterBtn.addEventListener('click', () => { searchPeminjamanInput.value = ""; filterAlat.value = ""; filterStatus.value = ""; filterUser.value = ""; filterBulan.value = ""; currentPagePeminjaman = 1; applyAndRenderFilters(); });
    prevPageBtn.addEventListener('click', () => { if(currentPagePeminjaman > 1) { currentPagePeminjaman--; applyAndRenderFilters(); } });
    nextPageBtn.addEventListener('click', () => { currentPagePeminjaman++; applyAndRenderFilters(); });
    formTambahAlat.addEventListener('submit', async (e) => { e.preventDefault(); const data = Object.fromEntries(new FormData(e.target).entries()); await postData('addAlat', data, 'Alat berhasil ditambahkan!'); e.target.reset(); await loadDataAlat(); renderDashboard(); });
    formTambahUser.addEventListener('submit', async (e) => { e.preventDefault(); const data = Object.fromEntries(new FormData(e.target).entries()); await postData('addUser', data, 'User berhasil ditambahkan!'); e.target.reset(); await loadDataUsers(); renderDashboard(); });
    printSelectedBtn.addEventListener('click', handlePrintSelected);
    printTableBtn.addEventListener('click', handlePrintTable);
    selectAllCheckbox.addEventListener('change', (e) => { document.querySelectorAll('.row-checkbox').forEach(cb => cb.checked = e.target.checked); });

    document.body.addEventListener('click', async (e) => {
        const button = e.target.closest('button'); if (!button) return;
        const id = button.dataset.id; const type = button.dataset.type;
        if (button.classList.contains('btn-ai')) { const namaAlat = button.dataset.namaAlat; const spesifikasi = button.dataset.spesifikasi; const pertanyaan = `Jelaskan secara detail mengenai alat laboratorium "${namaAlat}". Mencakup: 1. Fungsi utamanya, 2. Cara penggunaan langkah demi langkah, 3. Tips perawatan. Referensi spesifikasi: ${spesifikasi}.`; const chatGptUrl = `https://chat.openai.com/?q=${encodeURIComponent(pertanyaan)}`; window.open(chatGptUrl, '_blank'); return; }
        if (!id) return; 
        if (button.classList.contains('btn-detail')) { const item = dataAlatGlobal.find(i => i.KodeAlat === id); if (item) showDetailModal(item); }
        if (button.classList.contains('btn-edit')) { const item = type === 'alat' ? dataAlatGlobal.find(i => i.KodeAlat === id) : dataUsersGlobal.find(i => i.UserID === id); if (item) showEditModal(type, item); }
        if (button.classList.contains('btn-delete')) { const op = type === 'peminjaman' ? 'rejectPeminjaman' : (type === 'alat' ? 'deleteAlat' : 'deleteUser'); const confirmMsg = `Apakah Anda yakin ingin menghapus data ${type || 'riwayat'} ini?`; if (!confirm(confirmMsg)) return; await postData(op, { id }, `Data ${type || 'riwayat'} berhasil dihapus.`); if (type === 'alat') await loadDataAlat(); else if (type === 'user') await loadDataUsers(); else await loadDataPeminjaman(); renderDashboard(); }
        if (button.classList.contains('btn-approve')) { if (!confirm(`Setujui peminjaman ini? Stok alat akan dikurangi.`)) return; await postData('approvePeminjaman', { peminjamanId: id }, 'Peminjaman telah disetujui.'); await Promise.all([loadDataAlat(), loadDataPeminjaman(), renderDashboard(), renderActivityFeed()]); }
        if (button.classList.contains('btn-kembalikan')) { if (!confirm(`Konfirmasi pengembalian alat ini?`)) return; await postData('handlePengembalian', { peminjamanId: id }, 'Alat telah dikembalikan.'); await Promise.all([loadDataAlat(), loadDataPeminjaman(), renderDashboard(), renderActivityFeed()]); }
        if (button.classList.contains('btn-reject')) { if (!confirm(`Tolak dan hapus pengajuan peminjaman ini?`)) return; await postData('rejectPeminjaman', { id: id }, 'Pengajuan peminjaman telah ditolak.'); await loadDataPeminjaman(); }
        if (button.classList.contains('btn-print')) { const item = dataPeminjamanGlobal.find(i => i.PeminjamanID === id); if (item) generatePrintView(item); }
    });
    
    downloadTemplateBtn.addEventListener('click', downloadExcelTemplate);
    uploadExcelBtn.addEventListener('click', () => uploadExcelInput.click());
    uploadExcelInput.addEventListener('change', handleExcelUpload);
    downloadUserTemplateBtn.addEventListener('click', downloadUserTemplate);
    uploadUserExcelBtn.addEventListener('click', () => uploadUserExcelInput.click());
    uploadUserExcelInput.addEventListener('change', handleUserExcelUpload);

    document.getElementById('export-alat-pdf').addEventListener('click', () => { const headers = ["Kode Alat", "Nama Alat", "Satuan", "Total Stok", "Stok Tersedia", "Lokasi", "Kondisi"]; const data = dataAlatGlobal.map(item => [item.KodeAlat, item.NamaAlat, item.SatuanAlat, item.JumlahStok, item.StokTersedia, item.LokasiAlat, item.Kondisi]); exportToPdf('Daftar Stok Alat', headers, data); });
    document.getElementById('export-alat-excel').addEventListener('click', () => { exportToExcel('Daftar_Stok_Alat', dataAlatGlobal); });
    document.getElementById('export-users-pdf').addEventListener('click', () => { const headers = ["Nama Lengkap", "Jabatan", "Username", "Role"]; const data = dataUsersGlobal.map(item => [item.NamaLengkap, item.Jabatan, item.Username, item.Role]); exportToPdf('Daftar User', headers, data); });
    document.getElementById('export-users-excel').addEventListener('click', () => { const filteredData = dataUsersGlobal.map(({ Password, ...rest }) => rest); exportToExcel('Daftar_User', filteredData); });
    document.getElementById('export-peminjaman-pdf').addEventListener('click', () => { const headers = ["ID Transaksi", "Peminjam", "Nama Alat", "Jumlah", "Tgl Pinjam", "Tgl Kembali", "Status"]; const data = dataPeminjamanGlobal.map(item => [item.TransaksiID, item.NamaPeminjam, item.NamaAlat, item.JumlahPinjam, new Date(item.TanggalPinjam).toLocaleDateString(), item.TanggalKembali ? new Date(item.TanggalKembali).toLocaleDateString() : '-', item.Status]); exportToPdf('Riwayat Peminjaman', headers, data); });
    document.getElementById('export-peminjaman-excel').addEventListener('click', () => { exportToExcel('Riwayat_Peminjaman', dataPeminjamanGlobal); });
    
    initializeData();
}

async function fetchData(opOrUrl, isFullUrl = false) { try { const cacheBuster = `&v=${new Date().getTime()}`; const url = isFullUrl ? `${API_URL}${opOrUrl}${cacheBuster}` : `${API_URL}?op=${opOrUrl}${cacheBuster}`; const response = await fetch(url); if (!response.ok) throw new Error('Network response was not ok.'); return await response.json(); } catch (error) { console.error('Fetch Error:', error); return null; } }
async function postData(op, data, successMessage = '') { try { showLoading(true); const response = await fetch(`${API_URL}?op=${op}`, { method: 'POST', body: JSON.stringify(data), }); const result = await response.json(); if (op !== 'login' && successMessage) { if (result.status === 'sukses') { alert(successMessage); } else { throw new Error(result.message || 'Operasi gagal.'); } } return result; } catch (error) { if (op !== 'login') alert('Terjadi kesalahan: ' + error.message); return { status: 'error', message: error.message }; } finally { showLoading(false); } }
function showLoading(isLoading) { document.body.style.cursor = isLoading ? 'wait' : 'default'; document.querySelectorAll('button, input, select, textarea').forEach(el => el.disabled = isLoading); }

function generatePrintView(item) { generateMultiPrintView([item]); }
function generateMultiPrintView(items) {
    const printWindow = window.open('', '', 'height=700,width=800');
    printWindow.document.write('<html><head><title>Bukti Transaksi</title>');
    printWindow.document.write('<style>@media print{body{-webkit-print-color-adjust:exact;}.printable-card{page-break-inside:avoid;}}body{font-family:sans-serif;padding:1rem;font-size:12pt}.printable-card{border:2px solid #333; padding:1.5rem; margin: 0 auto 2rem auto; width:95%;}h2{text-align:center;margin-bottom:2rem}table{width:100%;border-collapse:collapse;margin-bottom:2rem}td,th{padding:10px;border:1px solid #ddd;text-align:left}td:first-child{font-weight:bold;width:180px}.signature-section{margin-top:60px;width:100%;display:flex;justify-content:space-around;text-align:center;}.signature-box p{margin:0;line-height:1.4}.signature-box .signer-name{margin-top:70px;font-weight:bold;text-decoration:underline}</style>');
    printWindow.document.write('</head><body>');
    items.forEach(item => {
        printWindow.document.write('<div class="printable-card">');
        printWindow.document.write(`<h2>BUKTI ${item.Status === 'Dikembalikan' ? 'PENGEMBALIAN' : 'PEMINJAMAN'} ALAT</h2>`);
        printWindow.document.write('<table>');
        printWindow.document.write(`<tr><td>ID Transaksi</td><td>${item.TransaksiID}</td></tr>`);
        printWindow.document.write(`<tr><td>ID Peminjaman</td><td>${item.PeminjamanID}</td></tr>`);
        printWindow.document.write(`<tr><td>Nama Peminjam</td><td>${item.NamaPeminjam}</td></tr>`);
        printWindow.document.write(`<tr><td>Nama Alat</td><td>${item.NamaAlat}</td></tr>`);
        printWindow.document.write(`<tr><td>Jumlah</td><td>${item.JumlahPinjam}</td></tr>`);
        printWindow.document.write(`<tr><td>Tanggal Pinjam</td><td>${new Date(item.TanggalPinjam).toLocaleString('id-ID', { dateStyle: 'full', timeStyle: 'short' })}</td></tr>`);
        if(item.TanggalKembali && item.TanggalKembali !== "") { printWindow.document.write(`<tr><td>Tanggal Kembali</td><td>${new Date(item.TanggalKembali).toLocaleString('id-ID', { dateStyle: 'full', timeStyle: 'short' })}</td></tr>`); }
        printWindow.document.write(`<tr><td>Status</td><td><b>${item.Status.toUpperCase()}</b></td></tr>`);
        printWindow.document.write('</table>');
        const signatureDateRaw = item.TanggalKembali && item.TanggalKembali !== "" ? item.TanggalKembali : item.TanggalPinjam;
        const signatureDateFormatted = new Date(signatureDateRaw).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' });
        printWindow.document.write(`<div class="signature-section"><div class="signature-box"><p>Peminjam,</p><p class="signer-name">( ${item.NamaPeminjam} )</p></div><div class="signature-box"><p>Pontianak, ${signatureDateFormatted}</p><p>Admin Laboratorium,</p><p class="signer-name">( _________________________ )</p></div></div>`);
        printWindow.document.write('</div>');
    });
    printWindow.document.write('</body></html>');
    printWindow.document.close();
    printWindow.print();
}

function generatePrintableTable(items) {
    const printWindow = window.open('', '', 'height=800,width=1100');
    printWindow.document.write('<html><head><title>Rekapitulasi Transaksi</title>');
    printWindow.document.write(`<style>@page { size: A4 landscape; margin: 1.5cm; } body { font-family: sans-serif; padding: 1rem; font-size: 9pt; } h2 { text-align: center; margin-bottom: 1.5rem; } table { width: 100%; border-collapse: collapse; } th, td { padding: 5px; border: 1px solid #333; text-align: left; word-break: break-word; } th { background-color: #f2f2f2; font-weight: bold; } .signature-section { margin-top: 40px; width: 100%; display: flex; justify-content: flex-end; text-align: center; page-break-inside: avoid; } .signature-box { width: 250px; } .signature-box p { margin: 0; line-height: 1.4; } .signature-box .signer-name { margin-top: 60px; font-weight: bold; text-decoration: underline; }</style>`);
    printWindow.document.write('</head><body>');
    printWindow.document.write('<h2>Rekapitulasi Data Peminjaman & Pengembalian</h2>');
    printWindow.document.write('<table>');
    printWindow.document.write(`<thead><tr><th>No</th><th>ID Transaksi</th><th>Nama Peminjam</th><th>Nama Alat</th><th>Jumlah</th><th>Tgl Pinjam</th><th>Tgl Kembali</th><th>Status</th></tr></thead><tbody>`);
    items.forEach((item, index) => {
        const tglPinjam = new Date(item.TanggalPinjam).toLocaleDateString('id-ID');
        const tglKembali = (item.TanggalKembali && item.TanggalKembali !== "") ? new Date(item.TanggalKembali).toLocaleDateString('id-ID') : '-';
        printWindow.document.write(`<tr><td>${index + 1}</td><td>${item.TransaksiID}</td><td>${item.NamaPeminjam}</td><td>${item.NamaAlat}</td><td>${item.JumlahPinjam}</td><td>${tglPinjam}</td><td>${tglKembali}</td><td>${item.Status}</td></tr>`);
    });
    printWindow.document.write('</tbody></table>');
    const signatureDateFormatted = new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' });
    printWindow.document.write(`<div class="signature-section"><div class="signature-box"><p>Pontianak, ${signatureDateFormatted}</p><p>Admin Laboratorium,</p><p class="signer-name">( _________________________ )</p></div></div>`);
    printWindow.document.write('</body></html>');
    printWindow.document.close();
    printWindow.print();
}