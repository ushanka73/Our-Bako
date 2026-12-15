import scala.annotation.tailrec
import scala.util.Using
import java.sql.{Connection, DriverManager, ResultSet}

case class Balbako(id: String, berat: Double, kadarair: Double, posdaun: String)

case class BalData(
    id: String, beratAwal: Double, kadarAir: Double, posisiDaun: String,
    grade: String, lossRate: Double, beratAkhir: Double, tindakan: String,
    asal: String, binId: String, status: String
)

case class BinGudang(id: String, kapasitas: Double, suhu: Double, kelembapan: Int)

case class Pesanan(
    kode: String, pemesan: String, grade: String,
    jumlah: Int, totalBerat: Double, totalNilai: Double, asalBal: String
)

object Database:
    private def withConn[A](f: Connection => A): A =
        Class.forName("org.sqlite.JDBC")
        Using.resource(DriverManager.getConnection("jdbc:sqlite:ourbako.db"))(f)

    @tailrec
    private def readRows[T](rs: ResultSet, mapFn: ResultSet => T, acc: List[T] = Nil): List[T] =
        if !rs.next() then acc.reverse else readRows(rs, mapFn, mapFn(rs) :: acc)

    def init(): Unit = withConn { c =>
        Using.resource(c.createStatement()) { st =>
            st.execute("CREATE TABLE IF NOT EXISTS bin_gudang (id TEXT PRIMARY KEY, kapasitas REAL, suhu REAL, kelembapan INT)")
            st.execute("CREATE TABLE IF NOT EXISTS bal (id TEXT PRIMARY KEY, berat_awal REAL, kadar_air REAL, posisi_daun TEXT, grade TEXT, loss_rate REAL, berat_akhir REAL, tindakan TEXT, asal TEXT, bin_id TEXT, status TEXT)")
            st.execute("CREATE TABLE IF NOT EXISTS pesanan (kode TEXT PRIMARY KEY, pemesan TEXT, grade TEXT, jumlah INT, total_berat REAL, total_nilai REAL, asal_bal TEXT)")

            val kosong = Using.resource(st.executeQuery("SELECT COUNT(*) FROM bin_gudang"))(rs => rs.next() && rs.getInt(1) == 0)
            if kosong then
                st.execute("INSERT INTO bin_gudang VALUES ('B1', 5000, 28.0, 70), ('B2', 5000, 27.0, 72), ('B3', 5000, 29.0, 68)")
                List(
                    BalData("BL-001", 120.0, 15.8, "Atas", "Grade A", 0.15, 102.0, "Siap Giling", "Pak Suryo", "B1", "Tersimpan"),
                    BalData("BL-002", 102.5, 16.3, "Tengah", "Grade B", 0.12, 90.2, "Siap Giling", "Bu Rini", "B1", "Siap Giling"),
                    BalData("BL-003", 110.0, 19.4, "Bawah", "Grade C", 0.10, 99.0, "Jemur", "Tani Kalisat", "B2", "Proses Jemur")
                ).foreach(simpanBal)
        }
    }

    def semuaBin(): List[BinGudang] = withConn { c =>
        Using.resource(c.createStatement().executeQuery("SELECT * FROM bin_gudang"))(rs =>
            readRows(rs, r => BinGudang(r.getString("id"), r.getDouble("kapasitas"), r.getDouble("suhu"), r.getInt("kelembapan")))
        )
    }

    def semuaBal(): List[BalData] = withConn { c =>
        Using.resource(c.createStatement().executeQuery("SELECT * FROM bal ORDER BY rowid DESC"))(rs =>
            readRows(rs, r => BalData(
                r.getString("id"), r.getDouble("berat_awal"), r.getDouble("kadar_air"), r.getString("posisi_daun"),
                r.getString("grade"), r.getDouble("loss_rate"), r.getDouble("berat_akhir"), r.getString("tindakan"),
                r.getString("asal"), r.getString("bin_id"), r.getString("status")
            ))
        )
    }

    def semuaPesanan(): List[Pesanan] = withConn { c =>
        Using.resource(c.createStatement().executeQuery("SELECT * FROM pesanan ORDER BY rowid DESC"))(rs =>
            readRows(rs, r => Pesanan(
                r.getString("kode"), r.getString("pemesan"), r.getString("grade"),
                r.getInt("jumlah"), r.getDouble("total_berat"), r.getDouble("total_nilai"), r.getString("asal_bal")
            ))
        )
    }

    def simpanBal(b: BalData): Unit = withConn { c =>
        Using.resource(c.prepareStatement("INSERT INTO bal VALUES (?,?,?,?,?,?,?,?,?,?,?)")) { ps =>
            ps.setString(1, b.id); ps.setDouble(2, b.beratAwal); ps.setDouble(3, b.kadarAir)
            ps.setString(4, b.posisiDaun); ps.setString(5, b.grade); ps.setDouble(6, b.lossRate)
            ps.setDouble(7, b.beratAkhir); ps.setString(8, b.tindakan); ps.setString(9, b.asal)
            ps.setString(10, b.binId); ps.setString(11, b.status)
            ps.executeUpdate()
        }
    }

    def ubahStatusBal(id: String, status: String): Unit = withConn { c =>
        Using.resource(c.prepareStatement("UPDATE bal SET status = ? WHERE id = ?")) { ps =>
            ps.setString(1, status); ps.setString(2, id); ps.executeUpdate()
        }
    }

    def hapusBal(id: String): Unit = withConn { c =>
        Using.resource(c.prepareStatement("DELETE FROM bal WHERE id = ?")) { ps =>
            ps.setString(1, id); ps.executeUpdate()
        }
    }

    def updateBin(id: String, suhu: Double, lembap: Int): Unit = withConn { c =>
        Using.resource(c.prepareStatement("UPDATE bin_gudang SET suhu = ?, kelembapan = ? WHERE id = ?")) { ps =>
            ps.setDouble(1, suhu); ps.setInt(2, lembap); ps.setString(3, id); ps.executeUpdate()
        }
    }

    def simpanPesanan(p: Pesanan, idBalTerkirim: List[String]): Unit = withConn { c =>
        c.setAutoCommit(false)
        Using.resource(c.prepareStatement("INSERT INTO pesanan VALUES (?,?,?,?,?,?,?)")) { ps =>
            ps.setString(1, p.kode); ps.setString(2, p.pemesan); ps.setString(3, p.grade)
            ps.setInt(4, p.jumlah); ps.setDouble(5, p.totalBerat); ps.setDouble(6, p.totalNilai); ps.setString(7, p.asalBal)
            ps.executeUpdate()
        }
        Using.resource(c.prepareStatement("UPDATE bal SET status = 'Terkirim' WHERE id = ?")) { ps =>
            idBalTerkirim.foreach { id => ps.setString(1, id); ps.executeUpdate() }
        }
        c.commit()
    }