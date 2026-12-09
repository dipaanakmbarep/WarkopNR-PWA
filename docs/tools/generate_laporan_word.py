"""Generator Laporan Akademik Resmi Warkop NR (.docx).

Menghasilkan dokumen Word A4 siap cetak dengan gaya akademik berbahasa
Indonesia baku dan non-teknis, bertema Coklat Klasik (#8B5E34 & #DEB887).
"""

from pathlib import Path
from docx import Document
from docx.shared import Cm, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import qn, nsdecls


ROOT_DIR = Path(__file__).resolve().parents[2]
LOGO_PATH = ROOT_DIR / "public" / "images" / "LogoNR.jpg"
OUTPUT_PATH = ROOT_DIR / "docs" / "laporan" / "Laporan_Akademik_Warkop_NR.docx"

COLOR_PRIMARY_HEX = "8B5E34"
COLOR_BURLYWOOD_HEX = "DEB887"
COLOR_CREAM_HEX = "FAF6F0"
COLOR_DARK_HEX = "2C1D11"
COLOR_MUTED_HEX = "6B4F35"

RGB_PRIMARY = RGBColor(0x8B, 0x5E, 0x34)
RGB_DARK_BROWN = RGBColor(0x5C, 0x3C, 0x1D)
RGB_TEXT = RGBColor(0x2C, 0x1D, 0x11)
RGB_MUTED = RGBColor(0x6B, 0x4F, 0x35)
RGB_WHITE = RGBColor(0xFF, 0xFF, 0xFF)


def set_cell_shading(cell, fill_hex):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>')
    tc_pr.append(shd)


def set_cell_margins(cell, top=110, bottom=110, left=140, right=140):
    tc_pr = cell._tc.get_or_add_tcPr()
    tc_mar = OxmlElement("w:tcMar")
    for side, val in [("top", top), ("bottom", bottom), ("left", left), ("right", right)]:
        node = OxmlElement(f"w:{side}")
        node.set(qn("w:w"), str(val))
        node.set(qn("w:type"), "dxa")
        tc_mar.append(node)
    tc_pr.append(tc_mar)


def set_table_borders(table, border_hex=COLOR_BURLYWOOD_HEX):
    tbl_pr = table._tbl.tblPr
    borders = parse_xml(
        f"""
        <w:tblBorders {nsdecls("w")}>
            <w:top w:val="single" w:sz="6" w:space="0" w:color="{COLOR_PRIMARY_HEX}"/>
            <w:bottom w:val="single" w:sz="6" w:space="0" w:color="{COLOR_PRIMARY_HEX}"/>
            <w:left w:val="single" w:sz="4" w:space="0" w:color="{border_hex}"/>
            <w:right w:val="single" w:sz="4" w:space="0" w:color="{border_hex}"/>
            <w:insideH w:val="single" w:sz="4" w:space="0" w:color="{border_hex}"/>
            <w:insideV w:val="single" w:sz="4" w:space="0" w:color="{border_hex}"/>
        </w:tblBorders>
        """
    )
    tbl_pr.append(borders)


def set_no_borders(table):
    tbl_pr = table._tbl.tblPr
    borders = parse_xml(
        f"""
        <w:tblBorders {nsdecls("w")}>
            <w:top w:val="none" w:sz="0" w:space="0" w:color="auto"/>
            <w:bottom w:val="none" w:sz="0" w:space="0" w:color="auto"/>
            <w:left w:val="none" w:sz="0" w:space="0" w:color="auto"/>
            <w:right w:val="none" w:sz="0" w:space="0" w:color="auto"/>
            <w:insideH w:val="none" w:sz="0" w:space="0" w:color="auto"/>
            <w:insideV w:val="none" w:sz="0" w:space="0" w:color="auto"/>
        </w:tblBorders>
        """
    )
    tbl_pr.append(borders)


def add_page_number_field(run):
    fld_char1 = parse_xml(r'<w:fldChar %s w:fldCharType="begin"/>' % nsdecls("w"))
    instr_text = parse_xml(r'<w:instrText %s xml:space="preserve"> PAGE </w:instrText>' % nsdecls("w"))
    fld_char2 = parse_xml(r'<w:fldChar %s w:fldCharType="separate"/>' % nsdecls("w"))
    fld_char3 = parse_xml(r'<w:fldChar %s w:fldCharType="end"/>' % nsdecls("w"))
    run._r.append(fld_char1)
    run._r.append(instr_text)
    run._r.append(fld_char2)
    run._r.append(fld_char3)


def format_run(run, size_pt=12, bold=False, italic=False, color=RGB_TEXT):
    run.font.name = "Times New Roman"
    run.font.size = Pt(size_pt)
    run.bold = bold
    run.italic = italic
    run.font.color.rgb = color


def add_body_paragraph(doc, text, bold_prefix=None, space_after=8):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.paragraph_format.line_spacing = 1.5
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(space_after)
    if bold_prefix:
        r_pre = p.add_run(bold_prefix)
        format_run(r_pre, size_pt=12, bold=True, color=RGB_TEXT)
    r = p.add_run(text)
    format_run(r, size_pt=12, bold=False, color=RGB_TEXT)
    return p


def add_bullet_item(doc, bold_prefix, text):
    p = doc.add_paragraph(style="List Bullet")
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.paragraph_format.line_spacing = 1.5
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(5)
    if bold_prefix:
        r_pre = p.add_run(bold_prefix)
        format_run(r_pre, size_pt=12, bold=True, color=RGB_TEXT)
    r = p.add_run(text)
    format_run(r, size_pt=12, bold=False, color=RGB_TEXT)
    return p


