import scala.annotation.tailrec
import scala.util.Using
import java.sql.{Connection, DriverManager, ResultSet}

case class Balbako(id: String, berat: Double, kadarair: Double, posdaun: String)

case class BalData(
    id: String, beratAwal: Double, kadarAir: Double, posisiDaun: String,
    grade: String, lossRate: Double, beratAkhir: Double, tindakan: String,
    asal: String, binId: String, status: String // Belum Dikirim | Terkirim
)

case class BinGudang(id: String, kapasitas: Double)

case class UserData(username: String, password: String, role: String)

object Database:
    def withConn[A](f: Connection => A): A =
        Class.forName("org.sqlite.JDBC")
        Using.resource(DriverManager.getConnection("jdbc:sqlite:ourbako.db"))(f)

    @tailrec
    private def readRows[T](rs: ResultSet, mapFn: ResultSet => T, acc: List[T] = Nil): List[T] =
        if !rs.next() then acc.reverse else readRows(rs, mapFn, mapFn(rs) :: acc)

    def init(): Unit =
        withConn { c =>
            Using.resource(c.createStatement()) { st =>
                st.execute("CREATE TABLE IF NOT EXISTS bin_gudang (id TEXT PRIMARY KEY, kapasitas REAL)")
                st.execute("CREATE TABLE IF NOT EXISTS bal (id TEXT PRIMARY KEY, berat_awal REAL, kadar_air REAL, posisi_daun TEXT, grade TEXT, loss_rate REAL, berat_akhir REAL, tindakan TEXT, asal TEXT, bin_id TEXT, status TEXT)")
                st.execute("CREATE TABLE IF NOT EXISTS users (username TEXT PRIMARY KEY, password TEXT, role TEXT)")

                // Bersihkan data bal lama (format Grade A lama) agar diganti data SNI 01-4401-2006
                val adaFormatLama = Using.resource(
                    st.executeQuery("SELECT COUNT(*) FROM bal WHERE grade = 'Grade A'")
                )(rs => rs.next() && rs.getInt(1) > 0)
                if adaFormatLama then st.execute("DELETE FROM bal")
            }
        }
        Seeder.jalankan()

    def semuaBin(): List[BinGudang] = withConn { c =>
        Using.resource(c.createStatement().executeQuery("SELECT id, kapasitas FROM bin_gudang ORDER BY id ASC"))(rs =>
            readRows(rs, r => BinGudang(r.getString("id"), r.getDouble("kapasitas")))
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

    def simpanBal(b: BalData): Unit = withConn { c =>
        Using.resource(c.prepareStatement("INSERT INTO bal VALUES (?,?,?,?,?,?,?,?,?,?,?)")) { ps =>
            ps.setString(1, b.id); ps.setDouble(2, b.beratAwal); ps.setDouble(3, b.kadarAir)
            ps.setString(4, b.posisiDaun); ps.setString(5, b.grade); ps.setDouble(6, b.lossRate)
            ps.setDouble(7, b.beratAkhir); ps.setString(8, b.tindakan); ps.setString(9, b.asal)
            ps.setString(10, b.binId); ps.setString(11, b.status)
            ps.executeUpdate()
        }
    }

    def simpanUser(u: UserData): Unit = withConn { c =>
        Using.resource(c.prepareStatement("INSERT OR REPLACE INTO users (username, password, role) VALUES (?, ?, ?)")) { ps =>
            ps.setString(1, u.username)
            ps.setString(2, u.password)
            ps.setString(3, u.role)
            ps.executeUpdate()
        }
    }

    def simpanBin(b: BinGudang): Unit = withConn { c =>
        Using.resource(c.prepareStatement("INSERT OR IGNORE INTO bin_gudang (id, kapasitas) VALUES (?, ?)")) { ps =>
            ps.setString(1, b.id); ps.setDouble(2, b.kapasitas)
            ps.executeUpdate()
        }
    }

    def cekLogin(user: String, pass: String): Option[String] = withConn { c =>
        Using.resource(c.prepareStatement("SELECT role FROM users WHERE username = ? AND password = ?")) { ps =>
            ps.setString(1, user); ps.setString(2, pass)
            Using.resource(ps.executeQuery())(rs => if rs.next() then Some(rs.getString("role")) else None)
        }
    }

    def cekAdmin(user: String, pass: String): Boolean =
        cekLogin(user, pass).contains("admin")