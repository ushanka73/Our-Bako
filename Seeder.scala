object Seeder:
    def jalankan(): Unit =
        // 1. Seeder User (username, password, dan role)
        val dataUserAwal = List(
            UserData(username = "admin",  password = "admin123",  role = "admin"),
            UserData(username = "hayden", password = "hayden123", role = "admin"),
            UserData(username = "dava",   password = "dava123",   role = "admin"),
            UserData(username = "guest",  password = "guest123",  role = "guest")
        )
        dataUserAwal.foreach(Database.simpanUser)

        // 2. Seeder Bin Penyimpanan (hanya ID dan kapasitas)
        val dataBinAwal = List(
            BinGudang("B1", 5000.0),
            BinGudang("B2", 5000.0),
            BinGudang("B3", 5000.0),
            BinGudang("B4", 5000.0)
        )
        dataBinAwal.foreach(Database.simpanBin)

        // 3. Seeder Data Bal sesuai SNI 01-4401-2006 (5 posisi daun: Pucuk/T, Atas/B, Tengah/C, Kaki/X, Pasir/P; berat <= 80 kg; kadar air maks. 15%)
        val idSudahAda = Database.semuaBal().map(_.id).toSet
        val dataBalAwal = List(
            (Balbako("BL-001", 76.0, 14.2, "Pucuk"),  "Pak Suryo - Ambulu",       "B1"),
            (Balbako("BL-002", 72.5, 13.8, "Atas"),   "Bu Rini - Wuluhan",        "B1"),
            (Balbako("BL-003", 68.0, 16.4, "Tengah"), "Kelompok Tani Kalisat",    "B2"),
            (Balbako("BL-004", 64.5, 11.1, "Kaki"),   "Pak Hadi - Pakusari",      "B2"),
            (Balbako("BL-005", 58.0, 13.5, "Pasir"),  "Koperasi Tani Arjasa",     "B3"),
            (Balbako("BL-006", 79.0, 14.8, "Pucuk"),  "Bu Sari - Mayang",         "B1"),
            (Balbako("BL-007", 74.0, 12.6, "Atas"),   "Pak Slamet - Ledokombo",   "B3"),
            (Balbako("BL-008", 78.5, 14.1, "Tengah"), "Tani Makmur - Sukowono",   "B4"),
            (Balbako("BL-009", 62.0, 17.2, "Atas"),   "Pak Eko - Silo",           "B2"),
            (Balbako("BL-010", 54.0, 14.5, "Kaki"),   "Bu Wati - Jelbuk",         "B4"),
            (Balbako("BL-011", 70.0, 13.2, "Tengah"), "Gapoktan Sumberjambe",     "B3"),
            (Balbako("BL-012", 49.5, 10.4, "Pasir"),  "Pak Budi - Tempurejo",     "B4"),
            (Balbako("BL-013", 75.5, 14.9, "Pucuk"),  "Koperasi Na-Oogst Jember", "B1"),
            (Balbako("BL-014", 66.0, 18.1, "Kaki"),   "Pak Agus - Balung",        "B2"),
            (Balbako("BL-015", 60.5, 12.9, "Pasir"),  "Bu Endang - Puger",        "B3")
        )

        dataBalAwal.foreach { case (raw, asal, bin) =>
            if !idSudahAda.contains(raw.id.toUpperCase) then
                Sistembalbako.prosesbal(raw, asal, bin).foreach(Database.simpanBal)
        }