def add_chapter_heading(doc, chapter_label, chapter_title, page_break=True):
    if page_break:
        doc.add_page_break()

    p_label = doc.add_paragraph()
    p_label.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_label.paragraph_format.space_before = Pt(0)
    p_label.paragraph_format.space_after = Pt(2)
    p_label.paragraph_format.keep_with_next = True
    r_label = p_label.add_run(chapter_label)
    format_run(r_label, size_pt=14, bold=True, color=RGB_PRIMARY)

    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_title.paragraph_format.space_before = Pt(0)
    p_title.paragraph_format.space_after = Pt(14)
    p_title.paragraph_format.keep_with_next = True
    r_title = p_title.add_run(chapter_title)
    format_run(r_title, size_pt=14, bold=True, color=RGB_DARK_BROWN)


def add_section_heading(doc, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.space_before = Pt(12)
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.keep_with_next = True
    r = p.add_run(text)
    format_run(r, size_pt=12, bold=True, color=RGB_DARK_BROWN)
    return p


def add_styled_table(doc, headers, rows, col_widths_cm):
    table = doc.add_table(rows=len(rows) + 1, cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    set_table_borders(table)

    # Header row
    hdr_row = table.rows[0]
    hdr_tr_pr = hdr_row._tr.get_or_add_trPr()
    hdr_tr_pr.append(OxmlElement("w:tblHeader"))
    hdr_tr_pr.append(OxmlElement("w:cantSplit"))

    for idx, heading in enumerate(headers):
        cell = hdr_row.cells[idx]
        cell.width = Cm(col_widths_cm[idx])
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        set_cell_shading(cell, COLOR_PRIMARY_HEX)
        set_cell_margins(cell, top=120, bottom=120, left=140, right=140)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        p.paragraph_format.line_spacing = 1.25
        r = p.add_run(heading)
        format_run(r, size_pt=11, bold=True, color=RGB_WHITE)

    # Data rows
    for r_idx, row_data in enumerate(rows):
        row = table.rows[r_idx + 1]
        tr_pr = row._tr.get_or_add_trPr()
        tr_pr.append(OxmlElement("w:cantSplit"))
        bg_hex = COLOR_CREAM_HEX if r_idx % 2 == 1 else "FFFFFF"

        for c_idx, val in enumerate(row_data):
            cell = row.cells[c_idx]
            cell.width = Cm(col_widths_cm[c_idx])
            cell.vertical_alignment = WD_ALIGN_VERTICAL.TOP
            set_cell_shading(cell, bg_hex)
            set_cell_margins(cell, top=100, bottom=100, left=140, right=140)
            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.35
            r = p.add_run(val)
            format_run(r, size_pt=11, bold=(c_idx == 0), color=RGB_TEXT)

    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_before = Pt(0)
    spacer.paragraph_format.space_after = Pt(6)
    return table


def build_cover_page(doc):
    p_top = doc.add_paragraph()
    p_top.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_top.paragraph_format.space_before = Pt(10)
    p_top.paragraph_format.space_after = Pt(6)
    r_top = p_top.add_run("LAPORAN PENGEMBANGAN SISTEM")
    format_run(r_top, size_pt=13, bold=True, color=RGB_PRIMARY)

    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_title.paragraph_format.line_spacing = 1.35
    p_title.paragraph_format.space_before = Pt(6)
    p_title.paragraph_format.space_after = Pt(10)
    r_title = p_title.add_run(
        "LAPORAN PENGEMBANGAN SISTEM KASIR DIGITAL DAN PENGELOLAAN PENJUALAN "
        "WARUNG KOPI NIKMAT RASA (WARKOP NR)"
    )
    format_run(r_title, size_pt=16, bold=True, color=RGB_DARK_BROWN)

    p_sub = doc.add_paragraph()
    p_sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_sub.paragraph_format.space_before = Pt(2)
    p_sub.paragraph_format.space_after = Pt(24)
    r_sub = p_sub.add_run(
        "Dokumentasi Akademik dan Panduan Operasional Sistem Pelayanan Pelanggan "
        "serta Pelaporan Keuangan Usaha"
    )
    format_run(r_sub, size_pt=11.5, italic=True, color=RGB_MUTED)

    if LOGO_PATH.exists():
        p_logo = doc.add_paragraph()
        p_logo.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_logo.paragraph_format.space_before = Pt(6)
        p_logo.paragraph_format.space_after = Pt(6)
        run_logo = p_logo.add_run()
        run_logo.add_picture(str(LOGO_PATH), width=Cm(4.2))

        p_cap = doc.add_paragraph()
        p_cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_cap.paragraph_format.space_before = Pt(0)
        p_cap.paragraph_format.space_after = Pt(26)
        r_cap = p_cap.add_run("Warung Kopi Nikmat Rasa (Warkop NR)")
        format_run(r_cap, size_pt=10.5, bold=True, color=RGB_PRIMARY)

    # Blok Identitas Penyusun
    id_rows = [
        ("Nama Penyusun", ":", "[Nama Penyusun]"),
        ("Nomor Induk Mahasiswa", ":", "[NIM]"),
        ("Program Studi", ":", "[Program Studi]"),
        ("Fakultas", ":", "[Fakultas]"),
        ("Perguruan Tinggi", ":", "[Universitas]"),
    ]
    tbl = doc.add_table(rows=len(id_rows), cols=3)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    set_no_borders(tbl)

    widths = [4.8, 0.6, 6.6]
    for r_i, (lbl, sep, val) in enumerate(id_rows):
        row = tbl.rows[r_i]
        for c_i, text_val in enumerate([lbl, sep, val]):
            cell = row.cells[c_i]
            cell.width = Cm(widths[c_i])
            set_cell_margins(cell, top=70, bottom=70, left=80, right=80)
            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            r = p.add_run(text_val)
            format_run(r, size_pt=12, bold=(c_i == 0), color=RGB_TEXT)

    p_year = doc.add_paragraph()
    p_year.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_year.paragraph_format.space_before = Pt(36)
    p_year.paragraph_format.space_after = Pt(0)
    r_year = p_year.add_run("2026")
    format_run(r_year, size_pt=14, bold=True, color=RGB_DARK_BROWN)


def build_front_matter(doc):
    # Kata Pengantar
    add_chapter_heading(doc, "KATA PENGANTAR", "", page_break=True)
    add_body_paragraph(
        doc,
        "Puji syukur ke hadirat Tuhan Yang Maha Esa atas rahmat dan karunia-Nya sehingga laporan "
        "berjudul \"Laporan Pengembangan Sistem Kasir Digital dan Pengelolaan Penjualan Warung Kopi "
        "Nikmat Rasa (Warkop NR)\" ini dapat disusun dan diselesaikan dengan baik.",
    )
    add_body_paragraph(
        doc,
        "Laporan ini disusun untuk menjelaskan secara menyeluruh latar belakang kebutuhan usaha, "
        "konsep kerja sistem, pembagian peran pengguna, manfaat fitur operasional, serta rancangan "
        "tampilan antarmuka yang dibangun bagi Warung Kopi Nikmat Rasa. Penjelasan di dalam laporan "
        "ini disampaikan dengan bahasa yang sederhana dan terstruktur agar mudah dipahami oleh pihak "
        "akademik, pemilik usaha, maupun petugas kasir yang menjalankan operasional harian.",
    )
    add_body_paragraph(
        doc,
        "Penulis menyampaikan terima kasih kepada pemilik Warung Kopi Nikmat Rasa, dosen pembimbing, "
        "serta seluruh pihak yang telah memberikan masukan selama proses perancangan hingga penyusunan "
        "laporan ini. Penulis menyadari laporan ini masih memiliki ruang penyempurnaan, sehingga kritik "
        "dan saran yang membangun sangat diharapkan demi pengembangan sistem ke arah yang lebih baik.",
    )

    p_sign = doc.add_paragraph()
    p_sign.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p_sign.paragraph_format.space_before = Pt(18)
    p_sign.paragraph_format.space_after = Pt(4)
    r_sign = p_sign.add_run("Penyusun,\n\n\n[Nama Penyusun]")
    format_run(r_sign, size_pt=12, bold=True, color=RGB_TEXT)

    # Daftar Isi
    add_chapter_heading(doc, "DAFTAR ISI", "", page_break=True)
    toc_entries = [
        ("HALAMAN SAMPUL", "i"),
        ("KATA PENGANTAR", "ii"),
        ("DAFTAR ISI", "iii"),
        ("BAB I — PENDAHULUAN", "1"),
        ("    1.1 Latar Belakang", "1"),
        ("    1.2 Rumusan Masalah", "2"),
        ("    1.3 Tujuan Pembuatan Sistem", "2"),
        ("    1.4 Manfaat Sistem", "2"),
        ("BAB II — GAMBARAN UMUM SISTEM DAN PENGGUNA", "4"),
        ("    2.1 Konsep Kerja Sistem Kasir Digital Warkop NR", "4"),
        ("    2.2 Pembagian Peran Pengguna", "4"),
        ("    2.3 Alur Pelayanan Sehari-hari", "5"),
        ("BAB III — PENJELASAN FITUR DAN MANFAAT OPERASIONAL", "7"),
        ("    3.1 Masuk ke Sistem dengan Aman", "7"),
        ("    3.2 Halaman Kasir", "7"),
        ("    3.3 Pengelolaan Daftar Menu dan Stok oleh Pemilik", "9"),
        ("    3.4 Pencatatan dan Pemeriksaan Riwayat Transaksi", "10"),
        ("    3.5 Rekapitulasi Penjualan dan Pengunduhan Laporan", "11"),
        ("    3.6 Bantuan Panduan Langsung di Dalam Aplikasi", "11"),
        ("BAB IV — TAMPILAN DAN KENYAMANAN PENGGUNAAN", "13"),
        ("BAB V — PENUTUP", "15"),
        ("    5.1 Kesimpulan", "15"),
        ("    5.2 Saran Pengembangan ke Depan", "15"),
    ]

    toc_tbl = doc.add_table(rows=len(toc_entries), cols=2)
    toc_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    toc_tbl.autofit = False
    set_no_borders(toc_tbl)

    for idx, (label, pg) in enumerate(toc_entries):
        row = toc_tbl.rows[idx]
        is_main = not label.startswith("    ")
        c0, c1 = row.cells[0], row.cells[1]
        c0.width = Cm(12.2)
        c1.width = Cm(1.8)
        set_cell_margins(c0, top=45, bottom=45, left=40, right=40)
        set_cell_margins(c1, top=45, bottom=45, left=40, right=40)

        p0 = c0.paragraphs[0]
        p0.paragraph_format.space_before = Pt(0)
        p0.paragraph_format.space_after = Pt(0)
        r0 = p0.add_run(label)
        format_run(r0, size_pt=11.5, bold=is_main, color=RGB_DARK_BROWN if is_main else RGB_TEXT)

        p1 = c1.paragraphs[0]
        p1.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        p1.paragraph_format.space_before = Pt(0)
        p1.paragraph_format.space_after = Pt(0)
        r1 = p1.add_run(pg)
        format_run(r1, size_pt=11.5, bold=is_main, color=RGB_MUTED)


def build_chapters(doc):
    # BAB I
    add_chapter_heading(doc, "BAB I", "PENDAHULUAN", page_break=True)

    add_section_heading(doc, "1.1 Latar Belakang")
    add_body_paragraph(
        doc,
        "Warung Kopi Nikmat Rasa (Warkop NR) melayani beragam pilihan minuman kopi, minuman dingin, "
        "minuman hangat, makanan nasi, mi, serta camilan bagi pelanggan setiap hari. Seiring "
        "bertambahnya jumlah pesanan pada jam-jam ramai, pencatatan penjualan secara manual di kertas "
        "maupun ingatan petugas kasir sering menimbulkan berbagai kendala operasional.",
    )
    add_body_paragraph(
        doc,
        "Kendala pertama yang kerap terjadi adalah kesalahan penghitungan total belanja dan uang "
        "kembalian saat kasir harus melayani beberapa pelanggan sekaligus. Kendala kedua adalah "
        "ketidaksesuaian antara jumlah sisa bahan atau porsi menu yang tersedia dengan catatan "
        "penjualan, sehingga menu yang sebenarnya sudah habis masih tercatat tersedia atau sebaliknya.",
    )
    add_body_paragraph(
        doc,
        "Selain itu, maraknya pembayaran non-tunai melalui pemindaian kode pembayaran (QRIS) "
        "menimbulkan masalah baru apabila bukti transfer pelanggan hanya disimpan di ponsel pribadi "
        "atau tidak terdokumentasi rapi, sehingga menyulitkan pemilik warung saat memeriksa kecocokan "
        "uang masuk. Pada akhir hari atau akhir bulan, penyusunan rekapitulasi penjualan pun "
        "membutuhkan waktu lama karena seluruh nota harus dijumlahkan ulang satu per satu.",
    )
    add_body_paragraph(
        doc,
        "Untuk menjawab tantangan tersebut, dikembangkanlah Sistem Kasir Digital dan Pengelolaan "
        "Penjualan Warung Kopi Nikmat Rasa (Warkop NR) berbasis web yang berjalan secara terpusat "
        "agar seluruh pencatatan transaksi, pembaruan stok, pengawasan bukti pembayaran, dan laporan "
        "omzet berlangsung cepat, rapi, dan mudah diawasi.",
    )

    add_section_heading(doc, "1.2 Rumusan Masalah")
    add_body_paragraph(doc, "Berdasarkan uraian latar belakang di atas, rumusan masalah dalam pengembangan sistem ini adalah:")
    add_bullet_item(doc, None, "Bagaimana mempercepat pelayanan kasir sekaligus mencegah kesalahan hitung total tagihan dan uang kembalian pelanggan?")
    add_bullet_item(doc, None, "Bagaimana memastikan sisa stok menu selalu berkurang secara otomatis dan akurat setiap kali transaksi berhasil dicatat?")
    add_bullet_item(doc, None, "Bagaimana menertibkan pencatatan pembayaran non-tunai (QRIS) agar setiap transaksi memiliki foto bukti transfer yang tersimpan aman dan mudah diperiksa oleh pemilik usaha?")
    add_bullet_item(doc, None, "Bagaimana menyajikan laporan penjualan harian, mingguan, bulanan, hingga rentang tanggal tertentu yang siap diunduh dalam format siap cetak maupun lembar hitung?")

    add_section_heading(doc, "1.3 Tujuan Pembuatan Sistem")
    add_bullet_item(doc, None, "Menyediakan alat bantu kasir digital yang praktis untuk mencatat pesanan pelanggan, varian menu, serta catatan khusus secara cepat.")
    add_bullet_item(doc, None, "Mengotomatiskan perhitungan pembayaran tunai dan pengurangan stok menu secara terpusat sehingga meminimalkan kesalahan manusia.")
    add_bullet_item(doc, None, "Menyediakan pemisahan hak akses yang jelas antara Pemilik Usaha dan Kasir demi menjaga keamanan data usaha.")
    add_bullet_item(doc, None, "Menyediakan ringkasan kinerja usaha dan fitur pengunduhan laporan resmi (PDF dan Excel) untuk membantu pengambilan keputusan bisnis.")

    add_section_heading(doc, "1.4 Manfaat Sistem")
    add_bullet_item(
        doc,
        "Bagi Pemilik Warung: ",
        "Memperoleh gambaran menyeluruh mengenai omzet penjualan tunai maupun non-tunai, memantau sisa stok dan memperbarui daftar menu dengan cepat, memeriksa keaslian foto bukti transfer QRIS dari seluruh kasir, serta mengunduh laporan penjualan kapan saja.",
    )
    add_bullet_item(
        doc,
        "Bagi Kasir: ",
        "Memudahkan pencarian menu berdasarkan enam kelompok kategori, mempermudah pencatatan permintaan khusus pelanggan, menghitung kembalian tunai tanpa perlu menghitung manual, mencetak struk pembelian dengan rapi, serta melihat ringkasan penjualan shift pribadinya.",
    )
    add_bullet_item(
        doc,
        "Bagi Pelanggan: ",
        "Mendapatkan pelayanan antrean yang lebih cepat, kepastian pesanan sesuai catatan yang diminta, kejelasan rincian harga, serta bukti struk belanja yang rapi dan tepercaya.",
    )

    # BAB II
    add_chapter_heading(doc, "BAB II", "GAMBARAN UMUM SISTEM DAN PENGGUNA", page_break=True)

    add_section_heading(doc, "2.1 Konsep Kerja Sistem Kasir Digital Warkop NR")
    add_body_paragraph(
        doc,
        "Sistem Kasir Digital Warkop NR bekerja melalui peramban web pada komputer kasir, tablet, "
        "maupun ponsel dengan penyimpanan data terpusat. Setiap kali ada perubahan daftar menu "
        "oleh pemilik atau pencatatan pesanan baru oleh kasir, data langsung tersimpan ke dalam "
        "buku catatan digital terpusat sehingga informasi yang tampil pada seluruh bagian aplikasi "
        "selalu selaras dan terbaru.",
    )
    add_body_paragraph(
        doc,
        "Pendekatan terpusat ini memastikan bahwa tidak ada catatan yang tercecer di perangkat "
        "masing-masing petugas. Pemilik usaha dapat langsung melihat perkembangan transaksi harian "
        "serta memeriksa bukti pembayaran secara langsung tanpa harus menunggu laporan tertulis "
        "pada jam tutup warung.",
    )

    add_section_heading(doc, "2.2 Pembagian Peran Pengguna")
    add_body_paragraph(
        doc,
        "Demi menjaga kerapian tugas dan keamanan data keuangan usaha, sistem membagi pengguna ke "
        "dalam dua peran resmi, yaitu Pemilik Usaha (Owner) dan Kasir. Pengaturan hak akses ini "
        "memastikan setiap pengguna hanya melihat halaman dan menu yang sesuai dengan tanggung jawabnya.",
    )

    add_styled_table(
        doc,
        ["Aspek Perbedaan", "Pemilik Usaha (Owner)", "Kasir"],
        [
            [
                "Halaman Utama Setelah Masuk",
                "Langsung diarahkan ke halaman Ringkasan Usaha (Dashboard) untuk memantau kinerja harian.",
                "Langsung diarahkan ke Halaman Kasir untuk segera melayani pesanan pelanggan.",
            ],
            [
                "Menu Navigasi yang Tersedia",
                "Memiliki 4 menu utama: Dashboard, Kelola Menu, Rekap, dan Semua Transaksi.",
                "Memiliki 2 menu khusus: Halaman Kasir dan Rekap.",
            ],
            [
                "Pengelolaan Menu & Stok",
                "Dapat menambah menu baru, mengubah harga, foto, kategori, varian, mengatur stok (+/-), serta mengaktifkan atau menonaktifkan menu.",
                "Hanya dapat melihat dan memilih menu berstatus aktif beserta sisa stoknya saat melayani pembeli.",
            ],
            [
                "Cakupan Riwayat & Rekap",
                "Dapat melihat seluruh transaksi dari semua kasir serta memeriksa foto bukti bayar QRIS.",
                "Hanya melihat ringkasan rekap penjualan yang dicatat oleh akun pribadinya sendiri.",
            ],
            [
                "Unduh Laporan Resmi",
                "Dapat mengunduh laporan keseluruhan usaha dalam format PDF dan Excel.",
                "Dapat mengunduh laporan penjualan pribadinya dalam format PDF dan Excel.",
            ],
        ],
        [3.6, 5.2, 5.2],
    )

    add_section_heading(doc, "2.3 Alur Pelayanan Sehari-hari")
    add_body_paragraph(
        doc,
        "Alur operasional harian Warkop NR dengan sistem digital ini dirancang mengikuti kebiasaan "
        "nyata pelayanan di warung kopi agar mudah diikuti bahkan oleh petugas baru:",
    )
    add_bullet_item(
        doc,
        "Langkah 1 — Persiapan Menu dan Stok oleh Pemilik: ",
        "Sebelum atau selama jam operasional, pemilik usaha memastikan seluruh menu, harga varian, serta ketersediaan stok harian sudah sesuai pada menu Kelola Menu.",
    )
    add_bullet_item(
        doc,
        "Langkah 2 — Masuk ke Sistem oleh Kasir: ",
        "Petugas kasir membuka aplikasi dan masuk menggunakan alamat surel serta kata sandi pribadinya. Sistem otomatis membuka Halaman Kasir.",
    )
    add_bullet_item(
        doc,
        "Langkah 3 — Pemilihan Pesanan Pelanggan: ",
        "Kasir mencari atau memilih menu yang dipesan pelanggan, menentukan varian rasa atau ukuran bila ada, serta menuliskan catatan khusus seperti tingkat kemanisan atau pemisahan es.",
    )
    add_bullet_item(
        doc,
        "Langkah 4 — Pembayaran dan Pencatatan Otomatis: ",
        "Kasir memilih cara bayar Tunai atau QRIS. Untuk tunai, kasir memasukkan uang yang diterima dan sistem menghitung kembalian secara otomatis. Untuk QRIS, kasir wajib melampirkan foto bukti transfer. Setelah dikonfirmasi, stok menu langsung terpotong otomatis dan struk siap dicetak.",
    )
    add_bullet_item(
        doc,
        "Langkah 5 — Pemeriksaan dan Rekapitulasi Laporan: ",
        "Pada akhir shift atau akhir bulan, kasir maupun pemilik dapat membuka halaman Rekap untuk melihat grafik omzet serta mengunduh laporan dalam bentuk PDF atau Excel. Pemilik juga dapat memeriksa keaslian foto bukti transfer QRIS melalui menu Semua Transaksi.",
    )

    # BAB III
    add_chapter_heading(doc, "BAB III", "PENJELASAN FITUR DAN MANFAAT OPERASIONAL", page_break=True)

    add_section_heading(doc, "3.1 Masuk ke Sistem dengan Aman")
    add_body_paragraph(
        doc,
        "Halaman masuk dilengkapi perlindungan akun dengan alamat surel dan kata sandi, termasuk "
        "tombol pengintip kata sandi untuk menghindari salah ketik. Apabila pengguna memasukkan "
        "kata sandi yang keliru atau akunnya sedang dinonaktifkan oleh pemilik usaha, sistem akan "
        "menampilkan kotak pemberitahuan kegagalan beserta tombol untuk mencoba lagi.",
    )
    add_body_paragraph(
        doc,
        "Sebaliknya, ketika proses masuk berhasil diverifikasi, muncul pemberitahuan animasi centang "
        "berhasil sebelum pengguna dialihkan secara otomatis ke halaman sesuai perannya (Dashboard "
        "untuk Pemilik Usaha, atau Halaman Kasir untuk Kasir).",
    )

    add_section_heading(doc, "3.2 Halaman Kasir")
    add_body_paragraph(
        doc,
        "Halaman Kasir merupakan pusat aktivitas penjualan sehari-hari. Tampilan dibagi secara "
        "seimbang antara katalog menu di sisi kiri dan keranjang pesanan di sisi kanan (pada layar "
        "besar) atau tombol keranjang mengambang di bagian bawah (pada layar ponsel). Fitur utama di "
        "Halaman Kasir meliputi:",
    )
    add_bullet_item(
        doc,
        "Pencarian Cepat & Penyaring Ketersediaan Stok: ",
        "Kasir dapat mengetik nama atau deskripsi menu untuk menemukan hidangan secara instan, serta menyaring menu yang masih tersedia atau sedang habis.",
    )
    add_bullet_item(
        doc,
        "Pengelompokan 6 Kategori Resmi: ",
        "Seluruh menu Warkop NR dikelompokkan rapi ke dalam enam kategori tombol agar kasir tidak perlu menggulir daftar yang terlalu panjang.",
    )

    add_styled_table(
        doc,
        ["No.", "Nama Kategori", "Cakupan Hidangan"],
        [
            ["1", "Minuman Es", "Aneka minuman dingin, susu es, teh segar, dan minuman kemasan dingin."],
            ["2", "Kopi", "Kopi racik khas warung seperti Arabica NR, Robusta NR, Bronto, dan Kopi Aren Susu."],
            ["3", "Minuman Panas", "Aneka wedang jahe, teh hangat, susu panas, dan minuman penghangat badan."],
            ["4", "Nasi", "Hidangan nasi telor, nasi sambel ayam suwir, usus, ati ampela, hingga paket campuran."],
            ["5", "Mie", "Aneka mi rebus, mi goreng, mi nyemek, porsi ganda, dan tambahan telur."],
            ["6", "Snack", "Camilan pendamping kopi seperti kentang goreng, sosis, nugget, dan paket campuran."],
        ],
        [1.4, 3.8, 8.8],
    )

    add_bullet_item(
        doc,
        "Pemilihan Varian & Catatan Khusus Pelanggan: ",
        "Jika sebuah menu memiliki pilihan varian (misalnya ukuran biasa/jumbo atau penyajian panas/dingin), sistem menampilkan jendela pilihan varian sekaligus kolom catatan hingga 150 huruf untuk mencatat permintaan khusus pelanggan.",
    )
    add_bullet_item(
        doc,
        "Pembayaran Tunai dan QRIS yang Terkendali: ",
        "Saat kasir menekan tombol lanjut ke pembayaran, tersedia dua pilihan metode bayar dengan aturan pengamanan masing-masing.",
    )

    add_styled_table(
        doc,
        ["Metode Pembayaran", "Mekanisme di Layar Kasir", "Pengamanan & Manfaat"],
        [
            [
                "Tunai (Cash)",
                "Kasir dapat memilih tombol cepat Uang Pas atau pecahan umum (Rp 20.000, Rp 50.000, Rp 100.000) maupun mengetik nominal manual.",
                "Kembalian dihitung otomatis oleh sistem; tombol konfirmasi tidak dapat ditekan jika uang yang dimasukkan kurang dari total tagihan.",
            ],
            [
                "Non-Tunai (QRIS)",
                "Menampilkan total tagihan QRIS Warkop NR dan kolom unggah foto bukti transfer (format gambar JPG, PNG, atau WEBP maksimal 3 MB).",
                "Pembayaran QRIS tidak dapat diselesaikan sebelum foto bukti transfer diunggah, sehingga tidak ada transaksi QRIS tanpa bukti.",
            ],
        ],
        [3.2, 5.4, 5.4],
    )

    add_bullet_item(
        doc,
        "Cetak Struk Thermal (58mm & 80mm): ",
        "Segera setelah pembayaran berhasil dicatat, muncul animasi konfirmasi sukses beserta tampilan struk digital yang memuat nomor transaksi, waktu setempat (WIB), nama kasir, rincian menu, catatan pelanggan, total tagihan, cara bayar, dan uang kembalian. Struk siap dicetak ke mesin pencetak kasir ukuran 58 mm maupun 80 mm.",
    )

    add_section_heading(doc, "3.3 Pengelolaan Daftar Menu dan Stok oleh Pemilik")
    add_body_paragraph(
        doc,
        "Menu Kelola Menu khusus disediakan bagi Pemilik Usaha untuk menjaga agar daftar produk yang "
        "tampil di kasir selalu mutakhir. Pada bagian atas halaman terdapat ringkasan statistik jumlah "
        "seluruh menu, menu aktif, menu nonaktif, dan menu yang stoknya sedang kosong (0).",
    )
    add_body_paragraph(
        doc,
        "Pemilik dapat menambah menu baru atau mengubah menu yang sudah ada melalui formulir lengkap "
        "yang mencakup 7 data produk berikut:",
    )

    add_styled_table(
        doc,
        ["No.", "Data Produk", "Keterangan Pengisian"],
        [
            ["1", "Nama Menu", "Nama hidangan atau minuman yang tampil di katalog kasir (maksimal 100 huruf)."],
            ["2", "Kategori Menu", "Pilihan salah satu dari 6 kategori resmi (Minuman Es, Kopi, Minuman Panas, Nasi, Mie, Snack)."],
            ["3", "Harga Dasar (Rp)", "Harga jual satuan dasar sebelum varian, minimal Rp 0."],
            ["4", "Stok Tersedia", "Jumlah porsi atau gelas yang tersedia untuk dijual hari itu."],
            ["5", "Deskripsi (Opsional)", "Penjelasan singkat mengenai rasa, isi, atau keunggulan menu (maksimal 255 huruf)."],
            ["6", "Foto Menu", "Gambar produk yang diunggah oleh pemilik (format PNG, JPG, atau WebP maksimal 2 MB)."],
            ["7", "Status Menu Aktif", "Penanda apakah menu ditampilkan pada Halaman Kasir atau disembunyikan sementara."],
        ],
        [1.2, 4.0, 8.8],
    )

    add_body_paragraph(
        doc,
        "Selain formulir utama tersebut, Pemilik Usaha dapat mengelola varian harga per menu melalui "
        "jendela Kelola Varian, menaikkan atau menurunkan stok secara langsung melalui tombol cepat "
        "tambah dan kurang (+ / -) di setiap kartu menu, serta memperoleh kotak konfirmasi peringatan "
        "sebelum menonaktifkan menu agar tidak terjadi kesalahan klik.",
    )

    add_section_heading(doc, "3.4 Pencatatan dan Pemeriksaan Riwayat Transaksi")
    add_body_paragraph(
        doc,
        "Menu Semua Transaksi berfungsi sebagai buku catatan riwayat penjualan lengkap bagi Pemilik "
        "Usaha. Pemilik dapat mencari transaksi berdasarkan kode struk maupun nama kasir yang bertugas, "
        "menyaring menurut metode bayar (Semua Metode, Tunai, atau QRIS), serta menyaring menurut "
        "rentang tanggal menggunakan pilihan cepat (Semua, Hari Ini, 7 Hari, Bulan Ini) atau pemilih "
        "tanggal mulai hingga tanggal akhir.",
    )
    add_body_paragraph(
        doc,
        "Ketika salah satu baris transaksi dipilih, sistem menampilkan rincian lengkap item pesanan, "
        "catatan pelanggan, nilai Uang Diterima dan Kembalian untuk transaksi tunai, serta foto bukti "
        "transfer untuk transaksi QRIS. Foto bukti QRIS disimpan secara aman di ruang privat dan "
        "hanya dapat dibuka oleh pemilik dengan fitur perbesaran gambar (1x, 1,5x, hingga 2x) untuk "
        "memastikan kecocokan nominal transfer.",
    )

    add_section_heading(doc, "3.5 Rekapitulasi Penjualan dan Pengunduhan Laporan")
    add_body_paragraph(
        doc,
        "Halaman Rekap Penjualan dapat diakses oleh Pemilik Usaha (menampilkan keseluruhan omzet "
        "warung) maupun oleh Kasir (menampilkan khusus omzet pribadi kasir bersangkutan). Pengguna "
        "dapat memilih tampilan rekapitulasi secara Harian, Mingguan (Senin hingga Minggu), Bulanan, "
        "maupun Rentang Tanggal bebas.",
    )
    add_body_paragraph(
        doc,
        "Halaman ini dilengkapi tombol Perbarui Data (Refresh) untuk menarik catatan terbaru, kartu "
        "ringkasan omzet dan rata-rata nilai per struk, grafik penjualan harian, perbandingan porsi "
        "Tunai dibanding QRIS, daftar menu terlaris, serta tombol unduh laporan dalam format dokumen "
        "siap cetak (PDF ukuran A4) dan lembar hitung (Excel). Setiap kali laporan berhasil diunduh, "
        "tampil pemberitahuan sukses berisi ringkasan jumlah transaksi dan total omzet pada periode "
        "tersebut.",
    )

    add_section_heading(doc, "3.6 Bantuan Panduan Langsung di Dalam Aplikasi")
    add_body_paragraph(
        doc,
        "Pada bagian kanan atas layar aplikasi selalu tersedia tombol Panduan bertanda tanya (?). "
        "Ketika ditekan, sistem menampilkan panduan ringkas cara kerja setiap menu yang disesuaikan "
        "otomatis dengan peran pengguna yang sedang masuk (Pemilik Usaha atau Kasir), sehingga "
        "pengguna baru dapat langsung memahami alur kerja tanpa harus membuka dokumen terpisah.",
    )

    # BAB IV
    add_chapter_heading(doc, "BAB IV", "TAMPILAN DAN KENYAMANAN PENGGUNAAN", page_break=True)

    add_body_paragraph(
        doc,
        "Selain ketepatan perhitungan, kenyamanan visual menjadi perhatian utama agar petugas kasir "
        "tidak cepat lelah menatap layar selama berjam-jam dan pemilik usaha dapat membaca angka "
        "keuangan dengan jelas pada layar komputer maupun proyektor presentasi.",
    )

    add_section_heading(doc, "4.1 Pemilihan Tema Warna Coklat Klasik dan Kontras Tinggi")
    add_body_paragraph(
        doc,
        "Aplikasi mengusung perpaduan warna Coklat Klasik yang identik dengan kehangatan suasana "
        "warung kopi, memadukan latar krem lembut, kartu informasi putih bersih, aksen coklat muda "
        "keemasan, serta tombol utama coklat kopi tua dengan tulisan putih. Pemilihan warna teks "
        "gelap di atas latar putih terang menjaga tingkat keterbacaan agar tetap tajam dalam kondisi "
        "pencahayaan warung yang terang maupun redup.",
    )

    add_section_heading(doc, "4.2 Kerapian Angka Keuangan dan Penyesuaian Berbagai Ukuran Layar")
    add_body_paragraph(
        doc,
        "Seluruh angka mata uang Rupiah, jumlah stok, kembalian, penunjuk waktu, dan kolom tabel "
        "keuangan diatur menggunakan lebar angka yang seragam agar deretan nominal ratusan ribu "
        "hingga jutaan rupiah sejajar rapi dari atas ke bawah. Tata letak aplikasi juga menyesuaikan "
        "diri secara otomatis ketika dibuka melalui layar komputer kasir, tablet, maupun ponsel.",
    )

    add_section_heading(doc, "4.3 Gerakan Transisi Halus dan Pemberitahuan Status yang Jelas")
    add_body_paragraph(
        doc,
        "Perpindahan antarhalaman, kemunculan kartu informasi secara berurutan, pertumbuhan batang "
        "grafik, serta pergerakan panel keranjang dirancang dengan animasi lembut yang tenang. Saat "
        "kasir melakukan aksi penting—seperti masuk ke sistem, menyelesaikan pembayaran, menyimpan "
        "menu, atau mengunduh laporan—layar menampilkan jendela pemberitahuan animasi centang "
        "apabila berhasil atau ikon silang beserta penjelasan penyebab apabila gagal.",
    )

    add_styled_table(
        doc,
        ["Unsur Kenyamanan Visual", "Wujud di Dalam Aplikasi", "Manfaat bagi Pengguna"],
        [
            [
                "Tema Coklat Klasik & Putih",
                "Latar krem hangat, kartu putih bersih, aksen coklat keemasan dan coklat kopi.",
                "Mata tidak mudah silau dan identitas visual selaras dengan suasana warung kopi.",
            ],
            [
                "Penunjuk Jam Waktu Setempat (WIB)",
                "Jam dan tanggal berjalan tampil ringkas di bagian atas layar komputer.",
                "Memudahkan kasir mencocokkan waktu pergantian shift dan jam transaksi.",
            ],
            [
                "Jajaran Angka Sejajar",
                "Seluruh harga, omzet, dan kembalian tersusun lurus vertikal.",
                "Mencegah salah baca angka nominal uang oleh kasir maupun pemilik.",
            ],
            [
                "Pemberitahuan Berhasil & Gagal",
                "Jendela pesan animasi di tengah layar dengan alasan yang mudah dipahami.",
                "Pengguna langsung mengetahui apakah proses berhasil atau apa yang harus diperbaiki.",
            ],
            [
                "Tombol Panduan Cepat (?)",
                "Tersedia di pojok kanan atas pada setiap halaman aplikasi.",
                "Membantu kasir atau pemilik baru memahami cara pakai dalam hitungan detik.",
            ],
        ],
        [4.2, 4.9, 4.9],
    )

    # BAB V
    add_chapter_heading(doc, "BAB V", "PENUTUP", page_break=True)

    add_section_heading(doc, "5.1 Kesimpulan")
    add_body_paragraph(
        doc,
        "Berdasarkan seluruh uraian perancangan dan fitur operasional yang telah dijelaskan, dapat "
        "disimpulkan beberapa hal sebagai berikut:",
    )
    add_bullet_item(
        doc,
        "1. ",
        "Sistem Kasir Digital Warkop NR berhasil memindahkan proses pencatatan pesanan warung kopi dari cara manual menjadi sistem digital terpusat yang cepat, akurat, dan mudah diawasi.",
    )
    add_bullet_item(
        doc,
        "2. ",
        "Pembagian peran antara Pemilik Usaha (4 menu pengelolaan lengkap) dan Kasir (2 menu fokus pelayanan dan rekap pribadi) menjaga keamanan data usaha serta menghindari kesalahan pengubahan katalog atau harga oleh petugas non-pemilik.",
    )
    add_bullet_item(
        doc,
        "3. ",
        "Perhitungan kembalian tunai otomatis, pemotongan stok saat transaksi, kewajiban unggah foto bukti bayar QRIS, serta fitur pencetakan struk 58 mm / 80 mm menyelesaikan masalah utama kasir sehari-hari.",
    )
    add_bullet_item(
        doc,
        "4. ",
        "Halaman Rekap Penjualan beserta fitur pengunduhan laporan PDF dan Excel sangat membantu pemilik usaha meninjau hasil penjualan harian, mingguan, maupun bulanan tanpa perhitungan ulang manual.",
    )

    add_section_heading(doc, "5.2 Saran Pengembangan ke Depan")
    add_body_paragraph(
        doc,
        "Agar Sistem Kasir Digital Warkop NR semakin memberikan nilai tambah seiring pertumbuhan "
        "usaha, berikut beberapa saran pengembangan yang dapat dipertimbangkan pada tahap selanjutnya:",
    )
    add_bullet_item(
        doc,
        "Pengelolaan Bahan Baku (Resep): ",
        "Menambahkan pencatatan takaran bahan baku per minuman atau makanan sehingga pemilik tidak hanya memantau jumlah porsi jadi, melainkan juga stok biji kopi, susu, gula, dan bahan pelengkap.",
    )
    add_bullet_item(
        doc,
        "Pencatatan Pengeluaran Operasional: ",
        "Menambahkan menu pencatatan belanja harian warung (seperti gas, es batu, dan bahan pasar) agar laporan bulanan langsung menghitung laba bersih usaha.",
    )
    add_bullet_item(
        doc,
        "Program Pelanggan Tetap & Promo: ",
        "Menambahkan fitur potongan harga paket hemat atau poin langganan untuk meningkatkan minat beli ulang pelanggan setia Warkop NR.",
    )


def main():
    doc = Document()

    # Pengaturan kertas A4 & margin akademik (kiri 4 cm, atas/kanan/bawah 3 cm)
    section = doc.sections[0]
    section.page_width = Cm(21.0)
    section.page_height = Cm(29.7)
    section.top_margin = Cm(3.0)
    section.bottom_margin = Cm(3.0)
    section.left_margin = Cm(4.0)
    section.right_margin = Cm(3.0)
    section.different_first_page_header_footer = True

    # Gaya normal bawaan dokumen
    normal_style = doc.styles["Normal"]
    normal_style.font.name = "Times New Roman"
    normal_style.font.size = Pt(12)
    normal_style.font.color.rgb = RGB_TEXT

    # Footer nomor halaman (halaman 2 ke atas)
    footer = section.footer
    p_footer = footer.paragraphs[0]
    p_footer.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    r_pre = p_footer.add_run("Sistem Kasir Digital Warkop NR   |   Halaman ")
    format_run(r_pre, size_pt=9.5, italic=True, color=RGB_MUTED)
    r_num = p_footer.add_run()
    format_run(r_num, size_pt=9.5, bold=True, color=RGB_PRIMARY)
    add_page_number_field(r_num)

    build_cover_page(doc)
    build_front_matter(doc)
    build_chapters(doc)

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    doc.save(str(OUTPUT_PATH))
    size_kb = OUTPUT_PATH.stat().st_size / 1024
    print(f"Berhasil membuat: {OUTPUT_PATH} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
